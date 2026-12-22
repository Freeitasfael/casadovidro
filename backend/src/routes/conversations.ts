import { Router, Response, NextFunction } from 'express';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { ConversationState } from '@prisma/client';
import { env } from '../config/env';
import { sendOutgoing } from '../queues/message.queue';
import { populateSimulatedLeads } from '../services/seedService';
import { conversationMachine } from '../fsm/machine';

const router = Router();

// Rotas que gravam dados fictícios: só existem em modo demonstração
const demoOnly = (req: AuthRequest, res: Response, next: NextFunction) =>
  env.DEMO_MODE ? next() : res.status(403).json({ error: 'Disponível apenas em modo demonstração' });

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

    // Envio direto: o atendente precisa saber na hora se a mensagem não saiu
    const message = await sendOutgoing({
      conversationId: conversation.id,
      content,
      clientPhone: conversation.client.phone,
    });

    return res.json({ message });
  } catch (error) {
    return res.status(502).json({ error: 'Mensagem não enviada. Verifique a conexão do WhatsApp.' });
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

// PUT /api/conversations/:id/client - Update client info
router.put('/:id/client', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
      include: { client: true },
    });
    if (!conversation || !conversation.client) {
      return res.status(404).json({ error: 'Conversa ou cliente não encontrado' });
    }

    const { name, metadata } = req.body;
    const currentMeta = (conversation.client.metadata as any) || {};
    const updatedMeta = metadata ? { ...currentMeta, ...metadata } : currentMeta;

    const updatedClient = await prisma.client.update({
      where: { id: conversation.clientId },
      data: {
        ...(name !== undefined && { name }),
        metadata: updatedMeta,
      },
    });

    return res.json({ success: true, client: updatedClient });
  } catch (error) {
    return res.status(500).json({ error: 'Erro ao atualizar dados do contato' });
  }
});

// POST /api/conversations/seed-demo - Create demo conversation
router.post('/seed-demo', authMiddleware, demoOnly, async (req: AuthRequest, res: Response) => {
  try {
    const demoClient = await prisma.client.upsert({
      where: { phone: '5534991245582' },
      update: {},
      create: {
        phone: '5534991245582',
        name: 'Mariana Souza',
        metadata: {
          notes: 'Interesse em Box Blindex até o teto para suíte e espelho bisotado.',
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
            content: 'Olá! Gostaria de um orçamento para box de banheiro até o teto e um espelho grande para a suíte.',
            timestamp: new Date(Date.now() - 3600000),
          },
          {
            conversationId: conv.id,
            direction: 'OUTGOING',
            type: 'TEXT',
            content: 'Olá Mariana, tudo bem? Perfeito! Trabalhamos com vidro temperado 8mm de alta segurança. Você tem as medidas aproximadas do box?',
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

// POST /api/conversations/simulate-ai - Run full simulation on the 3 demo leads
router.post('/simulate-ai', authMiddleware, demoOnly, async (req: AuthRequest, res: Response) => {
  try {
    await populateSimulatedLeads();
    const conversations = await prisma.conversation.findMany({
      include: {
        client: true,
        messages: {
          orderBy: { timestamp: 'asc' },
        },
      },
      orderBy: { lastMessageAt: 'desc' },
      take: 10,
    });
    return res.json({ success: true, message: 'Simulação com IA executada com sucesso nos leads!', conversations });
  } catch (error: any) {
    console.error('Error executing AI simulation:', error);
    return res.status(500).json({ error: 'Erro ao executar simulação com IA: ' + error.message });
  }
});

// POST /api/conversations/:id/simulate-step - Simulate next interaction in a conversation
router.post('/:id/simulate-step', authMiddleware, demoOnly, async (req: AuthRequest, res: Response) => {
  try {
    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
      include: { client: true, messages: { orderBy: { timestamp: 'asc' } } },
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversa não encontrada' });
    }

    const { clientMessage } = req.body;
    let nextIncomingText = clientMessage;

    if (!nextIncomingText) {
      const msgCount = conversation.messages.length;
      if (msgCount === 0) {
        nextIncomingText = 'Olá! Gostaria de fazer um orçamento com a Casa do Vidro.';
      } else {
        const lastMsg = conversation.messages[conversation.messages.length - 1];
        if (lastMsg.direction === 'OUTGOING') {
          nextIncomingText = 'Perfeito, muito obrigado pelas informações! Qual seria o próximo passo para fecharmos?';
        } else {
          nextIncomingText = 'Você tem mais alguma dúvida sobre as medidas do vidro?';
        }
      }
    }

    // 1. Create incoming message
    const incomingMsg = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: 'INCOMING',
        type: 'TEXT',
        content: nextIncomingText,
        timestamp: new Date(),
        isRead: true,
      },
    });

    // 2. Process via conversationMachine
    const result = await conversationMachine.processIncomingMessage(
      conversation.id,
      nextIncomingText,
      'TEXT',
      false
    );

    let outgoingMsg: any = null;
    if (result.response) {
      outgoingMsg = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          direction: 'OUTGOING',
          type: 'TEXT',
          content: result.response,
          timestamp: new Date(Date.now() + 1000),
          isRead: true,
        },
      });
    }

    if (result.newState) {
      await prisma.conversation.update({
        where: { id: conversation.id },
        data: { state: result.newState, lastMessageAt: new Date() },
      });
    }

    const updated = await prisma.conversation.findUnique({
      where: { id: conversation.id },
      include: { client: true, messages: { orderBy: { timestamp: 'asc' } } },
    });

    return res.json({ success: true, conversation: updated, incomingMsg, outgoingMsg });
  } catch (error: any) {
    console.error('Error in simulate-step:', error);
    return res.status(500).json({ error: 'Erro ao simular passo da IA: ' + error.message });
  }
});

