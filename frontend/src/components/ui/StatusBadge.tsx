import React from 'react';
import { statusLabel } from '@/lib/labels';

const TONES: Record<string, string> = {
  blue: 'bg-blue-500/10 text-blue-300 border-blue-500/30',
  amber: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
  green: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
  purple: 'bg-purple-500/10 text-purple-300 border-purple-500/30',
  red: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
  gray: 'bg-slate-800 text-slate-300 border-slate-700',
};

function toneFor(status?: string | null): string {
  if (!status || status === 'NOVO' || status === 'EM_TRIAGEM') return TONES.blue;
  if (status === 'cancelled') return TONES.red;
  if (['VISITA_AGENDADA', 'scheduled', 'confirmed'].includes(status)) return TONES.green;
  if (['ENCAMINHADO', 'TRANSFERIDO_HUMANO'].includes(status)) return TONES.purple;
  if (status.startsWith('AGUARDANDO') || ['rescheduled', 'pending_confirmation'].includes(status)) return TONES.amber;
  return TONES.gray;
}

export function StatusBadge({ status }: { status?: string | null }) {
  return (
    <span
      className={`inline-block shrink-0 whitespace-nowrap px-2 py-0.5 rounded-full text-[11px] font-semibold border ${toneFor(status)}`}
    >
      {statusLabel(status)}
    </span>
  );
}
