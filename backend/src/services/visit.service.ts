import { Appointment, Client, Prisma } from '@prisma/client';
import prisma from '../config/database';
import {
  addDays,
  compareDates,
  DEFAULT_TIMEZONE,
  LocalDate,
  LocalTime,
  Period,
  toLocalDate,
  toUtc,
  weekday,
} from '../utils/datetime';
import { calendarService } from './calendar.service';
import { notificationService } from './notification.service';

export const PENDING_STATUS = 'pending_confirmation';

const MIN_NOTICE_MS = 2 * 60 * 60 * 1000;
const MAX_DAYS_AHEAD = 60;
const DAY_KEYS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
// Feriados nacionais de data fixa (dia/mês). Os que mudam de data, como Carnaval, não entram.
const HOLIDAYS = ['1/1', '21/4', '1/5', '7/9', '12/10', '2/11', '15/11', '20/11', '25/12'];
// Trava única das reservas: duas conversas não ficam com o mesmo horário
const BOOKING_LOCK = 771001;

interface Busy {
  start: Date;
  end: Date;
}

export type SlotProblem = 'past' | 'too_soon' | 'too_far' | 'closed' | 'out_of_hours' | 'busy';

export interface OpenHours {
  open: LocalTime;
  close: LocalTime;
}

export function visitTimezone(settings: any): string {
  return settings?.timezone || DEFAULT_TIMEZONE;
}

export function openHoursOn(settings: any, date: LocalDate): OpenHours | null {
  const parse = (value: string): LocalTime => {
    const [h, mi] = value.split(':').map(Number);
    return { h, mi: mi || 0 };
  };
  if (HOLIDAYS.includes(`${date.d}/${date.m}`)) return null;
  const day = weekday(date);
  const config = settings?.workingHours?.[DAY_KEYS[day]];
  if (config) {
    return config.active && config.open && config.close
      ? { open: parse(config.open), close: parse(config.close) }
      : null;
  }
  return day >= 1 && day <= 5 ? { open: { h: 8, mi: 0 }, close: { h: 18, mi: 0 } } : null;
}

const durationMs = (settings: any) => (settings?.visitDuration || 60) * 60_000;
const gapMs = (settings: any) => (settings?.visitInterval ?? 30) * 60_000;

function isBusy(start: Date, busy: Busy[], settings: any): boolean {
  const end = start.getTime() + durationMs(settings);
  const gap = gapMs(settings);
  return busy.some((b) => start.getTime() < b.end.getTime() + gap && end + gap > b.start.getTime());
}

async function panelBusy(db: Pick<Prisma.TransactionClient, 'appointment'>, from: Date, to: Date): Promise<Busy[]> {
  const rows = await db.appointment.findMany({
    where: {
      status: { notIn: ['cancelled', 'completed'] },
      scheduledAt: { gte: new Date(from.getTime() - 24 * 60 * 60 * 1000), lte: to },
    },
    select: { scheduledAt: true, durationMinutes: true },
  });
  return rows.map((r) => ({
    start: r.scheduledAt,
    end: new Date(r.scheduledAt.getTime() + r.durationMinutes * 60_000),
  }));
}

class VisitService {
  /** Horários livres a partir de um dia, já descontando o painel e o Google Agenda. */
  async availableSlots(
    settings: any,
    from: LocalDate,
    days: number,
    period?: Period,
    now: Date = new Date()
  ): Promise<Date[]> {
    const tz = visitTimezone(settings);
    const rangeStart = toUtc(from, { h: 0, mi: 0 }, tz);
    const rangeEnd = toUtc(addDays(from, days), { h: 0, mi: 0 }, tz);
    const busy = [
      ...(await panelBusy(prisma, rangeStart, rangeEnd)),
      ...(await calendarService.getBusyTimes(rangeStart, rangeEnd)),
    ];

    const slots: Date[] = [];
    for (let i = 0; i < days; i++) {
      const date = addDays(from, i);
      const hours = openHoursOn(settings, date);
      if (!hours) continue;
      const close = toUtc(date, hours.close, tz).getTime();
      const noon = toUtc(date, { h: 12, mi: 0 }, tz).getTime();
      const step = durationMs(settings) + gapMs(settings);
      for (let at = toUtc(date, hours.open, tz).getTime(); at + durationMs(settings) <= close; at += step) {
        if (at < now.getTime() + MIN_NOTICE_MS) continue;
        if (period === 'manha' && at >= noon) continue;
        if (period === 'tarde' && at < noon) continue;
        const start = new Date(at);
        if (!isBusy(start, busy, settings)) slots.push(start);
      }
    }
    return slots;
  }

  /** Poucas opções bem distribuídas: um horário de manhã e um à tarde em até três dias. */
  async suggestSlots(settings: any, now: Date = new Date()): Promise<Date[]> {
    const tz = visitTimezone(settings);
    const all = await this.availableSlots(settings, toLocalDate(now, tz), 21, undefined, now);
    const byDay = new Map<string, Date[]>();
    for (const slot of all) {
      const { y, m, d } = toLocalDate(slot, tz);
      const key = `${y}-${m}-${d}`;
      byDay.set(key, [...(byDay.get(key) || []), slot]);
    }
    return [...byDay.values()].slice(0, 3).flatMap((slots) => {
      const afterLunch = toUtc(toLocalDate(slots[0], tz), { h: 13, mi: 0 }, tz);
      const afternoon = slots.find((s) => s >= afterLunch);
      return afternoon && afternoon !== slots[0] ? [slots[0], afternoon] : [slots[0]];
    });
  }

