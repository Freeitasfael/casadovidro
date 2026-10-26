import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';

const router = Router();

// GET /api/quotes - List all quote requests
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { status, isNew, search, page = '1', limit = '50' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (status && status !== 'all') where.status = status;
    if (isNew !== undefined) where.isNewQuote = isNew === 'true';
    if (search) {
      where.OR = [
        { client: { name: { contains: search as string, mode: 'insensitive' } } },
        { client: { phone: { contains: search as string } } },
        { serviceType: { contains: search as string, mode: 'insensitive' } },
      ];
    }

    const [quotes, total] = await Promise.all([
      prisma.quoteRequest.findMany({
        where,
        include: {
          client: true,
          conversation: {
            select: { id: true, state: true, lastMessageAt: true },
          },
          attachments: true,
          appointments: true,
        },
        orderBy: { updatedAt: 'desc' },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.quoteRequest.count({ where }),
    ]);

    return res.json({
      quotes,
      total,
      page: parseInt(page as string),
      totalPages: Math.ceil(total / parseInt(limit as string)),
    });
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao listar orçamentos' });
  }
});

// GET /api/quotes/:id
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const quote = await prisma.quoteRequest.findUnique({
      where: { id: req.params.id },
      include: {
        client: true,
        conversation: {
          include: {
            messages: { orderBy: { timestamp: 'asc' } },
          },
        },
        attachments: true,
        appointments: true,
      },
    });

    if (!quote) {
      return res.status(404).json({ error: 'Orçamento não encontrado' });
    }

    return res.json(quote);
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao buscar orçamento' });
  }
});

// PUT /api/quotes/:id - Update quote
router.put('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { status, notes, assignedTo } = req.body;

    const quote = await prisma.quoteRequest.update({
      where: { id: req.params.id },
      data: {
        ...(status && { status }),
        ...(notes !== undefined && { notes }),
        ...(assignedTo !== undefined && { assignedTo }),
      },
      include: { client: true },
    });

    return res.json(quote);
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao atualizar orçamento' });
  }
});

export default router;
