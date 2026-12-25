import { ConversationState } from '@prisma/client';

// State definitions with allowed transitions
export const STATE_TRANSITIONS: Record<ConversationState, ConversationState[]> = {
  NOVO: [
    ConversationState.EM_TRIAGEM,
    ConversationState.AGUARDANDO_AGENDAMENTO,
    ConversationState.TRANSFERIDO_HUMANO,
  ],
  EM_TRIAGEM: [
    ConversationState.AGUARDANDO_INFORMACOES,
    ConversationState.AGUARDANDO_ARQUIVO,
    ConversationState.AGUARDANDO_AGENDAMENTO,
    ConversationState.AGUARDANDO_ORCAMENTO,
    ConversationState.TRANSFERIDO_HUMANO,
    ConversationState.FINALIZADO,
  ],
  AGUARDANDO_INFORMACOES: [
    ConversationState.AGUARDANDO_ARQUIVO,
    ConversationState.AGUARDANDO_AGENDAMENTO,
    ConversationState.AGUARDANDO_ORCAMENTO,
    ConversationState.TRANSFERIDO_HUMANO,
    ConversationState.FINALIZADO,
  ],
  AGUARDANDO_ARQUIVO: [
    ConversationState.AGUARDANDO_ORCAMENTO,
    ConversationState.AGUARDANDO_AGENDAMENTO,
    ConversationState.AGUARDANDO_INFORMACOES,
    ConversationState.TRANSFERIDO_HUMANO,
    ConversationState.FINALIZADO,
  ],
  AGUARDANDO_AGENDAMENTO: [
    ConversationState.VISITA_AGENDADA,
    ConversationState.AGUARDANDO_INFORMACOES,
    ConversationState.TRANSFERIDO_HUMANO,
    ConversationState.FINALIZADO,
  ],
  VISITA_AGENDADA: [
    ConversationState.AGUARDANDO_ORCAMENTO,
    ConversationState.TRANSFERIDO_HUMANO,
    ConversationState.FINALIZADO,
  ],
  AGUARDANDO_ORCAMENTO: [
    ConversationState.TRANSFERIDO_HUMANO,
    ConversationState.FINALIZADO,
  ],
  TRANSFERIDO_HUMANO: [
    ConversationState.EM_TRIAGEM, // Admin can reactivate AI
    ConversationState.FINALIZADO,
  ],
  FINALIZADO: [
    ConversationState.NOVO, // Can reopen
  ],
};

// State display names in Portuguese
export const STATE_LABELS: Record<ConversationState, string> = {
  NOVO: 'Novo',
  EM_TRIAGEM: 'Em Triagem',
  AGUARDANDO_INFORMACOES: 'Aguardando Informações',
  AGUARDANDO_ARQUIVO: 'Aguardando Arquivo',
  AGUARDANDO_AGENDAMENTO: 'Aguardando Agendamento',
  VISITA_AGENDADA: 'Visita Agendada',
  AGUARDANDO_ORCAMENTO: 'Aguardando Orçamento',
  TRANSFERIDO_HUMANO: 'Transferido p/ Humano',
  FINALIZADO: 'Finalizado',
};

// States where AI should be active
export const AI_ACTIVE_STATES: ConversationState[] = [
  ConversationState.NOVO,
  ConversationState.EM_TRIAGEM,
  ConversationState.AGUARDANDO_INFORMACOES,
  ConversationState.AGUARDANDO_ARQUIVO,
  ConversationState.AGUARDANDO_AGENDAMENTO,
];

// States where AI should be disabled
export const AI_INACTIVE_STATES: ConversationState[] = [
  ConversationState.VISITA_AGENDADA,
  ConversationState.AGUARDANDO_ORCAMENTO,
  ConversationState.TRANSFERIDO_HUMANO,
  ConversationState.FINALIZADO,
];

// Check if a transition is valid
export function isValidTransition(from: ConversationState, to: ConversationState): boolean {
  return STATE_TRANSITIONS[from]?.includes(to) || false;
}

// Check if AI should respond in this state
export function shouldAIRespond(state: ConversationState, aiEnabled: boolean): boolean {
  return aiEnabled && AI_ACTIVE_STATES.includes(state);
}
