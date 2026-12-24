import express from 'express';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'path';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { logger } from './utils/logger';
import prisma from './config/database';
import { authMiddleware, findActiveSession } from './middleware/auth';
import { startKeepAliveService } from './services/keepAliveService';
import { seedDemoDataIfEmpty } from './services/seedService';
import { ensureAdmin, getOrCreateSettings } from './services/bootstrap.service';

// Import Routes
import authRoutes from './routes/auth';
import userRoutes from './routes/users';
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

// Atrás do proxy do Render/Caddy: necessário para o rate limit enxergar o IP real
app.set('trust proxy', 1);

const allowedOrigins = [
  env.FRONTEND_URL,
  ...(env.NODE_ENV === 'production' ? [] : ['http://localhost:3000', 'http://127.0.0.1:3000']),
];

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    callback(null, !origin || allowedOrigins.includes(origin));
  },
  credentials: true,
};

// WebSocket Server
export const io = new SocketIOServer(server, {
  cors: corsOptions,
});
app.set('io', io);

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));
app.use(cors(corsOptions));
app.use(cookieParser());
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// Static files for uploads (media, drawings, PDFs)
app.use('/uploads', authMiddleware, express.static(path.resolve(env.UPLOAD_DIR)));

// Logging middleware
app.use((req, res, next) => {
  logger.debug(`${req.method} ${req.url}`);
  next();
});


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

  res.status(dbStatus === 'connected' ? 200 : 503).json({
    status: dbStatus === 'connected' ? 'ok' : 'degraded',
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
app.use(
  ['/api/auth/login', '/api/auth/password'],
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 10,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Muitas tentativas. Aguarde 15 minutos e tente de novo.' },
  })
);
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/quotes', quoteRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/whatsapp', whatsappRoutes);
app.use('/api/knowledge', knowledgeRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Socket.IO Real-time Events (somente com sessão válida)
io.use(async (socket, next) => {
  try {
    const session = await findActiveSession(String(socket.handshake.auth?.token || ''));
    if (!session || session.admin.mustChangePassword) return next(new Error('Não autorizado'));
    socket.join(`admin:${session.adminId}`);
    next();
  } catch {
    next(new Error('Não autorizado'));
  }
});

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


// Start server
const PORT = env.PORT;
server.listen(PORT, async () => {
  logger.info(`🚀 VidroBot Server running on http://localhost:${PORT}`);
  logger.info(`📁 Upload directory: ${path.resolve(env.UPLOAD_DIR)}`);
  startKeepAliveService();
  try {
    await ensureAdmin();
    // Sem este registro a IA não responde a ninguém
    await getOrCreateSettings();
  } catch (err) {
    logger.error('Falha na inicialização dos dados básicos:', err);
  }
  if (env.DEMO_MODE) {
    await seedDemoDataIfEmpty();
  }
});

export default app;
