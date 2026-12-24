import axios from 'axios';
import prisma from '../config/database';
import { logger } from '../utils/logger';
import { env } from '../config/env';

const PING_INTERVAL_MS = 10 * 60 * 1000; // 10 minutos (Render hiberna após 15 min)

export function startKeepAliveService() {
  const backendUrl = env.BACKEND_URL;

  logger.info('[KEEP-ALIVE] Serviço de atividade contínua ativado (Anti-hibernação Render & Supabase).');

  // Executa o primeiro heartbeat após 1 minuto da inicialização
  setTimeout(() => {
    executeHeartbeat(backendUrl);
  }, 60 * 1000);

  // Mantém ciclo a cada 10 minutos
  setInterval(() => {
    executeHeartbeat(backendUrl);
  }, PING_INTERVAL_MS);
}

async function executeHeartbeat(backendUrl: string) {
  // 1. Manter Banco de Dados (Supabase / PostgreSQL) ativo contra pausa por inatividade
  try {
    const start = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    const latency = Date.now() - start;
    logger.info(`[KEEP-ALIVE] Supabase/PostgreSQL Heartbeat OK (${latency}ms) - banco ativo.`);
  } catch (err: any) {
    logger.warn(`[KEEP-ALIVE] Alerta no banco de dados: ${err.message}`);
  }

  // 2. Manter Backend no Render ativo (requisição HTTP pública externa)
  try {
    const healthUrl = `${backendUrl.replace(/\/$/, '')}/health`;
    await axios.get(healthUrl, { timeout: 20000 });
    logger.info(`[KEEP-ALIVE] Render Backend Ping OK (${healthUrl})`);
  } catch (err: any) {
    logger.debug(`[KEEP-ALIVE] Render Backend aviso: ${err.message}`);
  }

  // 3. Manter a Evolution API acordada: se ela hibernar, o WhatsApp desconecta.
  // Cada workspace do Render tem 750h grátis/mês, então ela precisa ficar em outro que não o do backend.
  try {
    const settings = await prisma.companySettings.findFirst({ select: { evolutionApiUrl: true } });
    const evolutionUrl = settings?.evolutionApiUrl || process.env.EVOLUTION_API_URL;
    if (!evolutionUrl) return;
    await axios.get(evolutionUrl, { timeout: 60000 }); // acordar leva até 1 minuto
    logger.info('[KEEP-ALIVE] Evolution API Ping OK');
  } catch (err: any) {
    logger.warn(`[KEEP-ALIVE] Evolution API não respondeu: ${err.message}`);
  }
}
