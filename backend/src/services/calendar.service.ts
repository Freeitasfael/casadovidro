import { google, calendar_v3 } from 'googleapis';
import prisma from '../config/database';
import { logger } from '../utils/logger';

export class CalendarService {
  private getOAuth2Client(settings: any) {
    const oauth2Client = new google.auth.OAuth2(
      settings.googleClientId,
      settings.googleClientSecret,
      process.env.GOOGLE_REDIRECT_URI || 'http://localhost:3000/configuracoes/calendar/callback'
    );

    if (settings.googleRefreshToken) {
      oauth2Client.setCredentials({
        refresh_token: settings.googleRefreshToken,
      });
    }

    return oauth2Client;
  }

  async getAuthUrl(): Promise<string> {
    const settings = await prisma.companySettings.findFirst();
    if (!settings?.googleClientId || !settings?.googleClientSecret) {
      throw new Error('Google Calendar não configurado. Configure o Client ID e Secret nas configurações.');
    }

    const oauth2Client = this.getOAuth2Client(settings);
    
    return oauth2Client.generateAuthUrl({
      access_type: 'offline',
      scope: [
        'https://www.googleapis.com/auth/calendar',
        'https://www.googleapis.com/auth/userinfo.email',
      ],
      prompt: 'consent',
    });
  }

  async handleCallback(code: string): Promise<{ email?: string }> {
    const settings = await prisma.companySettings.findFirst();
    if (!settings) throw new Error('Configurações não encontradas');

    const oauth2Client = this.getOAuth2Client(settings);
    const { tokens } = await oauth2Client.getToken(code);
    oauth2Client.setCredentials(tokens);

    let email: string | undefined;
    try {
      const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
      const userInfo = await oauth2.userinfo.get();
      email = userInfo.data.email || undefined;
    } catch (e: any) {
      logger.warn(`Could not fetch user email during calendar OAuth callback: ${e.message}`);
    }

    await prisma.companySettings.update({
      where: { id: settings.id },
      data: {
        googleRefreshToken: tokens.refresh_token || settings.googleRefreshToken,
        calendarConnected: true,
        googleEmail: email || settings.googleEmail,
      },
    });

    logger.info(`Google Calendar connected successfully${email ? ` (${email})` : ''}`);
    return { email };
  }

  async disconnect(): Promise<void> {
    const settings = await prisma.companySettings.findFirst();
    if (!settings) return;

    await prisma.companySettings.update({
      where: { id: settings.id },
      data: {
        googleRefreshToken: null,
        calendarConnected: false,
        googleEmail: null,
      },
    });
    logger.info('Google Calendar disconnected');
  }

  async syncExistingAppointments(): Promise<{ total: number; synced: number }> {
    const appointments = await prisma.appointment.findMany({
      where: {
        status: { in: ['SCHEDULED', 'CONFIRMED', 'scheduled', 'confirmed'] },
        scheduledAt: { gte: new Date() },
      },
      include: { client: true, quote: true },
    });

    let synced = 0;
    for (const app of appointments) {
      const res = await this.createEvent(
        app.client.name || 'Cliente',
        app.client.phone,
        app.address,
        app.scheduledAt,
        app.quote?.serviceType || 'Visita Técnica',
        (app.quote?.collectedInfo as any) || {},
        app.quote?.conversationId || ''
      );
      if (res.success) {
        synced++;
        await prisma.appointment.update({
          where: { id: app.id },
          data: { calendarEventId: res.eventId },
        });
      }
    }
    return { total: appointments.length, synced };
  }