// POST /api/conversations/:id/chat-with-ai - Interactive chat with AI
router.post('/:id/chat-with-ai', authMiddleware, demoOnly, async (req: AuthRequest, res: Response) => {
  try {
    const { message, role = 'client' } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Mensagem não pode ser vazia' });
    }

    const conversation = await prisma.conversation.findUnique({
      where: { id: req.params.id },
      include: { client: true, messages: { orderBy: { timestamp: 'asc' } } },
    });

    if (!conversation) {
      return res.status(404).json({ error: 'Conversa não encontrada' });
    }

    // 1. If role is admin (human), save outgoing without calling AI
    if (role === 'admin') {
      const outgoingMsg = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          direction: 'OUTGOING',
          type: 'TEXT',
          content: message.trim(),
          timestamp: new Date(),
          isRead: true,
        },
      });

      return res.json({ success: true, message: outgoingMsg });
    }

    // 2. Client message: save incoming
    const incomingMsg = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: 'INCOMING',
        type: 'TEXT',
        content: message.trim(),
        timestamp: new Date(),
        isRead: true,
      },
    });

    // 3. Process with ConversationMachine
    let aiResponseText = '';
    let newState = conversation.state;

    try {
      const result = await conversationMachine.processIncomingMessage(
        conversation.id,
        message.trim(),
        'TEXT',
        false
      );

      if (result.response) {
        aiResponseText = result.response;
      }
      if (result.newState) {
        newState = result.newState;
      }
    } catch (procErr) {
      console.warn('FSM processIncomingMessage error, using direct AI fallback:', procErr);
    }

    // 4. Fallback if FSM didn't return text (guarantee response!)
    if (!aiResponseText) {
      const settings = await prisma.companySettings.findFirst();
      const companyName = settings?.companyName || 'Casa do Vidro';
      const lower = message.toLowerCase();

      if (lower.includes('box') || lower.includes('banheiro')) {
        aiResponseText = `Ótima escolha! Para o box de banheiro na ${companyName}, trabalhamos com vidro temperado 8mm certificado de alta segurança (incolor, fumê, verde ou jateado). Para calcularmos a prévia: qual a largura aproximada do seu vão e você prefere modelo frontal de correr ou de canto em L? 😊`;
        newState = 'EM_TRIAGEM' as any;
      } else if (lower.includes('espelho')) {
        aiResponseText = `Excelente! Nossos espelhos são de alta definição (prata cristal 4mm Cebrace/Guardian), com opção de bisotê elegante ou lapidação reta. Qual seria a medida aproximada e o cômodo onde será instalado? 🪞`;
        newState = 'EM_TRIAGEM' as any;
      } else if (lower.includes('janela') || lower.includes('porta') || lower.includes('esquadria')) {
        aiResponseText = `Perfeito! Para portas e janelas em vidro temperado ou esquadrias de alumínio Linha Suprema/Gold: você já possui as medidas aproximadas dos vãos ou gostaria de agendar uma visita técnica de medição no local? 📐`;
        newState = 'EM_TRIAGEM' as any;
      } else if (lower.includes('preço') || lower.includes('valor') || lower.includes('quanto custa') || lower.includes('orçamento')) {
        aiResponseText = `Com certeza! Elaboramos seu orçamento personalizado com os melhores valores da região. Para calcularmos o valor exato: qual o tipo de vidro desejado (temperado ou laminado) e você tem as medidas aproximadas da largura e altura?`;
        newState = 'EM_TRIAGEM' as any;
      } else if (lower.includes('prazo') || lower.includes('entrega') || lower.includes('instala')) {
        aiResponseText = `Nosso prazo padrão de fabricação e instalação para vidros temperados é de 5 a 7 dias úteis após a confirmação das medidas técnicas, com equipe própria e garantia total de 1 ano. ⏱️`;
      } else {
        aiResponseText = `Recebi sua mensagem! 👍 Na ${companyName} somos especialistas em vidros temperados, espelhos, box de banheiro, fachadas e esquadrias de alto padrão. Como posso te ajudar com seu projeto ou orçamento hoje?`;
      }
    }

    // 5. Save outgoing AI message
    const outgoingMsg = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        direction: 'OUTGOING',
        type: 'TEXT',
        content: aiResponseText,
        timestamp: new Date(Date.now() + 500),
        isRead: true,
      },
    });

    // 6. Update conversation state and lastMessageAt
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: {
        state: newState,
        lastMessageAt: new Date(),
        unreadCount: 0,
      },
    });

    const updatedConv = await prisma.conversation.findUnique({
      where: { id: conversation.id },
      include: { client: true, messages: { orderBy: { timestamp: 'asc' } } },
    });

    return res.json({
      success: true,
      incomingMessage: incomingMsg,
      aiResponse: outgoingMsg,
      conversation: updatedConv,
    });
  } catch (error: any) {
    console.error('Error in chat-with-ai:', error);
    return res.status(500).json({ error: 'Erro ao conversar com a IA: ' + error.message });
  }
});

export default router;
