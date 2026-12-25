import prisma from '../config/database';
import { logger } from '../utils/logger';

export class NotificationService {
  
  async createNotification(
    type: string,
    title: string,
    content: string,
    metadata: Record<string, any> = {}
  ): Promise<void> {
    try {
      // Create panel notification
      await prisma.notification.create({
        data: {
          type,
          channel: 'panel',
          title,
          content,
          metadata,
          status: 'sent',
          sentAt: new Date(),
        },
      });

      // Try to send WhatsApp notification to owner
      const settings = await prisma.companySettings.findFirst();
      if (settings?.ownerWhatsapp) {
        await this.sendWhatsAppNotification(settings, title, content, type);
      }

      logger.info(`Notification created: ${type} - ${title}`);
    } catch (error) {
      logger.error('Failed to create notification:', error);
    }
  }

  private async sendWhatsAppNotification(
    settings: any,
    title: string,
    content: string,
    type: string
  ): Promise<void> {
    // Check if notification type is enabled
    const typeMap: Record<string, string> = {
      'new_quote': 'notifyNewQuote',
      'old_quote': 'notifyOldQuote',
      'file_received': 'notifyFileReceived',
      'visit_booked': 'notifyVisitBooked',
      'visit_changed': 'notifyVisitChanged',
      'ai_help': 'notifyAiNeedsHelp',
      'disconnect': 'notifyDisconnect',
    };

    const settingKey = typeMap[type];
    if (settingKey && !settings[settingKey]) {
      logger.debug(`Notification type ${type} is disabled`);
      return;
    }

    try {
      // Use the WhatsApp provider to send notification
      const { createWhatsAppProvider } = require('./whatsapp.service');
      const provider = createWhatsAppProvider(settings.evolutionApiUrl, settings.evolutionApiKey);
      const instanceName = settings.whatsappInstance || 'vidracaria-bot';
      
      const message = `${title}\n\n${content}`;
      await provider.sendTextMessage(instanceName, settings.ownerWhatsapp, message);

      // Record WhatsApp notification
      await prisma.notification.create({
        data: {
          type,
          channel: 'whatsapp',
          title,
          content,
          status: 'sent',
          sentAt: new Date(),
        },
      });
    } catch (error) {
      logger.error('Failed to send WhatsApp notification:', error);
      
      // Record failed attempt
      await prisma.notification.create({
        data: {
          type,
          channel: 'whatsapp',
          title,
          content,
          status: 'failed',
          metadata: { error: (error as Error).message },
        },
      });
    }
  }

  async notifyNewQuote(
    clientName: string,
    clientPhone: string,
    serviceType: string,
    hasProject: boolean,
    hasQuadro: boolean,
    details: string = ''
  ): Promise<void> {
    const title = '🔔 NOVO ATENDIMENTO';
    const content = [
      `Cliente: ${clientName || 'Não informado'}`,
      `Telefone: ${clientPhone}`,
      `Solicitação: ${serviceType || 'Não especificado'}`,
      `Projeto: ${hasProject ? 'Sim' : 'Não'}`,
      `Quadro de esquadrias: ${hasQuadro ? 'Recebido' : 'Não'}`,
      `Status: Aguardando orçamento`,
      details ? `\nDetalhes: ${details}` : '',
      '\nAcesse o painel para visualizar o atendimento.',
    ].filter(Boolean).join('\n');

    await this.createNotification('new_quote', title, content, {
      clientName, clientPhone, serviceType,
    });
  }

  async notifyOldQuote(
    clientName: string,
    clientPhone: string,
    subject: string = ''
  ): Promise<void> {
    const title = '🔔 ORÇAMENTO ANTIGO - ENCAMINHADO';
    const content = [
      `Cliente: ${clientName || 'Não informado'}`,
      `Telefone: ${clientPhone}`,
      subject ? `Assunto: ${subject}` : '',
      '\nCliente informou que já possui orçamento anterior.',
      'Atendimento transferido para você.',
      '\nAcesse o painel para visualizar.',
    ].filter(Boolean).join('\n');

    await this.createNotification('old_quote', title, content, {
      clientName, clientPhone,
    });
  }

  async notifyFileReceived(
    clientName: string,
    clientPhone: string,
    fileName: string = ''
  ): Promise<void> {
    const title = '📎 ARQUIVO RECEBIDO';
    const content = [
      `Cliente: ${clientName || 'Não informado'}`,
      `Telefone: ${clientPhone}`,
      fileName ? `Arquivo: ${fileName}` : '',
      'Cliente enviou quadro de esquadrias/projeto.',
      'Status: Aguardando orçamento',
      '\nAcesse o painel para visualizar.',
    ].filter(Boolean).join('\n');

    await this.createNotification('file_received', title, content, {
      clientName, clientPhone,
    });
  }

  async notifyVisitBooked(
    clientName: string,
    clientPhone: string,
    date: string,
    time: string,
    address: string,
    pending: boolean = false
  ): Promise<void> {
    const title = pending ? '📅 VISITA AGUARDANDO SUA CONFIRMAÇÃO' : '📅 VISITA AGENDADA';
    const content = [
      `Cliente: ${clientName || 'Não informado'}`,
      `Telefone: ${clientPhone}`,
      `Data: ${date}`,
      `Horário: ${time}`,
      `Endereço: ${address}`,
      pending ? '\nAbra a Agenda no painel para confirmar ou recusar.' : '\nAcesse o painel para mais detalhes.',
    ].join('\n');

    await this.createNotification('visit_booked', title, content, {
      clientName, clientPhone, date, time, address,
    });
  }

  async notifyDisconnection(): Promise<void> {
    const title = '⚠️ WHATSAPP DESCONECTADO';
    const content = 'A conexão com o WhatsApp foi perdida.\nAcesse o painel para reconectar.';

    await this.createNotification('disconnect', title, content);
  }

  async notifyAINeedsHelp(
    clientName: string,
    clientPhone: string,
    reason: string
  ): Promise<void> {
    const title = '🤖 IA PRECISA DE AJUDA';
    const content = [
      `Cliente: ${clientName || 'Não informado'}`,
      `Telefone: ${clientPhone}`,
      `Motivo: ${reason}`,
      '\nA IA não conseguiu processar o atendimento.',
      'Acesse o painel para assumir a conversa.',
    ].join('\n');

    await this.createNotification('ai_help', title, content, {
      clientName, clientPhone, reason,
    });
  }

  async getUnreadNotifications(): Promise<any[]> {
    return prisma.notification.findMany({
      where: {
        channel: 'panel',
        readAt: null,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async markAsRead(notificationId: string): Promise<void> {
    await prisma.notification.update({
      where: { id: notificationId },
      data: { readAt: new Date() },
    });
  }

  async markAllAsRead(): Promise<void> {
    await prisma.notification.updateMany({
      where: { channel: 'panel', readAt: null },
      data: { readAt: new Date() },
    });
  }
}

export const notificationService = new NotificationService();