  /** Confere um horário pedido livremente pelo cliente. null = pode marcar. */
  async checkSlot(settings: any, start: Date, now: Date = new Date()): Promise<SlotProblem | null> {
    const tz = visitTimezone(settings);
    if (start <= now) return 'past';
    if (start.getTime() < now.getTime() + MIN_NOTICE_MS) return 'too_soon';
    const date = toLocalDate(start, tz);
    if (compareDates(date, addDays(toLocalDate(now, tz), MAX_DAYS_AHEAD)) > 0) return 'too_far';
    const hours = openHoursOn(settings, date);
    if (!hours) return 'closed';
    const end = start.getTime() + durationMs(settings);
    if (start < toUtc(date, hours.open, tz) || end > toUtc(date, hours.close, tz).getTime()) return 'out_of_hours';
    const until = new Date(end + gapMs(settings));
    const busy = [
      ...(await panelBusy(prisma, start, until)),
      ...(await calendarService.getBusyTimes(new Date(start.getTime() - gapMs(settings)), until)),
    ];
    return isBusy(start, busy, settings) ? 'busy' : null;
  }

  /**
   * Visita combinada com o cliente na conversa. Retorna null se o horário foi ocupado no meio do caminho.
   * Sem "confirmar automaticamente" ligado, fica pendente até alguém confirmar na Agenda.
   */
  async bookFromConversation(input: {
    settings: any;
    client: Client;
    conversationId: string;
    quote?: { id: string; serviceType: string | null } | null;
    scheduledAt: Date;
    address: string;
    collectedInfo: Record<string, any>;
  }): Promise<Appointment | null> {
    const { settings, client, quote, scheduledAt, address } = input;
    const status = settings.autoConfirmVisits ? 'scheduled' : PENDING_STATUS;

    const result = await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${BOOKING_LOCK}::bigint)`;
      // A mesma mensagem pode ser processada duas vezes pela fila
      const repeated = await tx.appointment.findFirst({
        where: { clientId: client.id, scheduledAt, status: { not: 'cancelled' } },
      });
      if (repeated) return { appointment: repeated, created: false };
      const until = new Date(scheduledAt.getTime() + durationMs(settings) + gapMs(settings));
      if (isBusy(scheduledAt, await panelBusy(tx, scheduledAt, until), settings)) return null;
      const appointment = await tx.appointment.create({
        data: {
          clientId: client.id,
          quoteId: quote?.id || null,
          scheduledAt,
          durationMinutes: settings.visitDuration || 60,
          address,
          status,
          eventDetails: {
            source: 'whatsapp',
            conversationId: input.conversationId,
            serviceType: quote?.serviceType || null,
            collectedInfo: input.collectedInfo,
            calendarSynced: false,
          },
        },
      });
      if (quote) {
        await tx.quoteRequest.update({
          where: { id: quote.id },
          data: { needsVisit: true, status: status === PENDING_STATUS ? 'AGUARDANDO_VISITA' : 'VISITA_AGENDADA' },
        });
      }
      return { appointment, created: true };
    });

    if (!result) return null;
    if (!result.created) return result.appointment;

    const appointment =
      status === PENDING_STATUS
        ? result.appointment
        : await this.sendToGoogle(result.appointment, client, input.conversationId);
    await this.notifyOwner(settings, client, scheduledAt, address, status === PENDING_STATUS);
    return appointment;
  }

  /** Cria o evento no Google, se estiver conectado, e anota o resultado na visita. */
  async sendToGoogle(appointment: Appointment, client: Client, reference: string): Promise<Appointment> {
    const details = (appointment.eventDetails as Record<string, any>) || {};
    const event = await calendarService.createEvent(
      client.name || '',
      client.phone,
      appointment.address,
      appointment.scheduledAt,
      details.serviceType || '',
      details.collectedInfo || {},
      reference
    );
    if (!event.success) return appointment;
    return prisma.appointment.update({
      where: { id: appointment.id },
      data: {
        calendarEventId: event.eventId || null,
        eventDetails: { ...details, calendarSynced: true },
      },
    });
  }

  /** Aprovação de um pedido vindo da conversa. null = já não estava pendente. */
  async confirmPending(id: string): Promise<{ appointment: Appointment; client: Client } | null> {
    const { count } = await prisma.appointment.updateMany({
      where: { id, status: PENDING_STATUS },
      data: { status: 'scheduled' },
    });
    if (count === 0) return null;
    const found = await prisma.appointment.findUniqueOrThrow({ where: { id }, include: { client: true } });
    if (found.quoteId) {
      await prisma.quoteRequest.update({ where: { id: found.quoteId }, data: { status: 'VISITA_AGENDADA' } });
    }
    const details = (found.eventDetails as Record<string, any>) || {};
    const appointment = await this.sendToGoogle(found, found.client, details.conversationId || '');
    return { appointment, client: found.client };
  }

  async notifyOwner(settings: any, client: Client, when: Date, address: string, pending = false): Promise<void> {
    const timeZone = visitTimezone(settings);
    await notificationService.notifyVisitBooked(
      client.name || '',
      client.phone,
      when.toLocaleDateString('pt-BR', { timeZone }),
      when.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone }),
      address,
      pending
    );
  }
}

export const visitService = new VisitService();
