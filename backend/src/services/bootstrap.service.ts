import bcrypt from 'bcryptjs';
import prisma from '../config/database';
import { env } from '../config/env';
import { logger } from '../utils/logger';

// Cria o primeiro administrador a partir de ADMIN_EMAIL / ADMIN_PASSWORD
export async function ensureAdmin() {
  if ((await prisma.admin.count()) > 0) return;

  if (!env.ADMIN_EMAIL || env.ADMIN_PASSWORD.length < 8) {
    logger.warn('Nenhum admin cadastrado: defina ADMIN_EMAIL e ADMIN_PASSWORD (mínimo 8 caracteres) e reinicie.');
    return;
  }

  await prisma.admin.create({
    data: {
      email: env.ADMIN_EMAIL.trim().toLowerCase(),
      role: 'admin',
      name: 'Administrador Casa do Vidro',
      passwordHash: await bcrypt.hash(env.ADMIN_PASSWORD, 12),
    },
  });
  logger.info('Primeiro administrador criado a partir de ADMIN_EMAIL.');
}

// Helper to get or create settings singleton
export async function getOrCreateSettings() {
  let settings = await prisma.companySettings.findFirst();
  if (!settings) {
    settings = await prisma.companySettings.create({
      data: {
        companyName: 'Casa do Vidro',
        logoUrl: '/logo.png',
        phone: '11999999999',
        address: 'Av. Principal, 1000 - Centro',
        workingHours: {
          segunda: { open: '08:00', close: '18:00', active: true },
          terca: { open: '08:00', close: '18:00', active: true },
          quarta: { open: '08:00', close: '18:00', active: true },
          quinta: { open: '08:00', close: '18:00', active: true },
          sexta: { open: '08:00', close: '18:00', active: true },
          sabado: { open: '08:00', close: '12:00', active: true },
          domingo: { open: '00:00', close: '00:00', active: false },
        },
        aiProvider: 'gemini',
        aiModel: 'gemini-flash-latest',
        aiTemperature: 0.7,
        visitDuration: 60,
        visitInterval: 30,
        autoConfirmVisits: false,
        notifyNewQuote: true,
        notifyOldQuote: true,
        notifyFileReceived: true,
        notifyVisitBooked: true,
        notifyVisitChanged: true,
        notifyAiNeedsHelp: true,
        notifyDisconnect: true,
      },
    });
  }
  return settings;
}
