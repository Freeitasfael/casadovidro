import dotenv from 'dotenv';
dotenv.config();

export const env = {
  // Server
  PORT: parseInt(process.env.PORT || '3001'),
  NODE_ENV: process.env.NODE_ENV || 'development',
  
  // Database
  DATABASE_URL: process.env.DATABASE_URL || 'postgresql://vidrobot:vidrobot@localhost:5432/vidrobot',
  
  // Redis
  REDIS_URL: process.env.REDIS_URL || 'redis://localhost:6379',
  
  // JWT
  JWT_SECRET: process.env.JWT_SECRET || 'dev-secret-change-in-production',
  JWT_EXPIRY: process.env.JWT_EXPIRY || '7d',

  // Senha do primeiro administrador, usada só quando ainda não existe nenhum
  ADMIN_INITIAL_PASSWORD: process.env.ADMIN_INITIAL_PASSWORD || 'admin123',

  // Pings periódicos contra hibernação (use "false" no plano grátis para não esgotar as horas mensais)
  KEEP_ALIVE_ENABLED: process.env.KEEP_ALIVE_ENABLED !== 'false',
  
  // Evolution API (WhatsApp)
  EVOLUTION_API_URL: process.env.EVOLUTION_API_URL || 'http://localhost:8080',
  EVOLUTION_API_KEY: process.env.EVOLUTION_API_KEY || '',
  WHATSAPP_INSTANCE: process.env.WHATSAPP_INSTANCE || 'vidrobot',
  WEBHOOK_URL: process.env.WEBHOOK_URL || 'http://localhost:3001/api/webhooks/evolution',
  
  // AI Provider
  AI_PROVIDER: process.env.AI_PROVIDER || 'gemini', // 'gemini' or 'openai'
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  AI_MODEL: process.env.AI_MODEL || 'gemini-2.0-flash',
  
  // Google Calendar
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  GOOGLE_CLIENT_SECRET: process.env.GOOGLE_CLIENT_SECRET || '',
  GOOGLE_REDIRECT_URI:
    process.env.GOOGLE_REDIRECT_URI ||
    `${(process.env.FRONTEND_URL || 'http://localhost:3000').replace(/\/$/, '')}/configuracoes/calendar/callback`,
  
  // Frontend URL (for CORS)
  FRONTEND_URL: process.env.FRONTEND_URL || 'http://localhost:3000',
  
  // File Upload
  MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE || '10485760'), // 10MB
  UPLOAD_DIR: process.env.UPLOAD_DIR || './uploads',
  
  // Company defaults
  DEFAULT_COMPANY_NAME: process.env.DEFAULT_COMPANY_NAME || 'Minha Vidraçaria',
  DEFAULT_TIMEZONE: process.env.DEFAULT_TIMEZONE || 'America/Sao_Paulo',
};
