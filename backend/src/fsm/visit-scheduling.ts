import { ConversationState } from '@prisma/client';
import { SlotProblem, openHoursOn, visitService, visitTimezone, PENDING_STATUS } from '../services/visit.service';
import {
  formatWhen,
  LocalDate,
  LocalTime,
  nextMonday,
  normalizeText,
  ParsedWhen,
  parseWhen,
  toLocalDate,
  toUtc,
} from '../utils/datetime';

// Quem decide o horário e grava a visita é este código, não o texto da IA:
// assim o cliente nunca recebe "está marcado" sem a visita existir na Agenda.

/** Andamento guardado em collectedData. O prefixo "asked_" o mantém fora do que é mostrado e enviado à IA. */
interface SchedulingProgress {
  options?: string[]; // horários oferecidos na última mensagem, na ordem em que foram numerados
  date?: LocalDate;
  time?: LocalTime;
  misses?: number; // respostas seguidas que não deu para entender
}

export interface SchedulingResult {
  response: string;
  newState: ConversationState;
  aiEnabled?: boolean;
  collectedData: Record<string, any>;
  needsHuman?: boolean;
}

interface SchedulingInput {
  conversation: any;
  text: string;
  intent: { intent: string; entities?: Record<string, any> };
  collectedData: Record<string, any>;
  settings: any;
  /** Primeira frase quando a conversa acabou de entrar no agendamento */
  intro?: string;
  /** Resposta da IA a uma dúvida feita no meio do agendamento */
  answerQuestion: () => Promise<string>;
  now?: Date;
}

const MAX_MISSES = 3;
const NEGATION = /\b(?:nao|nem|nunca|impossivel)\b/;
// Só vale como "sim" a mensagem feita apenas destas palavras: "ok, vou ver com minha esposa" não confirma nada
const YES_WORDS =
  /\b(?:sim|pode ser|pode|isso(?: mesmo)?|ok|okay|confirm(?:o|a|ado|ar|e)|fechado|combinado|beleza|blz|perfeito|certo|claro|com certeza|(?:es)?ta (?:bom|otimo|certo)|otimo|quero|aceito|vamos|bora|marcar?|marque|agendar?|agende|s)\b|👍|✅|👌/g;
const FILLER_WORDS =
  /\b(?:por favor|pfv|pf|obrigad[oa]|obg|valeu|show|esse|este|nesse|horario|dia|visita|gostaria|eu|para|pra|mim|uma?|[aoe])\b/g;
const STREET = /\b(?:rua|av|avenida|travessa|alameda|praca|rodovia|estrada|condominio|chacara|sitio|fazenda|quadra|lote)\b/;
const NUMBERED_PLACE = /[a-z]{3,},? ?(?:n[ºo.]* ?)?\d{1,5}(?: ?[,-]|$| (?:ap|apto|bairro|casa|bloco)\b)/;

/** Descarta os trechos negados: em "terça não dá, pode ser quarta", sobra só "pode ser quarta". */
function affirmative(text: string): string {
  return text
    .split(/[,;!?\n]|\.(?!\d)|\b(?:mas|porem|só que|so que)\b/i)
    .filter((part) => !NEGATION.test(normalizeText(part)))
    .join(', ');
}

function isYes(text: string): boolean {
  const t = normalizeText(text);
  if (t.includes('?') || !t.match(YES_WORDS)) return false;
  return !/[a-z0-9]/.test(t.replace(YES_WORDS, ' ').replace(FILLER_WORDS, ' '));
}

function lastSentMessage(conversation: any): string {
  const sent = (conversation.messages || []).filter((m: any) => m.direction === 'OUTGOING');
  return sent.reduce((a: any, b: any) => (!a || b.timestamp > a.timestamp ? b : a), null)?.content || '';
}

