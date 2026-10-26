import { Router, Response } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { ConversationState } from '@prisma/client';
import { outgoingMessageQueue } from '../queues/message.queue';

const router = Router();

// GET /api/conversations - List all conversations
router.get('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { state, search, page = '1', limit = '50' } = req.query;
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);

    const where: any = {};
    if (state && state !== 'all') {
      where.state = state;
    }
    if (search) {
      where.OR = [
        { client: { name: { contains: search as string, mode: 'insensitive' } } },
        { client: { phone: { contains: search as string } } },
      ];
    }

    const [conversations, total] = await Promise.all([
      prisma.conversation.findMany({
        where,
        include: {
          client: true,
          messages: {
            orderBy: { timestamp: 'desc' },
            take: 1,
          },
        },
        orderBy: { lastMessageAt: 'desc' },
        skip,
        take: parseInt(limit as string),
      }),
      prisma.conversation.count({ where }),
    ]);

    return res.json({
      conversations,
      total,
      page: parseInt(page as string),
      totalPages: Math.ceil(total / parseInt(limit as string)),
    });
  } catch (error) {
    console.error('Error listing conversations:', error);
    return res.status(500).json({ error: 'Erro ao listar conversas' });
  }
});

// GET /api/conversations/:id - Get conversation details
router.get('/:id', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
      include: {
        client: true,
        messages: {
          orderBy: { timestamp: 'asc' },
          include: { attachments: true },
        },
        quoteRequests: {
          include: { attachments: true, appointments: true },
        },
        stateTransitions: {
          orderBy: { timestamp: 'desc' },
          take: 20,
        },
      },
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversa não encontrada' });
    }

    // Mark as read
    await prisma.conversation.update({
      where: { id: req.params.id },
      data: { unreadCount: 0 },
    });

    await prisma.message.updateMany({
      where: {
        conversationId: req.params.id,
        direction: 'INCOMING',
        isRead: false,
      },
      data: { isRead: true },
    });

    return res.json(conversation);
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao buscar conversa' });
  }
});

// POST /api/conversations/:id/messages - Send manual message
router.post('/:id/messages', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { content } = req.body;
    if (!content) {
      return res.status(400).json({ error: 'Conteúdo da mensagem é obrigatório' });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
      include: { client: true },
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversa não encontrada' });
    }

    // Queue outgoing message
    await outgoingMessageQueue.add('send-message', {
      conversationId: conversation.id,
      content,
      clientPhone: conversation.client.phone,
    });

    return res.json({ message: 'Mensagem enviada para processamento' });
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao enviar mensagem' });
  }
});

// PUT /api/conversations/:id/take-over - Admin takes over conversation
router.put('/:id/take-over', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
    });
    if (!conversation) {
      return res.status(404).json({ error: 'Conversa não encontrada' });
    }

    // Record state transition
    await prisma.stateTransition.create({
      data: {
        conversationId: conversation.id,
        fromState: conversation.state,
        toState: ConversationState.TRANSFERIDO_HUMANO,
        trigger: 'admin_action',
        metadata: { adminId: req.adminId },
      },
    });

    await prisma.conversation.update({
      where: { id: req.params.id },
      data: {
        state: ConversationState.TRANSFERIDO_HUMANO,
        aiEnabled: false,
        assignedTo: req.admin?.name || 'Admin',
      },
    });

    return res.json({ message: 'Conversa assumida com sucesso' });
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao assumir conversa' });
  }
});

// PUT /api/conversations/:id/toggle-ai - Toggle AI for conversation
router.put('/:id/toggle-ai', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
    });
    if (!conversation) {
      return res.status(404).json({ error: 'Conversa não encontrada' });
    }

    const newAiEnabled = !conversation.aiEnabled;

    // If re-enabling AI, also change state back to EM_TRIAGEM
    const updateData: any = { aiEnabled: newAiEnabled };
    if (newAiEnabled && conversation.state === ConversationState.TRANSFERIDO_HUMANO) {
      updateData.state = ConversationState.EM_TRIAGEM;
      
      await prisma.stateTransition.create({
        data: {
          conversationId: conversation.id,
          fromState: conversation.state,
          toState: ConversationState.EM_TRIAGEM,
          trigger: 'admin_action',
          metadata: { adminId: req.adminId, action: 'reactivate_ai' },
        },
      });
    }

    await prisma.conversation.update({
      where: { id: req.params.id },
      data: updateData,
    });

    return res.json({ aiEnabled: newAiEnabled });
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao alternar IA' });
  }
});