  async getAvailableSlots(
    date: Date,
    daysAhead: number = 5
  ): Promise<{ date: string; time: string; dateTime: Date }[]> {
    const settings = await prisma.companySettings.findFirst();
    if (!settings?.calendarConnected || !settings?.googleRefreshToken) {
      logger.warn('Google Calendar not connected, returning empty slots');
      return [];
    }

    try {
      const oauth2Client = this.getOAuth2Client(settings);
      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

      const startDate = new Date(date);
      const endDate = new Date(date);
      endDate.setDate(endDate.getDate() + daysAhead);

      // Get existing events
      const events = await calendar.events.list({
        calendarId: settings.googleCalendarId || 'primary',
        timeMin: startDate.toISOString(),
        timeMax: endDate.toISOString(),
        singleEvents: true,
        orderBy: 'startTime',
      });

      const busySlots = (events.data.items || [])
        .filter(e => e.start?.dateTime && e.end?.dateTime)
        .map(e => ({
          start: new Date(e.start!.dateTime!),
          end: new Date(e.end!.dateTime!),
        }));

      // Parse working hours
      const workingHours = settings.workingHours as any || {
        start: '08:00',
        end: '18:00',
        days: [1, 2, 3, 4, 5], // Mon-Fri
      };

      const visitDuration = settings.visitDuration || 60;
      const interval = settings.visitInterval || 30;

      // Generate available slots
      const slots: { date: string; time: string; dateTime: Date }[] = [];
      const current = new Date(startDate);

      while (current < endDate && slots.length < 10) {
        const dayOfWeek = current.getDay();
        
        if (workingHours.days?.includes(dayOfWeek)) {
          const [startHour, startMin] = (workingHours.start || '08:00').split(':').map(Number);
          const [endHour, endMin] = (workingHours.end || '18:00').split(':').map(Number);

          const slotStart = new Date(current);
          slotStart.setHours(startHour, startMin, 0, 0);

          const dayEnd = new Date(current);
          dayEnd.setHours(endHour, endMin, 0, 0);

          while (slotStart < dayEnd && slots.length < 10) {
            const slotEnd = new Date(slotStart);
            slotEnd.setMinutes(slotEnd.getMinutes() + visitDuration);

            // Check if slot is available
            const isAvailable = !busySlots.some(busy => {
              const bufferStart = new Date(busy.start);
              bufferStart.setMinutes(bufferStart.getMinutes() - interval);
              const bufferEnd = new Date(busy.end);
              bufferEnd.setMinutes(bufferEnd.getMinutes() + interval);
              return slotStart < bufferEnd && slotEnd > bufferStart;
            });

            // Only future slots
            if (isAvailable && slotStart > new Date()) {
              slots.push({
                date: slotStart.toLocaleDateString('pt-BR', { 
                  weekday: 'long', 
                  day: '2-digit', 
                  month: '2-digit',
                  year: 'numeric',
                }),
                time: slotStart.toLocaleTimeString('pt-BR', { 
                  hour: '2-digit', 
                  minute: '2-digit' 
                }),
                dateTime: new Date(slotStart),
              });
            }

            slotStart.setMinutes(slotStart.getMinutes() + visitDuration + interval);
          }
        }

        current.setDate(current.getDate() + 1);
      }

      await prisma.integrationLog.create({
        data: {
          service: 'calendar',
          action: 'getAvailableSlots',
          status: 'success',
          response: { slotsFound: slots.length },
        },
      }).catch(() => {});

      return slots;
    } catch (error: any) {
      logger.error('Failed to get calendar slots:', error);

      await prisma.integrationLog.create({
        data: {
          service: 'calendar',
          action: 'getAvailableSlots',
          status: 'error',
          errorMessage: error.message,
        },
      }).catch(() => {});

      return [];
    }
  }

