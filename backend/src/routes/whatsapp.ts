import { Router, Request, Response } from 'express';
import axios from 'axios';
import { authMiddleware, AuthRequest } from '../middleware/auth';
import prisma from '../config/database';
import { createWhatsAppProvider } from '../services/whatsapp.service';
import { createOrConnectInstance, sendTextMessage } from '../services/whatsappService';
import { logger } from '../utils/logger';
import { env } from '../config/env';

const router = Router();

// Cache em memória para mídias (Capacidade LRU de 200 itens conforme Seção 9 da arquitetura)
const mediaCache = new Map<string, { buffer: Buffer; mimetype: string }>();
const MAX_MEDIA_CACHE_SIZE = 200;

// GET /api/whatsapp/media/:messageId - Endpoint de streaming com cache (Seção 6.A da documentação)
router.get('/media/:messageId', authMiddleware, async (req: Request, res: Response) => {
  try {
    const { messageId } = req.params;
    const settings = await prisma.companySettings.findFirst();
    const instanceName = settings?.whatsappInstance || 'vidracaria-bot';
    const evolutionUrl = settings?.evolutionApiUrl || process.env.EVOLUTION_API_URL || 'http://localhost:8080';
    const apikey = settings?.evolutionApiKey || process.env.EVOLUTION_API_KEY || '';

    // 1. Retorna do cache se já foi carregado
    if (mediaCache.has(messageId)) {
      const cached = mediaCache.get(messageId)!;
      // Atualiza ordenação para comportamento LRU
      mediaCache.delete(messageId);
      mediaCache.set(messageId, cached);
      res.setHeader('Content-Type', cached.mimetype);
      res.setHeader('Cache-Control', 'private, max-age=86400');
      return res.send(cached.buffer);
    }

    // 2. Busca o Base64 na Evolution API
    const response = await axios.post(
      `${evolutionUrl}/chat/getBase64FromMediaMessage/${instanceName}`,
      { message: { key: { id: messageId } } },
      { headers: { apikey }, timeout: 12000 }
    );

    const data = response.data;
    if (!data?.base64) {
      return res.status(404).send('Mídia não encontrada');
    }

    const mimetype = data.mimetype || 'image/jpeg';
    const buffer = Buffer.from(data.base64, 'base64');

    // Salva no cache com expulsão do item mais antigo (LRU) ao atingir 200 itens
    if (mediaCache.size >= MAX_MEDIA_CACHE_SIZE) {
      const oldestKey = mediaCache.keys().next().value;
      if (oldestKey) {
        mediaCache.delete(oldestKey);
      }
    }
    mediaCache.set(messageId, { buffer, mimetype });

    res.setHeader('Content-Type', mimetype);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    return res.send(buffer);
  } catch (error: any) {
    logger.error(`[MEDIA PROXY] Erro ao processar mídia ${req.params.messageId}:`, error.message);
    return res.status(500).send('Erro ao processar mídia');
  }
});

// GET /api/whatsapp/status - Get WhatsApp connection status
router.get('/status', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const settings = await prisma.companySettings.findFirst();
    const instanceName = settings?.whatsappInstance || 'vidracaria-bot';

    let connection = await prisma.whatsAppConnection.findUnique({
      where: { instanceName },
    });

    const hasEvolution = Boolean(settings?.evolutionApiUrl || process.env.EVOLUTION_API_URL);
    const provider = createWhatsAppProvider(settings?.evolutionApiUrl, settings?.evolutionApiKey);
    
    let liveStatus = connection?.status || 'disconnected';
    let connectedNumber = connection?.connectedNumber || null;

    if (hasEvolution) {
      try {
        liveStatus = await provider.getConnectionStatus(instanceName);
        if (liveStatus === 'connected') {
          connectedNumber = await provider.getConnectedNumber(instanceName);
        } else {
          connectedNumber = null;
        }
      } catch (err: any) {
        logger.warn(`WhatsApp live status check failed: ${err.message}`);
      }
    } else {
      liveStatus = connection?.status === 'connected' ? 'connected' : (connection?.status || 'disconnected');
      connectedNumber = (liveStatus === 'connected' && connection?.connectedNumber) ? connection.connectedNumber : null;
    }

    const finalNumber: string | null = (liveStatus === 'connected' && connectedNumber) ? connectedNumber : null;

    if (!connection) {
      connection = await prisma.whatsAppConnection.create({
        data: {
          instanceName,
          status: liveStatus,
          connectedNumber: finalNumber,
          lastActivity: new Date(),
        },
      });
    } else {
      connection = await prisma.whatsAppConnection.update({
        where: { instanceName },
        data: {
          status: liveStatus,
          connectedNumber: finalNumber,
          lastActivity: new Date(),
        },
      });
    }

    let qrCode: string | null = null;
    if (liveStatus !== 'connected') {
      try {
        const qrData = await provider.getQRCode(instanceName);
        qrCode = qrData?.qrcode || null;
      } catch (err) {
        // ignore qr fetch error if instance not ready
      }
    }

    res.json({
      success: true,
      data: {
        instanceName,
        status: liveStatus,
        connectedNumber: finalNumber,
        qrCode,
        lastActivity: connection.lastActivity,
        provider: hasEvolution ? 'evolution' : 'mock',
        evolutionApiUrl: settings?.evolutionApiUrl || null,
        hasEvolutionKey: Boolean(settings?.evolutionApiKey || process.env.EVOLUTION_API_KEY),
      },
    });
  } catch (error: any) {
    logger.error('Error fetching WhatsApp status:', error);
    res.status(500).json({ error: error.message || 'Failed to get WhatsApp status' });
  }
});