/** O cliente pediu uma visita ou aceitou a que foi oferecida na mensagem anterior? */
export function wantsVisit(conversation: any, text: string, intent: { intent: string }): boolean {
  if (intent.intent === 'agendamento') return true;
  const asked = normalizeText(affirmative(text));
  if (/\b(?:agendar|marcar|agende|marque|quero|queria|gostaria|preciso|solicitar)\b.{0,40}\bvisita\b/.test(asked)) return true;
  const last = lastSentMessage(conversation);
  return /visita/i.test(last) && last.includes('?') && isYes(text);
}

function refusesVisit(text: string): boolean {
  return /\bnao (?:quero|preciso|precisa)\b.{0,25}\bvisita\b|\b(?:desist\w+|cancel\w+)\b/.test(normalizeText(text));
}

/** Endereço completo, juntando rua, bairro e cidade sem repetir o que já veio escrito. */
function fullAddress(data: Record<string, any>): string {
  return [data.endereco, data.bairro, data.cidade]
    .filter((part) => typeof part === 'string' && part.trim())
    .map((part) => part.trim())
    .reduce<string[]>(
      (all, part) => (normalizeText(all.join(', ')).includes(normalizeText(part)) ? all : [...all, part]),
      []
    )
    .join(', ');
}

/** Tira o endereço do texto: "Rua 7 de Setembro" e "Av. 15 de Novembro" não são datas. */
function withoutAddress(text: string, address: string): string {
  const street = new RegExp(`${STREET.source}\\.?[^,;\\n]*`, 'g');
  return normalizeText(text).replace(normalizeText(address), ' ').replace(street, ' ');
}

function chosenOption(text: string, options: string[]): Date | null {
  const t = normalizeText(text);
  const ordinals = ['primeir', 'segund', 'terceir', 'quart', 'quint', 'sext'];
  const digit = t.match(/^(?:pode ser |quero )?(?:[ao] )?(?:opcao |numero |n[ºo]? ?)?([1-9])[.)!]*$/);
  // "a segunda" sozinho pode ser o dia da semana, por isso exige a palavra "opção" (menos em "a primeira")
  const ordinal =
    t.match(/\b(primeir|segund|terceir|quart|quint|sext)[ao] (?:opcao|horario)$/) ||
    t.match(/^(?:pode ser |quero |prefiro )?(?:[ao] )?(primeir)[ao]$/);
  const index = digit ? Number(digit[1]) - 1 : ordinal ? ordinals.indexOf(ordinal[1]) : -1;
  return options[index] ? new Date(options[index]) : null;
}

const PROBLEM_TEXT: Record<SlotProblem, string> = {
  past: 'Esse horário já passou.',
  too_soon: 'Esse horário está muito em cima para nossa equipe se organizar.',
  too_far: 'Ainda não consigo marcar com tanta antecedência.',
  closed: 'Não fazemos visitas nesse dia.',
  out_of_hours: 'Esse horário fica fora do nosso atendimento.',
  busy: 'Esse horário já está ocupado.',
};

const two = (n: number) => String(n).padStart(2, '0');