// PUT /api/conversations/:id/state - Change conversation state
router.put('/:id/state', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { state } = req.body;
    if (!state || !Object.values(ConversationState).includes(state)) {
      return res.status(400).json({ error: 'Estado inválido' });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
    });
    if (!conversation) {
      return res.status(404).json({ error: 'Conversa não encontrada' });
    }

    await prisma.stateTransition.create({
      data: {
        conversationId: conversation.id,
        fromState: conversation.state,
        toState: state,
        trigger: 'admin_action',
        metadata: { adminId: req.adminId },
      },
    });

    await prisma.conversation.update({
      where: { id: req.params.id },
      data: { state },
    });

    return res.json({ state });
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao alterar estado' });
  }
});

// PUT /api/conversations/:id/client - Update client info and digital presence
router.put('/:id/client', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
      include: { client: true },
    });
    if (!conversation || !conversation.client) {
      return res.status(404).json({ error: 'Conversa ou cliente não encontrado' });
    }

    const { name, address, neighborhood, city, metadata } = req.body;
    const currentMeta = (conversation.client.metadata as any) || {};
    const updatedMeta = metadata ? { ...currentMeta, ...metadata } : currentMeta;

    const updatedClient = await prisma.client.update({
      where: { id: conversation.clientId },
      data: {
        ...(name !== undefined && { name }),
        ...(address !== undefined && { address }),
        ...(neighborhood !== undefined && { neighborhood }),
        ...(city !== undefined && { city }),
        metadata: updatedMeta,
      },
    });

    return res.json({ success: true, client: updatedClient });
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao atualizar dados do contato' });
  }
});

// POST /api/conversations/seed-demo - Create demo conversation with digital presence
router.post('/seed-demo', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const demoClient = await prisma.client.upsert({
      where: { phone: '553433130555' },
      update: {},
      create: {
        phone: '553433130555',
        name: 'Adolfo Pereira de Souza Advocacia e Consultoria Empresarial',
        address: 'Av. Leopoldino de Oliveira, 4100 - Sala 802',
        neighborhood: 'Centro',
        city: 'Uberaba',
        metadata: {
          category: 'Serviços Jurídicos',
          website: 'juridicocerto.com/p/adolfopereiradesouza',
          instagram: '@adolfopereiraadv',
          googleMaps: 'https://maps.google.com/?q=Adolfo+Pereira+Advocacia+Uberaba',
        },
      },
    });

    let conv = await prisma.conversation.findFirst({
      where: { clientId: demoClient.id },
      include: { client: true, messages: true },
    });

    if (!conv) {
      conv = await prisma.conversation.create({
        data: {
          clientId: demoClient.id,
          state: 'NOVO',
          aiEnabled: true,
          lastMessageAt: new Date(),
          unreadCount: 1,
        },
        include: { client: true, messages: true },
      });

      await prisma.message.createMany({
        data: [
          {
            conversationId: conv.id,
            direction: 'INCOMING',
            type: 'TEXT',
            content: 'Olá! Gostaria de um orçamento para fechamento de fachada em vidro laminado e porta pivotante para o nosso escritório.',
            timestamp: new Date(Date.now() - 3600000),
          },
          {
            conversationId: conv.id,
            direction: 'OUTGOING',
            type: 'TEXT',
            content: 'Olá, Dr. Adolfo! Tudo bem? Será um prazer atendê-lo. Temos excelentes soluções para escritórios de alto padrão. Você já tem as medidas aproximadas do vão?',
            timestamp: new Date(Date.now() - 1800000),
          },
        ],
      });
    }

    return res.json({ success: true, conversation: conv });
  } catch (error: any) {
    console.error('Error seeding demo conversation:', error);
    return res.status(500).json({ error: 'Erro ao gerar conversa demo' });
  }
});

export default router;
