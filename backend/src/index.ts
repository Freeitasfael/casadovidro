import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import { env } from './config/env';
import { logger } from './utils/logger';

// Import Routes
import authRoutes from './routes/auth';
import conversationRoutes from './routes/conversations';
import quoteRoutes from './routes/quotes';
import calendarRoutes from './routes/calendar';
import whatsappRoutes from './routes/whatsapp';
import knowledgeRoutes from './routes/knowledge';
import settingsRoutes from './routes/settings';
import notificationRoutes from './routes/notifications';
import webhookRoutes from './routes/webhooks';
import dashboardRoutes from './routes/dashboard';

const app = express();
const server = http.createServer(app);

const allowedOrigins = [
  env.FRONTEND_URL,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'https://casadovidro-frontend.onrender.com',
];

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.onrender.com')) {
      callback(null, true);
    } else {
      callback(null, true);
    }
  },
  credentials: true,
};

// WebSocket Server
export const io = new SocketIOServer(server, {
  cors: corsOptions,
});

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Static files for uploads (media, drawings, PDFs)
app.use('/uploads', express.static(path.resolve(env.UPLOAD_DIR)));

// Logging middleware
app.use((req, res, next) => {
  logger.debug(`${req.method} ${req.url}`);
  next();
});

import prisma from './config/database';
import { startKeepAliveService } from './services/keepAliveService';

// Health check & Database Keep-Alive (Prevents Supabase inactivity pause & Render hibernation)
app.get(['/health', '/api/health', '/api/keep-alive'], async (req, res) => {
  let dbStatus = 'connected';
  let dbLatencyMs = 0;
  try {
    const start = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    dbLatencyMs = Date.now() - start;
  } catch (err: any) {
    dbStatus = 'error';
    logger.error('Keep-alive DB ping failed:', err.message);
  }

  res.json({
    status: 'ok',
    uptime: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    database: {
      status: dbStatus,
      latencyMs: dbLatencyMs,
    },
    service: 'Casa do Vidro API',
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/quotes', quoteRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/whatsapp', whatsappRoutes);
app.use('/api/knowledge', knowledgeRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Socket.IO Real-time Events
io.on('connection', (socket) => {
  logger.info(`WebSocket client connected: ${socket.id}`);

  socket.on('join_conversation', (conversationId: string) => {
    socket.join(`conversation:${conversationId}`);
    logger.debug(`Socket ${socket.id} joined conversation room: ${conversationId}`);
  });

  socket.on('leave_conversation', (conversationId: string) => {
    socket.leave(`conversation:${conversationId}`);
    logger.debug(`Socket ${socket.id} left conversation room: ${conversationId}`);
  });

  socket.on('disconnect', () => {
    logger.info(`WebSocket client disconnected: ${socket.id}`);
  });
});

// Helper for broadcasting events
export const emitEvent = (eventName: string, data: any, room?: string) => {
  if (room) {
    io.to(room).emit(eventName, data);
  } else {
    io.emit(eventName, data);
  }
};

// 404 handler
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint não encontrado' });
});

// Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  logger.error('Unhandled Server Error:', err);
  res.status(500).json({
    error: 'Ocorreu um erro interno no servidor',
    message: env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

import { seedDemoDataIfEmpty } from './services/seedService';

// Start server
const PORT = env.PORT;
server.listen(PORT, async () => {
  logger.info(`🚀 VidroBot Server running on http://localhost:${PORT}`);
  logger.info(`📁 Upload directory: ${path.resolve(env.UPLOAD_DIR)}`);
  if (env.KEEP_ALIVE_ENABLED) startKeepAliveService();
  await seedDemoDataIfEmpty();
});

export default app;