export async function continueScheduling(input: SchedulingInput): Promise<SchedulingResult> {
  const { conversation, text, intent, settings } = input;
  const now = input.now || new Date();
  const tz = visitTimezone(settings);
  const collectedData = { ...input.collectedData };
  const progress: SchedulingProgress = { ...(collectedData.asked_visit || {}) };
  const starting = input.intro !== undefined;

  const reply = (response: string, next: SchedulingProgress): SchedulingResult => ({
    response: input.intro ? `${input.intro}\n\n${response}` : response,
    newState: ConversationState.AGUARDANDO_AGENDAMENTO,
    collectedData: { ...collectedData, asked_visit: next },
  });

  const handOver = (response: string): SchedulingResult => ({
    response,
    newState: ConversationState.TRANSFERIDO_HUMANO,
    aiEnabled: false,
    collectedData,
    needsHuman: true,
  });

  if (!starting && refusesVisit(text)) {
    return handOver('Sem problemas! Vou avisar nosso responsável, que continua o atendimento com você por aqui. 😊');
  }

  const hadAddress = !!fullAddress(collectedData) && !!collectedData.endereco;
  for (const field of ['endereco', 'bairro', 'cidade']) {
    if (intent.entities?.[field]) collectedData[field] = intent.entities[field];
  }
  if (!collectedData.endereco && !starting) {
    const t = normalizeText(text);
    const when = parseWhen(text, now, tz);
    // Localização enviada pelo WhatsApp: as coordenadas abrem direto no mapa da Agenda
    const pin = text.match(/^Localização: Lat (-?[\d.]+), Long (-?[\d.]+)/);
    if (pin) collectedData.endereco = `${pin[1]}, ${pin[2]}`;
    else if (STREET.test(t) || (NUMBERED_PLACE.test(t) && !when.date && !when.time)) collectedData.endereco = text.trim();
  }
  const address = fullAddress(collectedData);
  const gaveAddress = !hadAddress && !!collectedData.endereco;

  const wanted = parseWhen(affirmative(withoutAddress(text, collectedData.endereco || '')), now, tz);
  const options = progress.options || [];
  // Se todos os horários oferecidos são do mesmo dia, "às 15h" ou "de tarde" se refere a ele
  const offeredDays = new Set(options.map((o) => JSON.stringify(toLocalDate(new Date(o), tz))));
  if (!wanted.date && !wanted.nextWeek && (wanted.time || wanted.period) && offeredDays.size === 1) {
    wanted.date = toLocalDate(new Date(options[0]), tz);
  }
  const date = wanted.date || progress.date;
  const time = wanted.time || progress.time;

  if (!collectedData.endereco) {
    // Guarda o dia que ele já disse e usa depois que o endereço chegar
    if (!starting && text.includes('?')) {
      return reply(`${await input.answerQuestion()}\n\nPara agendar a visita, me informe o endereço da obra, por favor.`, { date, time });
    }
    const misses = starting ? 0 : (progress.misses || 0) + (wanted.date || wanted.time ? 0 : 1);
    if (misses >= MAX_MISSES) {
      return handOver('Vou pedir para nosso responsável combinar a visita direto com você por aqui. 😊');
    }
    return reply('Para agendar, preciso do endereço da obra (rua, número, bairro e cidade). Pode me informar?', { date, time, misses });
  }

  const understood = !!(wanted.date || wanted.time || wanted.period || wanted.nextWeek);

  // Lista horários e guarda a ordem, para o cliente poder responder só com o número
  const offer = async (lead: string, wanted: ParsedWhen): Promise<SchedulingResult> => {
    const today = toLocalDate(now, tz);
    const specific = wanted.date
      ? await visitService.availableSlots(settings, wanted.date, 1, wanted.period, now)
      : wanted.nextWeek || wanted.period
        ? await visitService.availableSlots(settings, wanted.nextWeek ? nextMonday(today) : today, 7, wanted.period, now)
        : [];
    const missed = !specific.length && (wanted.date || wanted.nextWeek || wanted.period);
    const slots = specific.length ? specific.slice(0, 6) : await visitService.suggestSlots(settings, now);
    if (!slots.length) {
      return handOver('Nossa agenda está cheia nos próximos dias. Nosso responsável vai falar com você por aqui para combinar o melhor horário. 😊');
    }
    const list = slots.map((slot, i) => `${i + 1}) ${formatWhen(slot, tz)}`).join('\n');
    const head = [lead, missed ? 'Não encontrei horário livre nesse período.' : ''].filter(Boolean).join(' ');
    return reply(
      `${head ? `${head}\n\n` : ''}Tenho estes horários para a visita:\n\n${list}\n\nQual fica melhor? Pode responder com o número ou sugerir outro dia e horário.`,
      { options: slots.map((slot) => slot.toISOString()), misses: understood ? 0 : progress.misses }
    );
  };

  let slot = chosenOption(text, options);
  let agreed = !!slot;

  if (!slot && wanted.time && !wanted.date && !progress.date) {
    // Só a hora: vale se apenas um dos horários oferecidos for nela
    const matches = options.filter((o) => {
      const at = toUtc(toLocalDate(new Date(o), tz), wanted.time!, tz);
      return at.toISOString() === o;
    });
    if (matches.length === 1) [slot, agreed] = [new Date(matches[0]), true];
  }
  if (!slot && (understood || gaveAddress) && date && time) {
    slot = toUtc(date, time, tz);
    agreed = options.includes(slot.toISOString());
  }
  if (!slot && options.length === 1 && isYes(text)) [slot, agreed] = [new Date(options[0]), true];

  if (slot) {
    const problem = await visitService.checkSlot(settings, slot, now);
    if (problem) {
      const hours = problem === 'out_of_hours' ? openHoursOn(settings, toLocalDate(slot, tz)) : null;
      const detail = hours
        ? ` Nesse dia atendemos das ${two(hours.open.h)}:${two(hours.open.mi)} às ${two(hours.close.h)}:${two(hours.close.mi)}.`
        : '';
      const sameDay = problem === 'busy' || problem === 'out_of_hours' || problem === 'too_soon';
      return offer(PROBLEM_TEXT[problem] + detail, sameDay ? { date: toLocalDate(slot, tz) } : {});
    }
    if (!agreed) {
      // Horário sugerido por ele: repete por extenso antes de gravar, para não marcar o dia errado
      return reply(`Tenho esse horário livre! Posso marcar a visita para ${formatWhen(slot, tz)}, em ${address}?`, {
        options: [slot.toISOString()],
      });
    }

    const quote = conversation.quoteRequests?.[0] || null;
    const collectedInfo = Object.fromEntries(Object.entries(collectedData).filter(([key]) => !key.startsWith('asked_')));
    const visit = await visitService.bookFromConversation({
      settings,
      client: conversation.client,
      conversationId: conversation.id,
      quote,
      scheduledAt: slot,
      address,
      collectedInfo,
    });
    if (!visit) return offer(PROBLEM_TEXT.busy, { date: toLocalDate(slot, tz) });

    delete collectedData.asked_visit;
    const summary = `📅 ${formatWhen(slot, tz)}\n📍 ${address}`;
    return {
      response:
        visit.status === PENDING_STATUS
          ? `Anotei seu pedido de visita! 📝\n\n${summary}\n\nNossa equipe vai confirmar o horário com você por aqui.`
          : `Sua visita está marcada! ✅\n\n${summary}\n\nSe precisar mudar, é só avisar por aqui.`,
      newState: ConversationState.VISITA_AGENDADA,
      aiEnabled: false,
      collectedData,
    };
  }

  if (wanted.time && !date) {
    return reply(`Para qual dia seria, às ${two(wanted.time.h)}:${two(wanted.time.mi)}?`, { options, time: wanted.time });
  }
  if (understood || gaveAddress || starting || !options.length) {
    const lead = gaveAddress && !starting ? 'Endereço anotado!' : '';
    return offer(lead, wanted.date ? wanted : { ...wanted, date: gaveAddress ? progress.date : undefined });
  }

  if (text.includes('?')) {
    return reply(`${await input.answerQuestion()}\n\nSobre a visita: algum dos horários que enviei funciona para você?`, progress);
  }
  const misses = (progress.misses || 0) + 1;
  if (misses >= MAX_MISSES) {
    return handOver('Vou pedir para nosso responsável combinar a visita direto com você por aqui. 😊');
  }
  if (NEGATION.test(normalizeText(text))) {
    return reply('Sem problemas! Qual dia e horário ficam melhores para você?', { misses });
  }
  if (options.length === 1) {
    return reply(
      `Posso marcar a visita para ${formatWhen(new Date(options[0]), tz)}? Responda "sim" ou me diga outro dia e horário.`,
      { options, misses }
    );
  }
  return reply(
    isYes(text)
      ? 'Qual dos horários fica melhor? Pode responder só com o número da opção.'
      : 'Não consegui entender o horário. Pode me dizer o dia e a hora, por exemplo "terça às 10h"?',
    { options, misses }
  );
}