// GET /api/whatsapp/qrcode - Get current QR Code
router.get('/qrcode', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const settings = await prisma.companySettings.findFirst();
    const instanceName = settings?.whatsappInstance || 'vidracaria-bot';
    const provider = createWhatsAppProvider(settings?.evolutionApiUrl, settings?.evolutionApiKey);

    const qrData = await provider.getQRCode(instanceName);
    res.json({
      success: true,
      data: qrData,
    });
  } catch (error: any) {
    logger.error('Error fetching QR code:', error);
    res.status(500).json({ error: error.message || 'Failed to fetch QR code' });
  }
});

// POST /api/whatsapp/connect - Initialize or reconnect instance
router.post('/connect', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const settings = await prisma.companySettings.findFirst();
    const instanceName = settings?.whatsappInstance || 'vidracaria-bot';
    const provider = createWhatsAppProvider(settings?.evolutionApiUrl, settings?.evolutionApiKey);

    let qrCode: string | null = null;

    try {
      const createRes = await provider.createInstance(instanceName);
      qrCode = createRes?.qrcode?.base64 || createRes?.base64 || (typeof createRes?.qrcode === 'string' ? createRes.qrcode : null);
    } catch (err: any) {
      logger.info(`Create instance info: ${err.message}. Trying reconnect...`);
      await provider.reconnect(instanceName).catch(() => {});
    }

    // Sem o webhook a Evolution não avisa o sistema quando chega mensagem
    const webhookUrl = new URL(env.WEBHOOK_URL);
    webhookUrl.searchParams.set('token', env.WEBHOOK_SECRET);
    await provider.setWebhook(instanceName, webhookUrl.toString());

    if (!qrCode) {
      const qrData = await provider.getQRCode(instanceName);
      qrCode = qrData?.qrcode || null;
    }

    await prisma.whatsAppConnection.upsert({
      where: { instanceName },
      update: { status: 'connecting', lastActivity: new Date() },
      create: { instanceName, status: 'connecting', lastActivity: new Date() },
    });

    res.json({
      success: true,
      message: 'Conexão iniciada. Escaneie o QR Code no seu WhatsApp.',
      data: {
        qrcode: qrCode,
      },
    });
  } catch (error: any) {
    logger.error('Error connecting WhatsApp:', error);
    res.status(500).json({ error: error.message || 'Failed to connect WhatsApp' });
  }
});

// POST /api/whatsapp/disconnect - Disconnect WhatsApp instance
router.post('/disconnect', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const settings = await prisma.companySettings.findFirst();
    const instanceName = settings?.whatsappInstance || 'vidracaria-bot';
    const provider = createWhatsAppProvider(settings?.evolutionApiUrl, settings?.evolutionApiKey);

    try {
      await provider.disconnect(instanceName);
    } catch (providerErr: any) {
      logger.warn(`Provider disconnect failed: ${providerErr.message}`);
    }

    const connection = await prisma.whatsAppConnection.upsert({
      where: { instanceName },
      update: { status: 'disconnected', connectedNumber: null, lastActivity: new Date() },
      create: { instanceName, status: 'disconnected', connectedNumber: null, lastActivity: new Date() },
    });

    res.json({
      success: true,
      message: 'WhatsApp desconectado com sucesso.',
      data: {
        instanceName,
        status: 'disconnected',
        connectedNumber: null,
      },
    });
  } catch (error: any) {
    logger.error('Error disconnecting WhatsApp:', error);
    res.status(500).json({ error: error.message || 'Failed to disconnect WhatsApp' });
  }
});

