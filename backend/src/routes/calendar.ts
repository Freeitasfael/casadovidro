import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { calendarService } from '../services/calendar.service';
import { visitService, visitTimezone, PENDING_STATUS } from '../services/visit.service';
import { formatWhen, toLocalDate } from '../utils/datetime';
import { outgoingMessageQueue } from '../queues/message.queue';
import { parseTypedPhone } from '../utils/phone';

const router = Router();

// GET /api/calendar/status - Check calendar connection
router.get('/status', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const settings = await prisma.companySettings.findFirst();
    const connected = !!(settings?.calendarConnected && settings?.googleRefreshToken);
    return res.json({ connected, email: settings?.googleEmail || null });
  } catch (error) {
    return res.json({ connected: false, email: null });
  }
});

// GET /api/calendar/auth-url - Get OAuth URL
router.get('/auth-url', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const url = await calendarService.getAuthUrl();
    return res.json({ url });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
});

// POST /api/calendar/callback - Handle OAuth callback
router.post('/callback', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { code } = req.body;
    if (!code) return res.status(400).json({ error: 'Código de autorização é obrigatório' });
    
    const result = await calendarService.handleCallback(code);
    return res.json({ message: 'Google Calendar conectado com sucesso', email: result.email });
  } catch (error: any) {
    return res.status(400).json({ error: error.message });
  }
});

// POST /api/calendar/disconnect - Disconnect Google account
router.post('/disconnect', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await calendarService.disconnect();
    return res.json({ message: 'Google Calendar desconectado com sucesso' });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// POST /api/calendar/sync-all - Migrate/Sync existing appointments
router.post('/sync-all', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const result = await calendarService.syncExistingAppointments();
    return res.json({
      message: `${result.synced} de ${result.total} visitas sincronizadas com sucesso.`,
      result,
    });
  } catch (error: any) {
    return res.status(500).json({ error: error.message });
  }
});

// GET /api/calendar/slots - Get available slots
router.get('/slots', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { date, days = '5' } = req.query;
    const settings = await prisma.companySettings.findFirst();
    const timeZone = visitTimezone(settings);
    const from = toLocalDate(date ? new Date(date as string) : new Date(), timeZone);
    const count = Math.min(Math.max(parseInt(days as string, 10) || 5, 1), 31);
    const slots = (await visitService.availableSlots(settings, from, count)).map((slot) => ({
      dateTime: slot,
      label: formatWhen(slot, timeZone),
    }));
    return res.json({ slots });
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao consultar horários' });
  }
});

// GET /api/calendar/appointments - List appointments
router.get('/appointments', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate, status } = req.query;
    const where: any = {};
    
    if (startDate || endDate) {
      where.scheduledAt = {};
      if (startDate) where.scheduledAt.gte = new Date(startDate as string);
      if (endDate) where.scheduledAt.lte = new Date(endDate as string);
    }
    if (status) where.status = status;

    const appointments = await prisma.appointment.findMany({
      where,
      include: {
        client: true,
        quote: true,
      },
      orderBy: { scheduledAt: 'asc' },
    });

    return res.json({ appointments });
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao listar agendamentos' });
  }
});

