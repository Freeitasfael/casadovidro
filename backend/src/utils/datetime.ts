// Datas no fuso da empresa. O servidor roda em UTC, então nada aqui usa o fuso da máquina.

export const DEFAULT_TIMEZONE = 'America/Sao_Paulo';

export interface LocalDate {
  y: number;
  m: number; // 1-12
  d: number;
}

export interface LocalTime {
  h: number;
  mi: number;
}

export type Period = 'manha' | 'tarde';

export interface ParsedWhen {
  date?: LocalDate;
  time?: LocalTime;
  period?: Period;
  /** "semana que vem", sem dizer o dia */
  nextWeek?: boolean;
}

function partsIn(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)!.value);
  return { y: get('year'), m: get('month'), d: get('day'), h: get('hour'), mi: get('minute'), s: get('second') };
}

export function toLocalDate(date: Date, timeZone: string): LocalDate {
  const { y, m, d } = partsIn(date, timeZone);
  return { y, m, d };
}

export function toUtc(date: LocalDate, time: LocalTime, timeZone: string): Date {
  const wall = Date.UTC(date.y, date.m - 1, date.d, time.h, time.mi);
  const offsetAt = (ts: number) => {
    const p = partsIn(new Date(ts), timeZone);
    return Date.UTC(p.y, p.m - 1, p.d, p.h, p.mi, p.s) - ts;
  };
  // A segunda conta acerta os casos em que o fuso muda entre as duas estimativas
  return new Date(wall - offsetAt(wall - offsetAt(wall)));
}

export function addDays(date: LocalDate, days: number): LocalDate {
  const r = new Date(Date.UTC(date.y, date.m - 1, date.d + days));
  return { y: r.getUTCFullYear(), m: r.getUTCMonth() + 1, d: r.getUTCDate() };
}

/** 0 = domingo ... 6 = sábado */
export function weekday(date: LocalDate): number {
  return new Date(Date.UTC(date.y, date.m - 1, date.d)).getUTCDay();
}

export function compareDates(a: LocalDate, b: LocalDate): number {
  return Date.UTC(a.y, a.m - 1, a.d) - Date.UTC(b.y, b.m - 1, b.d);
}

function isRealDate(date: LocalDate): boolean {
  const r = new Date(Date.UTC(date.y, date.m - 1, date.d));
  return r.getUTCMonth() === date.m - 1 && r.getUTCDate() === date.d;
}

/** "terça-feira, 29/12 às 08:00" */
export function formatWhen(date: Date, timeZone: string): string {
  const day = date.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit', timeZone });
  const time = date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', timeZone });
  return `${day} às ${time}`;
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Segunda-feira da semana seguinte */
export function nextMonday(today: LocalDate): LocalDate {
  return addDays(today, (8 - weekday(today)) % 7 || 7);
}

const NEXT_WEEK = /\b(?:semana que vem|proxima semana|outra semana)\b/;
const WEEKDAYS = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado'];
const MONTHS = [
  'janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho',
  'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro',
];

function parseDate(t: string, today: LocalDate): LocalDate | undefined {
  // Sem ano informado, uma data que já passou é a do ano seguinte
  const upcoming = (d: number, m: number, year?: number): LocalDate | undefined => {
    const date = { y: year ?? today.y, m, d };
    if (m < 1 || m > 12) return undefined;
    if (year === undefined && isRealDate(date) && compareDates(date, today) < 0) date.y += 1;
    return isRealDate(date) ? date : undefined;
  };

  const numeric = t.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](\d{4}|\d{2}))?\b/);
  if (numeric) {
    const year = numeric[3] ? Number(numeric[3].length === 2 ? `20${numeric[3]}` : numeric[3]) : undefined;
    return upcoming(Number(numeric[1]), Number(numeric[2]), year);
  }

  const named = t.match(new RegExp(`\\b(\\d{1,2})(?:o)? de (${MONTHS.join('|')})(?: de (\\d{4}))?\\b`));
  if (named) {
    return upcoming(Number(named[1]), MONTHS.indexOf(named[2]) + 1, named[3] ? Number(named[3]) : undefined);
  }

  const day = t.match(/\bdia (\d{1,2})\b/);
  if (day) {
    for (let i = 0; i < 12; i++) {
      const month = ((today.m - 1 + i) % 12) + 1;
      const date = { y: today.y + Math.floor((today.m - 1 + i) / 12), m: month, d: Number(day[1]) };
      if (isRealDate(date) && compareDates(date, today) >= 0) return date;
    }
    return undefined;
  }

  if (/\bdepois de amanha\b/.test(t)) return addDays(today, 2);
  if (/\bamanha\b/.test(t)) return addDays(today, 1);
  if (/\bhoje\b/.test(t)) return today;

  const name = t.match(new RegExp(`\\b(${WEEKDAYS.join('|')})(?:[- ]feira)?\\b`));
  if (name) {
    const index = WEEKDAYS.indexOf(name[1]);
    if (NEXT_WEEK.test(t)) return addDays(nextMonday(today), (index + 6) % 7);
    const ahead = (index - weekday(today) + 7) % 7;
    return addDays(today, ahead === 0 ? 7 : ahead);
  }
  return undefined;
}

function parseTime(t: string): LocalTime | undefined {
  if (/\bmeio[- ]dia\b/.test(t)) return { h: 12, mi: 0 };

  const m =
    t.match(/\b(\d{1,2}):(\d{2})\b/) ||
    t.match(/\b(\d{1,2}) ?h(\d{2})\b/) ||
    t.match(/\b(\d{1,2}) ?h(?:oras?|rs?|s)?(?: e (\d{2}|meia))?\b/) ||
    t.match(/\bas (\d{1,2})(?: e (\d{2}|meia))?\b(?![/:])/) ||
    t.match(/\b(\d{1,2})(?: e (\d{2}|meia))? (?:da|de) (?:manha|tarde|noite)\b/);
  if (!m) return undefined;

  let h = Number(m[1]);
  const mi = m[2] ? (m[2] === 'meia' ? 30 : Number(m[2])) : 0;
  if (h > 23 || mi > 59) return undefined;
  if (h < 12 && /\b(?:da|de|a) (?:tarde|noite)\b/.test(t)) h += 12;
  // "às 2" e "às 3 e meia" são da tarde: ninguém marca visita de madrugada
  else if (h >= 1 && h <= 6 && !/\bda (?:manha|madrugada)\b/.test(t)) h += 12;
  return { h, mi };
}

/** Entende o dia e a hora que um cliente escreve em português. */
export function parseWhen(text: string, now: Date, timeZone: string): ParsedWhen {
  const t = normalizeText(text);
  const time = parseTime(t);
  const period: Period | undefined = /\b(?:de|da|pela|na) manha\b|^manha$/.test(t)
    ? 'manha'
    : /\btarde\b/.test(t.replace(/\bboa tarde\b/g, '')) && !/\bmais tarde\b/.test(t)
      ? 'tarde'
      : undefined;
  const date = parseDate(t, toLocalDate(now, timeZone));
  return { date, time, period: time ? undefined : period, nextWeek: !date && NEXT_WEEK.test(t) };
}
