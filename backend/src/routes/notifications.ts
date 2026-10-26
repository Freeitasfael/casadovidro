import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { notificationService } from '../services/notification.service';
import { logger } from '../utils/logger';

const router = Router();

// GET /api/notifications - List notifications
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { unreadOnly, limit = 50 } = req.query;

    const where: any = { channel: 'panel' };
    if (unreadOnly === 'true') {
      where.readAt = null;
    }

    const notifications = await prisma.notification.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Number(limit),
    });

    res.json({
      success: true,
      data: notifications,
    });
  } catch (error: any) {
    logger.error('Error fetching notifications:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch notifications' });
  }
});

// GET /api/notifications/unread-count - Get total unread count
router.get('/unread-count', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const count = await prisma.notification.count({
      where: {
        channel: 'panel',
        readAt: null,
      },
    });

    res.json({
      success: true,
      data: { count },
    });
  } catch (error: any) {
    logger.error('Error getting unread count:', error);
    res.status(500).json({ error: error.message || 'Failed to get unread count' });
  }
});

// PUT /api/notifications/:id/read - Mark specific notification as read
router.put('/:id/read', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;

    const notification = await prisma.notification.update({
      where: { id },
      data: { readAt: new Date() },
    });

    res.json({
      success: true,
      data: notification,
    });
  } catch (error: any) {
    logger.error('Error marking notification as read:', error);
    res.status(500).json({ error: error.message || 'Failed to mark notification as read' });
  }
});

// PUT /api/notifications/mark-all-read - Mark all notifications as read
router.put('/mark-all-read', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await prisma.notification.updateMany({
      where: { readAt: null },
      data: { readAt: new Date() },
    });

    res.json({
      success: true,
      message: 'Todas as notificações foram marcadas como lidas.',
    });
  } catch (error: any) {
    logger.error('Error marking all notifications as read:', error);
    res.status(500).json({ error: error.message || 'Failed to mark notifications as read' });
  }
});

// POST /api/notifications/test - Send a test notification
router.post('/test', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    await notificationService.createNotification(
      'new_quote',
      '🔔 Teste de Notificação',
      'Este é um disparo de teste do sistema VidroBot. Suas notificações estão funcionando perfeitamente!',
      { test: true }
    );

    res.json({
      success: true,
      message: 'Notificação de teste disparada com sucesso.',
    });
  } catch (error: any) {
    logger.error('Error sending test notification:', error);
    res.status(500).json({ error: error.message || 'Failed to send test notification' });
  }
});

export default router;
