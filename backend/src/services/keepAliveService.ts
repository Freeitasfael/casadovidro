import axios from 'axios';
import prisma from '../config/database';
import { logger } from '../utils/logger';
import { env } from '../config/env';

const PING_INTERVAL_MS = 10 * 60 * 1000; // 10 minutos (Render hiberna após 15 min)

export function startKeepAliveService() {
  // Só o backend: manter dois serviços grátis acordados estoura as 750h/mês do Render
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
}