// POST /api/whatsapp/simulate-connect - Simulate connection with a specific number (Demo / Test mode)
router.post('/simulate-connect', authMiddleware, async (req: AuthRequest, res: Response) => {
  if (!env.DEMO_MODE) {
    return res.status(403).json({ error: 'Disponível apenas em modo demonstração' });
  }
  try {
    const { number } = req.body;
    const settings = await prisma.companySettings.findFirst();
    const instanceName = settings?.whatsappInstance || 'vidracaria-bot';

    const cleanNumber = number ? number.replace(/\D/g, '') : '5534984265379';
    const formatted = cleanNumber.length <= 11 && !cleanNumber.startsWith('55') ? `55${cleanNumber}` : cleanNumber;

    const connection = await prisma.whatsAppConnection.upsert({
      where: { instanceName },
      update: { status: 'connected', connectedNumber: formatted, lastActivity: new Date() },
      create: { instanceName, status: 'connected', connectedNumber: formatted, lastActivity: new Date() },
    });

    res.json({
      success: true,
      message: `WhatsApp conectado com sucesso (Modo Teste: ${formatted})`,
      data: {
        instanceName,
        status: 'connected',
        connectedNumber: formatted,
      },
    });
  } catch (error: any) {
    logger.error('Error in simulate-connect:', error);
    res.status(500).json({ error: error.message || 'Erro ao simular conexão' });
  }
});

// POST /api/whatsapp/restart - Restart instance
router.post('/restart', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const settings = await prisma.companySettings.findFirst();
    const instanceName = settings?.whatsappInstance || 'vidracaria-bot';
    const provider = createWhatsAppProvider(settings?.evolutionApiUrl, settings?.evolutionApiKey);

    await provider.reconnect(instanceName);

    res.json({
      success: true,
      message: 'Instância reiniciada.',
    });
  } catch (error: any) {
    logger.error('Error restarting WhatsApp instance:', error);
    res.status(500).json({ error: error.message || 'Failed to restart WhatsApp instance' });
  }
});

// POST /api/whatsapp/test-message - Send test message
router.post('/test-message', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { to, message } = req.body;
    if (!to || !message) {
      return res.status(400).json({ error: 'Número de destino e mensagem são obrigatórios' });
    }

    const settings = await prisma.companySettings.findFirst();
    const instanceName = settings?.whatsappInstance || 'vidracaria-bot';
    const provider = createWhatsAppProvider(settings?.evolutionApiUrl, settings?.evolutionApiKey);

    const result = await provider.sendTextMessage(instanceName, to, message);

    res.json({
      success: true,
      message: 'Mensagem de teste enviada com sucesso.',
      data: result,
    });
  } catch (error: any) {
    logger.error('Error sending test message:', error);
    res.status(500).json({ error: error.message || 'Failed to send test message' });
  }
});

// POST /api/whatsapp/instance/create-or-connect - Ciclo de vida documentado (Seção 3.A)
router.post('/instance/create-or-connect', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const settings = await prisma.companySettings.findFirst();
    const instanceName = req.body?.instanceName || settings?.whatsappInstance || 'vidracaria-bot';
    const result = await createOrConnectInstance(instanceName);
    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    logger.error('Error in createOrConnectInstance:', error);
    res.status(500).json({ error: error.message || 'Falha ao criar ou conectar instância' });
  }
});

// POST /api/whatsapp/instance/send-text - Envio de texto documentado (Seção 7)
router.post('/instance/send-text', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const { phone, text, instanceName: customInstance } = req.body;
    if (!phone || !text) {
      return res.status(400).json({ error: 'phone e text são obrigatórios' });
    }
    const settings = await prisma.companySettings.findFirst();
    const instanceName = customInstance || settings?.whatsappInstance || 'vidracaria-bot';
    const result = await sendTextMessage(instanceName, phone, text);
    res.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    logger.error('Error in sendTextMessage:', error);
    res.status(500).json({ error: error.message || 'Falha ao enviar mensagem de texto' });
  }
});

// GET /api/whatsapp/conversations - Consulta direta às conversas canônicas (Seção 5)
router.get('/conversations', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const conversations = await prisma.whatsAppConversation.findMany({
      orderBy: { lastMessageAt: 'desc' },
      include: {
        messages: {
          take: 1,
          orderBy: { timestamp: 'desc' },
        },
      },
    });
    res.json({ success: true, data: conversations });
  } catch (error: any) {
    logger.error('Error fetching whatsapp_conversations:', error);
    res.status(500).json({ error: error.message || 'Erro ao buscar conversas do WhatsApp' });
  }
});

// GET /api/whatsapp/conversations/:id/messages - Consulta direta às mensagens canônicas (Seção 5)
router.get('/conversations/:id/messages', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const messages = await prisma.whatsAppMessage.findMany({
      where: { conversationId: req.params.id },
      orderBy: { timestamp: 'asc' },
    });
    res.json({ success: true, data: messages });
  } catch (error: any) {
    logger.error('Error fetching whatsapp_messages:', error);
    res.status(500).json({ error: error.message || 'Erro ao buscar mensagens do WhatsApp' });
  }
});

export default router;
