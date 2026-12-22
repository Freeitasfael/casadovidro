import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import { env } from '../config/env';
import prisma from '../config/database';
import { enqueueIncoming } from '../queues/message.queue';
import { normalizeBrazilianPhone } from '../utils/phone';
import { logger } from '../utils/logger';
import { MessageDir, MessageType } from '@prisma/client';

const router = Router();

// Sem esta checagem, qualquer pessoa poderia injetar mensagens falsas e fazer a IA responder a números arbitrários
function isAuthorizedWebhook(req: Request): boolean {
  const received = Buffer.from(String(req.query.token || req.headers['x-webhook-secret'] || ''));
  const expected = Buffer.from(env.WEBHOOK_SECRET);
  return received.length === expected.length && crypto.timingSafeEqual(received, expected);
}

// POST /api/webhooks/whatsapp - Webhook receiver for Evolution API / WhatsApp
router.post('/whatsapp', async (req: Request, res: Response) => {
  if (!isAuthorizedWebhook(req)) {
    return res.status(401).json({ error: 'Webhook não autorizado' });
  }

  // Respond fast to avoid webhook timeout
  res.status(200).json({ status: 'received' });

  try {
    const payload = req.body;
    const event = payload.event || payload.type;
    const instance = payload.instance || 'vidracaria-bot';

    logger.debug(`Received WhatsApp webhook event: ${event}`);

    // 1. Connection updates
    if (event === 'CONNECTION_UPDATE' || event === 'connection.update') {
      const state = payload.data?.state || payload.state;
      const status = state === 'open' ? 'connected' : state === 'connecting' ? 'connecting' : 'disconnected';
      
      await prisma.whatsAppConnection.upsert({
        where: { instanceName: instance },
        update: {
          status,
          connectedNumber: payload.data?.ownerNumber || null,
          lastActivity: new Date(),
        },
        create: {
          instanceName: instance,
          status,
          connectedNumber: payload.data?.ownerNumber || null,
          lastActivity: new Date(),
        },
      });
      return;
    }

    // 2. QR Code updates
    if (event === 'QRCODE_UPDATED' || event === 'qrcode.updated') {
      const qrcode = payload.data?.qrcode?.base64 || payload.qrcode;
      if (qrcode) {
        await prisma.whatsAppConnection.upsert({
          where: { instanceName: instance },
          update: {
            status: 'connecting',
            sessionData: { qrcode },
            lastActivity: new Date(),
          },
          create: {
            instanceName: instance,
            status: 'connecting',
            sessionData: { qrcode },
            lastActivity: new Date(),
          },
        });
      }
      return;
    }

    // 3. Messages Upsert
    if (event === 'MESSAGES_UPSERT' || event === 'messages.upsert') {
      const msgData = payload.data || payload;
      const key = msgData.key || {};
      const messageObj = msgData.message || {};
      const messageId = key.id;
      const fromMe = Boolean(key.fromMe);
      // Contatos com identificador oculto (@lid) trazem o telefone real em outro campo
      const remoteJid = String(key.remoteJid || '').endsWith('@lid')
        ? key.remoteJidAlt || key.senderPn || ''
        : key.remoteJid || '';

      if (!remoteJid || remoteJid.includes('status@broadcast')) {
        return;
      }

      // Check Company Settings for Group Permissions
      const settings = await prisma.companySettings.findFirst();
      const isGroup = remoteJid.includes('@g.us');
      if (isGroup && !settings?.allowGroups) {
        logger.info(`[WEBHOOK] Mensagem de grupo ignorada para proteção (allowGroups=false): ${remoteJid}`);
        return;
      }

      // Extrai número limpo e aplica normalização canônica brasileira (Seção 4)
      const rawNumber = remoteJid.replace('@s.whatsapp.net', '').replace('@g.us', '');
      const { normalized: phone } = normalizeBrazilianPhone(rawNumber);
      const pushName = msgData.pushName || phone;

      // 1. Identifica o Tipo de Mensagem e Conteúdo conforme a documentação original (Seção 5)
      let messageType = 'text';
      let content = '';
      let mediaUrl: string | null = null;
      let mediaType: string | null = null;
      let fileName: string | null = null;
      let prismaMsgType: MessageType = MessageType.TEXT;

      if (messageObj.conversation) {
        content = messageObj.conversation;
      } else if (messageObj.extendedTextMessage?.text) {
        content = messageObj.extendedTextMessage.text;
      } else if (messageObj.imageMessage) {
        messageType = 'image';
        prismaMsgType = MessageType.IMAGE;
        content = messageObj.imageMessage.caption || '[Imagem]';
        mediaUrl = messageObj.imageMessage.url || null;
        mediaType = messageObj.imageMessage.mimetype || 'image/jpeg';
      } else if (messageObj.audioMessage) {
        messageType = 'audio';
        prismaMsgType = MessageType.AUDIO;
        content = '[Áudio]';
        mediaUrl = messageObj.audioMessage.url || null;
        mediaType = messageObj.audioMessage.mimetype || 'audio/ogg';
      } else if (messageObj.videoMessage) {
        messageType = 'video';
        prismaMsgType = MessageType.VIDEO;
        content = messageObj.videoMessage.caption || '[Vídeo]';
        mediaUrl = messageObj.videoMessage.url || null;
        mediaType = messageObj.videoMessage.mimetype || 'video/mp4';
      } else if (messageObj.documentMessage) {
        messageType = 'document';
        prismaMsgType = MessageType.DOCUMENT;
        content = messageObj.documentMessage.title || messageObj.documentMessage.caption || '[Documento]';
        mediaUrl = messageObj.documentMessage.url || null;
        mediaType = messageObj.documentMessage.mimetype || 'application/pdf';
        fileName = messageObj.documentMessage.fileName || 'arquivo.pdf';
      } else if (messageObj.locationMessage) {
        content = `Localização: Lat ${messageObj.locationMessage.degreesLatitude}, Long ${messageObj.locationMessage.degreesLongitude}`;
        prismaMsgType = MessageType.LOCATION;
      } else if (messageObj.contactMessage) {
        content = `Contato: ${messageObj.contactMessage.displayName || ''}`;
        prismaMsgType = MessageType.CONTACT;
      }

      // 2. Busca ou Cria a Conversa Canônica na tabela whatsapp_conversations (Seção 5)
      let waConvo = await prisma.whatsAppConversation.findUnique({
        where: { contactPhone: phone },
      });

      if (!waConvo) {
        waConvo = await prisma.whatsAppConversation.create({
          data: {
            contactPhone: phone,
            contactName: pushName,
            lastMessage: content,
            unreadCount: fromMe ? 0 : 1,
            status: 'open',
          },
        });
      } else {
        waConvo = await prisma.whatsAppConversation.update({
          where: { id: waConvo.id },
          data: {
            lastMessage: content,
            lastMessageAt: new Date(),
            unreadCount: fromMe ? 0 : { increment: 1 },
          },
        });
      }

      // 3. Salva a Mensagem Canônica em whatsapp_messages (com proteção contra duplicidade por evolution_message_id)
      if (messageId) {
        await prisma.whatsAppMessage.upsert({
          where: { evolutionMessageId: messageId },
          update: {
            content,
            status: fromMe ? 'sent' : 'received',
            timestamp: new Date(),
          },
          create: {
            conversationId: waConvo.id,
            evolutionMessageId: messageId,
            sender: fromMe ? 'me' : 'contact',
            content,
            messageType,
            mediaUrl,
            status: fromMe ? 'sent' : 'received',
            timestamp: new Date(),
          },
        });
      }

      // Se for mensagem própria enviada pela empresa, não processa pela esteira do bot
      if (fromMe) {
        return;
      }

      const externalId = key.id || `msg-${Date.now()}`;

      // Check Whitelist (Test Mode Only)
      if (settings?.testModeOnly) {
        const allowedRaw = settings.allowedTestNumbers || '553499161289,5534984265379,553484265379';
        const allowedList = allowedRaw
          .split(',')
          .map(n => n.replace(/\D/g, '').trim())
          .filter(Boolean);

        const isAllowed = allowedList.some(allowed => {
          return (
            phone === allowed ||
            phone.endsWith(allowed) ||
            allowed.endsWith(phone) ||
            (phone.length >= 8 && allowed.endsWith(phone.slice(-8)))
          );
        });

        if (!isAllowed) {
          logger.info(`[MODO DE TESTE] Mensagem de ${phone} (${pushName}) ignorada no bot. Restrito a: ${allowedList.join(', ')}`);
          return;
        }
      }

      // Check if message was already processed in internal Message table
      const existing = await prisma.message.findUnique({
        where: { externalId },
      });
      if (existing) {
        return;
      }

      // 4. Upsert Client
      const client = await prisma.client.upsert({
        where: { phone },
        update: {
          name: pushName || undefined,
        },
        create: {
          phone,
          name: pushName || 'Cliente WhatsApp',
        },
      });

      // 5. Find or create Active Conversation
      let conversation = await prisma.conversation.findFirst({
        where: {
          clientId: client.id,
          state: { notIn: ['FINALIZADO'] },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (!conversation) {
        conversation = await prisma.conversation.create({
          data: {
            clientId: client.id,
            state: 'NOVO',
            aiEnabled: true,
            unreadCount: 1,
            lastMessageAt: new Date(),
          },
        });
      } else {
        await prisma.conversation.update({
          where: { id: conversation.id },
          data: {
            unreadCount: { increment: 1 },
            lastMessageAt: new Date(),
          },
        });
      }

      // 6. Save Message in internal CRM
      const savedMessage = await prisma.message.create({
        data: {
          conversationId: conversation.id,
          direction: MessageDir.INCOMING,
          type: prismaMsgType,
          content: content,
          mediaUrl,
          mediaType,
          fileName,
          externalId,
          timestamp: new Date(),
        },
      });

      // If document/image, register attachment
      if (mediaUrl && (prismaMsgType === MessageType.DOCUMENT || prismaMsgType === MessageType.IMAGE)) {
        await prisma.attachment.create({
          data: {
            messageId: savedMessage.id,
            filename: fileName || (prismaMsgType === MessageType.IMAGE ? 'imagem.jpg' : 'documento.pdf'),
            mimeType: mediaType || 'application/octet-stream',
            size: 0,
            storagePath: mediaUrl,
          },
        });
      }

      // 7. Enqueue incoming message for FSM / AI processing if AI is active
      await enqueueIncoming({
        conversationId: conversation.id,
        messageId: savedMessage.id,
        messageContent: content,
        messageType: prismaMsgType,
        hasMedia: !!mediaUrl,
        clientPhone: phone,
      });

      logger.info(`Message queued for conversation ${conversation.id} from ${phone}: "${content.substring(0, 30)}..."`);
    }
  } catch (error: any) {
    logger.error('Error handling WhatsApp webhook:', error);
  }
});

export default router;
