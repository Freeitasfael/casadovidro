const LABELS: Record<string, string> = {
  // Conversas
  NOVO: 'Novo',
  EM_TRIAGEM: 'Em triagem',
  AGUARDANDO_INFORMACOES: 'Aguardando dados',
  AGUARDANDO_ARQUIVO: 'Aguardando arquivo',
  AGUARDANDO_AGENDAMENTO: 'Aguardando agendamento',
  TRANSFERIDO_HUMANO: 'Com atendente',
  // Orçamentos
  AGUARDANDO_VISITA: 'Aguardando visita',
  VISITA_AGENDADA: 'Visita agendada',
  AGUARDANDO_ORCAMENTO: 'Aguardando orçamento',
  ENCAMINHADO: 'Encaminhado',
  FINALIZADO: 'Finalizado',
  // Visitas
  scheduled: 'Agendada',
  confirmed: 'Confirmada',
  completed: 'Concluída',
  cancelled: 'Cancelada',
  rescheduled: 'Remarcada',
  pending_confirmation: 'A confirmar',
};

export function statusLabel(status?: string | null): string {
  if (!status) return LABELS.NOVO;
  return LABELS[status] || status.replace(/_/g, ' ');
}

/** 5534990000001 -> (34) 99000-0001. Formatos desconhecidos voltam como vieram. */
export function formatPhone(phone?: string | null): string {
  if (!phone) return '';
  const local = phone.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '');
  const m = local.match(/^(\d{2})(\d{4,5})(\d{4})$/);
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : phone;
}
