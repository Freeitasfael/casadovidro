import dotenv from 'dotenv';
import crypto from 'crypto';
dotenv.config();

const isProduction = process.env.NODE_ENV === 'production';

// Em produção, um segredo padrão conhecido permitiria forjar sessões de admin.
if (isProduction && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET é obrigatório em produção');
}

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-in-production';
const FRONTEND_URL = (process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '');
// O Render define RENDER_EXTERNAL_URL automaticamente
const BACKEND_URL = (process.env.BACKEND_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:3001').replace(/\/$/, '');

export const env = {
  // Server
  PORT: parseInt(process.env.PORT || '3001'),
  NODE_ENV: process.env.NODE_ENV || 'development',
  
  // Database
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://vidrobot:vidrobot@localhost:5432/vidrobot',
  
  // Redis (opcional: sem REDIS_URL as filas rodam em memória, no próprio processo)
  REDIS_URL: process.env.REDIS_URL || '',
  
  // JWT
  JWT_SECRET,
  JWT_EXPIRY: process.env.JWT_EXPIRY || '7d',
  
  // Evolution API (WhatsApp)
  EVOLUTION_API_URL: process.env.EVOLUTION_API_URL || 'http://localhost:8080',
  EVOLUTION_API_KEY: process.env.EVOLUTION_API_KEY || '',
  WHATSAPP_INSTANCE: process.env.WHATSAPP_INSTANCE || 'vidrobot',
  WEBHOOK_URL: process.env.WEBHOOK_URL || `${BACKEND_URL}/api/webhooks/whatsapp`,
  // Token exigido no webhook. Se não for definido, é derivado do JWT_SECRET.
  WEBHOOK_SECRET:
    process.env.WEBHOOK_SECRET ||
    crypto.createHmac('sha256', JWT_SECRET).update('whatsapp-webhook').digest('hex'),
  
  // AI Provider
  AI_PROVIDER: process.env.AI_PROVIDER || 'gemini', // 'gemini' or 'openai'
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  AI_MODEL: process.env.AI_MODEL || 'gemini-flash-latest',
  
  // Google Calendar
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || '',
  GOOGLE_REDIRECT_URI: process.env.GOOGLE_REDIRECT_URI || `${FRONTEND_URL}/configuracoes/calendar/callback`,
  
  // Frontend URL (for CORS)
  FRONTEND_URL,
  BACKEND_URL,

  // Primeiro acesso ao painel (usado só quando ainda não existe nenhum admin)
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || '',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || '',

  // Dados fictícios e botões de simulação. Nunca ligar com clientes reais.
  DEMO_MODE: process.env.DEMO_MODE === 'true',
  
  // File Upload
  MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
  UPLOAD_DIR: process.env.UPLOAD_DIR || './uploads',
  
  // Company defaults
  DEFAULT_COMPANY_NAME: process.env.DEFAULT_COMPANY_NAME || 'Minha Vidraçaria',
  DEFAULT_TIMEZONE: process.env.DEFAULT_TIMEZONE || 'America/Sao_Paulo',
};