  async createEvent(
    clientName: string,
    clientPhone: string,
    address: string,
    scheduledAt: Date,
    serviceType: string,
    collectedInfo: Record<string, any>,
    conversationId: string
  ): Promise<{ eventId: string; success: boolean }> {
    const settings = await prisma.companySettings.findFirst();
    if (!settings?.calendarConnected || !settings?.googleRefreshToken) {
      logger.warn('Google Calendar not connected');
      return { eventId: '', success: false };
    }

    try {
      const oauth2Client = this.getOAuth2Client(settings);
      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

      const endTime = new Date(scheduledAt);
      endTime.setMinutes(endTime.getMinutes() + (settings.visitDuration || 60));

      const description = [
        `📋 VISITA TÉCNICA`,
        ``,
        `Cliente: ${clientName || 'Não informado'}`,
        `Telefone: ${clientPhone}`,
        `Endereço: ${address}`,
        `Serviço: ${serviceType || 'Não especificado'}`,
        ``,
        `Informações coletadas:`,
        ...Object.entries(collectedInfo)
          .filter(([k, v]) => v && !k.startsWith('asked_'))
          .map(([k, v]) => `- ${k}: ${v}`),
        ``,
        `ID do atendimento: ${conversationId}`,
      ].join('\n');

      const event = await calendar.events.insert({
        calendarId: settings.googleCalendarId || 'primary',
        requestBody: {
          summary: `Visita - ${clientName || clientPhone} - ${serviceType || 'Avaliação'}`,
          description,
          location: address,
          start: {
            dateTime: scheduledAt.toISOString(),
            timeZone: settings.timezone || 'America/Sao_Paulo',
          },
          end: {
            dateTime: endTime.toISOString(),
            timeZone: settings.timezone || 'America/Sao_Paulo',
          },
          reminders: {
            useDefault: false,
            overrides: [
              { method: 'popup', minutes: 30 },
              { method: 'popup', minutes: 60 },
            ],
          },
        },
      });

      const eventId = event.data.id || '';

      await prisma.integrationLog.create({
        data: {
          service: 'calendar',
          action: 'createEvent',
          status: 'success',
          response: { eventId },
        },
      }).catch(() => {});

      logger.info(`Calendar event created: ${eventId}`);
      return { eventId, success: true };
    } catch (error: any) {
      logger.error('Failed to create calendar event:', error);

      await prisma.integrationLog.create({
        data: {
          service: 'calendar',
          action: 'createEvent',
          status: 'error',
          errorMessage: error.message,
        },
      }).catch(() => {});

      return { eventId: '', success: false };
    }
  }

  async cancelEvent(calendarEventId: string): Promise<boolean> {
    const settings = await prisma.companySettings.findFirst();
    if (!settings?.calendarConnected || !settings?.googleRefreshToken) return false;

    try {
      const oauth2Client = this.getOAuth2Client(settings);
      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

      await calendar.events.delete({
        calendarId: settings.googleCalendarId || 'primary',
        eventId: calendarEventId,
      });

      logger.info(`Calendar event cancelled: ${calendarEventId}`);
      return true;
    } catch (error) {
      logger.error('Failed to cancel calendar event:', error);
      return false;
    }
  }

  async rescheduleEvent(
    calendarEventId: string,
    newDateTime: Date
  ): Promise<boolean> {
    const settings = await prisma.companySettings.findFirst();
    if (!settings?.calendarConnected || !settings?.googleRefreshToken) return false;

    try {
      const oauth2Client = this.getOAuth2Client(settings);
      const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

      const endTime = new Date(newDateTime);
      endTime.setMinutes(endTime.getMinutes() + (settings.visitDuration || 60));

      await calendar.events.patch({
        calendarId: settings.googleCalendarId || 'primary',
        eventId: calendarEventId,
        requestBody: {
          start: {
            dateTime: newDateTime.toISOString(),
            timeZone: settings.timezone || 'America/Sao_Paulo',
          },
          end: {
            dateTime: endTime.toISOString(),
            timeZone: settings.timezone || 'America/Sao_Paulo',
          },
        },
      });

      logger.info(`Calendar event rescheduled: ${calendarEventId}`);
      return true;
    } catch (error) {
      logger.error('Failed to reschedule calendar event:', error);
      return false;
    }
  }

  async isConnected(): Promise<boolean> {
    const settings = await prisma.companySettings.findFirst();
    return !!(settings?.calendarConnected && settings?.googleRefreshToken);
  }
}

export const calendarService = new CalendarService();
