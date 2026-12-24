import bcrypt from 'bcryptjs';
import type { Server } from 'socket.io';
import prisma from '../config/database';

export const ROLES = ['admin', 'user'];

export const hashPassword = (password: string) => bcrypt.hash(password, 12);

export function normalizeEmail(email: unknown): string | null {
  if (typeof email !== 'string') return null;
  const value = email.trim().toLowerCase();
  return value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? value : null;
}

// Mensagem de erro, ou null se a senha servir. O bcrypt ignora o que passa de 72 bytes.
export function passwordProblem(password: unknown): string | null {
  if (typeof password !== 'string' || password.length < 8) {
    return 'A senha deve ter pelo menos 8 caracteres';
  }
  if (Buffer.byteLength(password) > 72) return 'A senha deve ter no máximo 72 caracteres';
  return null;
}

// Encerra as sessões do usuário e derruba as conexões em tempo real
export async function revokeSessions(adminId: string, io?: Server, exceptToken?: string) {
  await prisma.session.deleteMany({
    where: { adminId, ...(exceptToken ? { token: { not: exceptToken } } : {}) },
  });
  io?.in(`admin:${adminId}`).disconnectSockets(true);
}
