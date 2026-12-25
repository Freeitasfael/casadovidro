import { Queue, Worker, QueueEvents } from 'bullmq';
import { createRedisConnection } from '../config/redis';
import { logger } from '../utils/logger';
import prisma from '../config/database';
import { conversationMachine } from '../fsm/machine';
import { createWhatsAppProvider } from '../services/whatsapp.service';
import { notificationService } from '../services/notification.service';
import { ConversationState } from '@prisma/client';

const connection = createRedisConnection();

// ============================================
// INCOMING MESSAGE QUEUE
// ============================================

export const incomingMessageQueue = new Queue('incoming-messages', { connection });

export const incomingMessageWorker = new Worker(
  'incoming-messages',
  async (job) => {
    const { conversationId, messageId, messageContent, messageType, hasMedia, clientPhone } = job.data;
    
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
        await outgoingMessageQueue.add('send-message', {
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
                result.notificationReason || 'Cliente solicitou atendimento humano',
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
  },
  { 
    connection,
    concurrency: 3,
    limiter: {
      max: 10,
      duration: 1000,
    },
  }
);

// ============================================
// OUTGOING MESSAGE QUEUE
// ============================================

export const outgoingMessageQueue = new Queue('outgoing-messages', { connection });

export const outgoingMessageWorker = new Worker(
  'outgoing-messages',
  async (job) => {
    const { conversationId, content, clientPhone, mediaUrl, mediaType } = job.data;
    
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
      
      await prisma.message.create({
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

      logger.info(`Message sent to ${clientPhone}: ${content.substring(0, 50)}...`);
    } catch (error) {
      logger.error(`Failed to send message to ${clientPhone}:`, error);
      throw error;
    }
  },
  { 
    connection,
    concurrency: 5,
    limiter: {
      max: 20,
      duration: 1000,
    },
  }
);

// ============================================
// NOTIFICATION QUEUE
// ============================================

export const notificationQueue = new Queue('notifications', { connection });

export const notificationWorker = new Worker(
  'notifications',
  async (job) => {
    const { type, title, content, metadata } = job.data;
    await notificationService.createNotification(type, title, content, metadata);
  },
  { connection, concurrency: 2 }
);

// Error handlers
[incomingMessageWorker, outgoingMessageWorker, notificationWorker].forEach(worker => {
  worker.on('failed', (job, err) => {
    logger.error(`Job ${job?.id} in ${worker.name} failed:`, err);
  });
  
  worker.on('error', (err) => {
    logger.error(`Worker ${worker.name} error:`, err);
  });
});

export function setupQueues() {
  logger.info('Message queues initialized');
}