// POST /api/calendar/appointments - Create appointment
router.post('/appointments', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { clientId, clientName, phone, quoteId, scheduledAt, address, serviceType, collectedInfo } = req.body;

    const name = String(clientName ?? '').trim();
    const visitAddress = String(address ?? '').trim();
    if ((!clientId && !(name && phone)) || !scheduledAt || !visitAddress) {
      return res.status(400).json({ error: 'Cliente, data e endereço são obrigatórios' });
    }

    const scheduleDate = new Date(scheduledAt);
    if (isNaN(scheduleDate.getTime())) {
      return res.status(400).json({ error: 'Data inválida' });
    }

    let client;
    if (clientId) {
      client = await prisma.client.findUnique({ where: { id: clientId } });
      if (!client) return res.status(404).json({ error: 'Cliente não encontrado' });
    } else {
      // Cadastro manual pelo painel: reaproveita quem já tem esse telefone e não troca o nome existente
      const clientPhone = parseTypedPhone(phone);
      if (!clientPhone) {
        return res.status(400).json({ error: 'Telefone inválido. Informe o DDD e o número.' });
      }
      client = await prisma.client.upsert({
        where: { phone: clientPhone },
        update: {},
        create: { phone: clientPhone, name, address: visitAddress },
      });
    }

    // Create event in Google Calendar
    const calendarResult = await calendarService.createEvent(
      client.name || '',
      client.phone,
      visitAddress,
      scheduleDate,
      serviceType || '',
      collectedInfo || {},
      quoteId || ''
    );

    // Create appointment in database
    const settings = await prisma.companySettings.findFirst();
    const appointment = await prisma.appointment.create({
      data: {
        clientId: client.id,
        quoteId: quoteId || null,
        calendarEventId: calendarResult.eventId || null,
        scheduledAt: scheduleDate,
        durationMinutes: settings?.visitDuration || 60,
        address: visitAddress,
        // Sempre 'scheduled': é o que a sincronização busca para enviar ao Google depois de conectado
        status: 'scheduled',
        eventDetails: {
          serviceType,
          collectedInfo,
          calendarSynced: calendarResult.success,
        },
      },
      include: { client: true },
    });

    // Update quote if provided
    if (quoteId) {
      await prisma.quoteRequest.update({
        where: { id: quoteId },
        data: { status: 'VISITA_AGENDADA', needsVisit: true },
      });
    }

    await visitService.notifyOwner(settings, client, scheduleDate, visitAddress);

    return res.json(appointment);
  } catch (error) {
    console.error('Error creating appointment:', error);
    return res.status(500).json({ error: 'Erro ao criar agendamento' });
  }
});

// PUT /api/calendar/appointments/:id/confirm - Aprova a visita pedida na conversa e avisa o cliente
router.put('/appointments/:id/confirm', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const current = await prisma.appointment.findUnique({ where: { id: req.params.id } });
    if (!current) return res.status(404).json({ error: 'Agendamento não encontrado' });
    if (current.status === PENDING_STATUS && current.scheduledAt <= new Date()) {
      return res.status(400).json({ error: 'O horário dessa visita já passou. Combine outro com o cliente.' });
    }

    const result = await visitService.confirmPending(req.params.id);
    if (!result) return res.status(409).json({ error: 'Essa visita não está mais aguardando confirmação.' });

    const { appointment, client } = result;
    const conversationId = (appointment.eventDetails as Record<string, any>)?.conversationId;
    if (conversationId) {
      const when = formatWhen(appointment.scheduledAt, visitTimezone(await prisma.companySettings.findFirst()));
      await outgoingMessageQueue.add('send-message', {
        conversationId,
        content: `Sua visita está confirmada! ✅\n\n📅 ${when}\n📍 ${appointment.address}\n\nSe precisar mudar, é só avisar por aqui.`,
        clientPhone: client.phone,
      });
    }
    return res.json({ ...appointment, client });
  } catch (error) {
    console.error('Error confirming appointment:', error);
    return res.status(500).json({ error: 'Erro ao confirmar a visita' });
  }
});

// PUT /api/calendar/appointments/:id/cancel
router.put('/appointments/:id/cancel', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const appointment = await prisma.appointment.findUnique({ where: { id: req.params.id } });
    if (!appointment) return res.status(404).json({ error: 'Agendamento não encontrado' });

    if (appointment.calendarEventId) {
      await calendarService.cancelEvent(appointment.calendarEventId);
    }

    await prisma.appointment.update({
      where: { id: req.params.id },
      data: { status: 'cancelled' },
    });

    return res.json({ message: 'Agendamento cancelado' });
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao cancelar agendamento' });
  }
});

// PUT /api/calendar/appointments/:id/reschedule
router.put('/appointments/:id/reschedule', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { newDateTime } = req.body;
    if (!newDateTime) return res.status(400).json({ error: 'Nova data é obrigatória' });

    const appointment = await prisma.appointment.findUnique({ where: { id: req.params.id } });
    if (!appointment) return res.status(404).json({ error: 'Agendamento não encontrado' });

    const newDate = new Date(newDateTime);

    if (appointment.calendarEventId) {
      await calendarService.rescheduleEvent(appointment.calendarEventId, newDate);
    }

    await prisma.appointment.update({
      where: { id: req.params.id },
      data: {
        scheduledAt: newDate,
        status: 'rescheduled',
      },
    });

    return res.json({ message: 'Agendamento reagendado' });
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao reagendar' });
  }
});

export default router;
