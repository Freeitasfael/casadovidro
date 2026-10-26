import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { logger } from '../utils/logger';

const router = Router();

// GET /api/dashboard/stats - Summary KPI statistics
router.get('/stats', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // Parallel counts for maximum speed
    const [
      activeConversations,
      pendingQuotes,
      quotesThisMonth,
      visitsToday,
      visitsUpcoming,
      unreadNotifications,
      whatsappStatus,
    ] = await Promise.all([
      prisma.conversation.count({
        where: { state: { notIn: ['FINALIZADO'] } },
      }),
      prisma.quoteRequest.count({
        where: { status: { in: ['EM_TRIAGEM', 'AGUARDANDO_INFORMACOES', 'AGUARDANDO_ORCAMENTO'] } },
      }),
      prisma.quoteRequest.count({
        where: { createdAt: { gte: firstDayOfMonth } },
      }),
      prisma.appointment.count({
        where: {
          scheduledAt: {
            gte: today,
            lt: new Date(today.getTime() + 24 * 60 * 60 * 1000),
          },
          status: { not: 'cancelled' },
        },
      }),
      prisma.appointment.count({
        where: {
          scheduledAt: { gte: today },
          status: { not: 'cancelled' },
        },
      }),
      prisma.notification.count({
        where: { channel: 'panel', readAt: null },
      }),
      prisma.whatsAppConnection.findFirst(),
    ]);

    // Recent 5 quotes
    const recentQuotes = await prisma.quoteRequest.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        client: { select: { name: true, phone: true } },
      },
    });

    // Recent 5 appointments
    const upcomingVisitsList = await prisma.appointment.findMany({
      where: {
        scheduledAt: { gte: today },
        status: { not: 'cancelled' },
      },
      take: 5,
      orderBy: { scheduledAt: 'asc' },
      include: {
        client: { select: { name: true, phone: true } },
      },
    });

    // Recent 5 state transitions (activity timeline)
    const recentActivity = await prisma.stateTransition.findMany({
      take: 5,
      orderBy: { timestamp: 'desc' },
      include: {
        conversation: {
          include: {
            client: { select: { name: true, phone: true } },
          },
        },
      },
    });

    res.json({
      success: true,
      data: {
        metrics: {
          activeConversations,
          pendingQuotes,
          quotesThisMonth,
          visitsToday,
          visitsUpcoming,
          unreadNotifications,
          whatsappConnected: whatsappStatus?.status === 'connected',
        },
        recentQuotes,
        upcomingVisits: upcomingVisitsList,
        recentActivity,
      },
    });
  } catch (error: any) {
    logger.error('Error fetching dashboard stats:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch dashboard stats' });
  }
});

export default router;
