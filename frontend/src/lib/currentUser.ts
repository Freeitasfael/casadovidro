'use client';

import { createContext, useContext } from 'react';
import { PanelUser } from '@/types';

export const CurrentUserContext = createContext<PanelUser | null>(null);

// Só pode ser usado dentro do layout do painel, que carrega o usuário antes de exibir a tela
export function useCurrentUser(): PanelUser {
  const user = useContext(CurrentUserContext);
  if (!user) throw new Error('useCurrentUser fora do painel');
  return user;
}

export const MIN_PASSWORD = 8;

// Senha provisória sem caracteres parecidos (0/O, 1/l), fácil de passar por telefone
export function generatePassword(): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint32Array(12));
  const s = Array.from(bytes, (n) => chars[n % chars.length]).join('');
  return `${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8)}`;
}
