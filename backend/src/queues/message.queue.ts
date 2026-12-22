import { Queue, Worker } from 'bullmq';
import { env } from '../config/env';
import { createRedisConnection } from '../config/redis';
import { logger } from '../utils/logger';
import prisma from '../config/database';
import { conversationMachine } from '../fsm/machine';
import { createWhatsAppProvider } from '../services/whatsapp.service';
import { notificationService } from '../services/notification.service';

interface IncomingJob {
  conversationId: string;
  messageId: string;
  messageContent: string;
  messageType: string;
  hasMedia: boolean;
  clientPhone: string;
}

interface OutgoingJob {
  conversationId: string;
  content: string;
  clientPhone: string;
  mediaUrl?: string;
  mediaType?: string;
}

// ============================================
// INCOMING MESSAGES
// ============================================

async function processIncoming(data: IncomingJob) {
    const { conversationId, messageId, messageContent, messageType, hasMedia, clientPhone } = data;
    
    logger.info(`Processing incoming message: ${messageId} for conversation: ${conversationId}`);

    try {
      // Check for duplicate processing
      const existingMessage = await prisma.message.findUnique({
        where: { id: messageId },
      });
      if (!existingMessage) {
        logger.warn(`Message ${messageId} not found, skipping`);
        return;
      }

      // Process through state machine
      const result = await conversationMachine.processIncomingMessage(
        conversationId,
        messageContent || '',
        messageType,
        hasMedia
      );

      if (!result.response && !result.newState) {
        logger.debug(`No action needed for message ${messageId}`);
        return;
      }

      // Update conversation state if needed
      if (result.newState) {
        await conversationMachine.transitionState(
          conversationId,
          result.newState,
          'ai_decision',
          { messageId }
        );
      }

      // Update collected data
      if (result.collectedData) {
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { collectedData: result.collectedData },
        });
      }

      // Update AI enabled status
      if (result.aiEnabled === false) {
        await prisma.conversation.update({
          where: { id: conversationId },
          data: { aiEnabled: false },
        });
      }

      // Send response via WhatsApp
      if (result.response) {
        await enqueueOutgoing({
          conversationId,
          content: result.response,
          clientPhone,
        });
      }

      // Send notifications
      if (result.shouldNotify && result.notificationType) {
        const conversation = await prisma.conversation.findUnique({
          where: { id: conversationId },
          include: { client: true },
        });
        
        if (conversation) {
          const client = conversation.client;
          switch (result.notificationType) {
            case 'new_quote':
              await notificationService.notifyNewQuote(
                client.name || '',
                client.phone,
                result.collectedData?.servico || '',
                result.collectedData?.tem_projeto || false,
                result.collectedData?.tem_quadro || false,
              );
              break;
            case 'old_quote':
              await notificationService.notifyOldQuote(
                client.name || '',
                client.phone,
              );
              break;
            case 'file_received':
              await notificationService.notifyFileReceived(
                client.name || '',
                client.phone,
              );
              break;
            case 'ai_help':
              await notificationService.notifyAINeedsHelp(
                client.name || '',
                client.phone,
                'Cliente solicitou atendimento humano',
              );
              break;
          }
        }
      }

      logger.info(`Message ${messageId} processed successfully`);
    } catch (error) {
      logger.error(`Error processing message ${messageId}:`, error);
      throw error;
    }
}

// ============================================
// OUTGOING MESSAGES
// ============================================

// Envia pelo WhatsApp e registra a mensagem. Lança erro se o envio falhar.
export async function sendOutgoing(data: OutgoingJob) {
    const { conversationId, content, clientPhone, mediaUrl, mediaType } = data;
    
    logger.info(`Sending message to ${clientPhone}`);

    try {
      const settings = await prisma.companySettings.findFirst();
      const instanceName = settings?.whatsappInstance || 'vidracaria-bot';
      const provider = createWhatsAppProvider(settings?.evolutionApiUrl, settings?.evolutionApiKey);

      let result;
      if (mediaUrl) {
        result = await provider.sendMediaMessage(instanceName, clientPhone, mediaUrl, content, mediaType);
      } else {
        result = await provider.sendTextMessage(instanceName, clientPhone, content);
      }

      // Save outgoing message
      const externalId = result?.key?.id || `out-${Date.now()}`;
      
      const message = await prisma.message.create({
        data: {
          conversationId,
          direction: 'OUTGOING',
          type: mediaUrl ? 'DOCUMENT' : 'TEXT',
          content,
          mediaUrl: mediaUrl || null,
          externalId,
          isRead: true,
        },
      });

      // Update conversation last message time
      await prisma.conversation.update({
        where: { id: conversationId },
        data: { lastMessageAt: new Date() },
      });

      logger.info(`Message sent to ${clientPhone}`);
      return message;
    } catch (error) {
      logger.error(`Failed to send message to ${clientPhone}:`, error);
      throw error;
    }
}

// ============================================
// DISPATCH: BullMQ quando há Redis, em memória quando não há
// ============================================

const CLEANUP = { removeOnComplete: 500, removeOnFail: 500 };

const connection = env.REDIS_URL ? createRedisConnection() : null;
const incomingQueue = connection && new Queue('incoming-messages', { connection, defaultJobOptions: CLEANUP });
const outgoingQueue = connection && new Queue('outgoing-messages', { connection, defaultJobOptions: CLEANUP });

if (connection) {
  const workers = [
    new Worker('incoming-messages', (job) => processIncoming(job.data), { connection, concurrency: 3 }),
    new Worker('outgoing-messages', (job) => sendOutgoing(job.data), { connection, concurrency: 5 }),
  ];
  workers.forEach((worker) => {
    worker.on('failed', (job, err) => logger.error(`Job ${job?.id} in ${worker.name} failed:`, err));
    worker.on('error', (err) => logger.error(`Worker ${worker.name} error:`, err));
  });
} else {
  logger.warn('REDIS_URL não definido: mensagens processadas em memória (as pendentes se perdem num reinício).');
}

// Em memória, mensagens da mesma conversa são processadas em ordem
const chains = new Map<string, Promise<void>>();

export async function enqueueIncoming(data: IncomingJob) {
  if (incomingQueue) {
    await incomingQueue.add('process-message', data);
    return;
  }
  const next = (chains.get(data.conversationId) || Promise.resolve())
    .then(() => processIncoming(data))
    .catch((err) => logger.error(`Falha ao processar mensagem ${data.messageId}:`, err))
    .then(() => {
      if (chains.get(data.conversationId) === next) chains.delete(data.conversationId);
    });
  chains.set(data.conversationId, next);
}

export async function enqueueOutgoing(data: OutgoingJob) {
  if (outgoingQueue) {
    await outgoingQueue.add('send-message', data);
    return;
  }
  // O erro já foi registrado; não pode impedir as notificações ao proprietário
  await sendOutgoing(data).catch(() => undefined);
}
