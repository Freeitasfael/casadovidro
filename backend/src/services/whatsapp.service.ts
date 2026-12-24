import { logger } from '../utils/logger';
import prisma from '../config/database';
import { env } from '../config/env';

// WhatsApp Provider Interface - allows swapping Evolution API for official API later
export interface WhatsAppProvider {
  createInstance(name: string): Promise<any>;
  getQRCode(instanceName: string): Promise<{ qrcode: string } | null>;
  getConnectionStatus(instanceName: string): Promise<string>;
  sendTextMessage(instanceName: string, to: string, text: string): Promise<any>;
  sendMediaMessage(instanceName: string, to: string, mediaUrl: string, caption?: string, mediaType?: string): Promise<any>;
  setWebhook(instanceName: string, webhookUrl: string): Promise<void>;
  disconnect(instanceName: string): Promise<void>;
  reconnect(instanceName: string): Promise<void>;
  getConnectedNumber(instanceName: string): Promise<string | null>;
}

export function normalizePhoneNumber(phone: string): string {
  let clean = phone.replace(/\D/g, '');
  if (clean.startsWith('0')) {
    clean = clean.substring(1);
  }
  if (clean.length === 10 || clean.length === 11) {
    clean = `55${clean}`;
  }
  return clean;
}

// Evolution API Implementation
export class EvolutionAPIProvider implements WhatsAppProvider {
  private baseUrl: string;
  private apiKey: string;

  constructor(baseUrl: string, apiKey: string) {
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.apiKey = apiKey;
  }

  private async request(method: string, path: string, body?: any): Promise<any> {
    const url = `${this.baseUrl}${path}`;
    const startTime = Date.now();
    
    try {
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'apikey': this.apiKey,
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(20000),
      });

      const data: any = await response.json().catch(() => ({}));
      const duration = Date.now() - startTime;

      // Consultas de status (GET) rodam a cada poucos segundos: registrar todas encheria o banco
      if (method !== 'GET' && response.ok) await prisma.integrationLog.create({
        data: {
          service: 'whatsapp',
          action: `${method} ${path}`,
          status: 'success',
          request: body ? JSON.parse(JSON.stringify(body)) : undefined,
          response: data,
          duration,
        },
      }).catch(err => logger.error('Failed to log integration:', err));

      if (!response.ok) {
        throw new Error(`Evolution API error: ${response.status} - ${JSON.stringify(data)}`);
      }

      return data;
    } catch (error: any) {
      const duration = Date.now() - startTime;
      
      await prisma.integrationLog.create({
        data: {
          service: 'whatsapp',
          action: `${method} ${path}`,
          status: 'error',
          request: body ? JSON.parse(JSON.stringify(body)) : undefined,
          errorMessage: error.message,
          duration,
        },
      }).catch(err => logger.error('Failed to log integration:', err));
      
      throw error;
    }
  }

  async createInstance(name: string): Promise<any> {
    logger.info(`Creating WhatsApp instance: ${name}`);
    return this.request('POST', '/instance/create', {
      instanceName: name,
      qrcode: true,
      integration: 'WHATSAPP-BAILEYS',
    });
  }

  async getQRCode(instanceName: string): Promise<{ qrcode: string } | null> {
    try {
      const data = await this.request('GET', `/instance/connect/${instanceName}`);
      const qr = data?.base64 || data?.qrcode?.base64 || (typeof data?.qrcode === 'string' ? data.qrcode : null);
      if (qr) {
        return { qrcode: qr };
      }
      return null;
    } catch (error) {
      logger.error('Error getting QR code:', error);
      return null;
    }
  }

  async getConnectionStatus(instanceName: string): Promise<string> {
    try {
      const data = await this.request('GET', `/instance/connectionState/${instanceName}`);
      const state = data?.instance?.state || data?.state || 'disconnected';
      return state === 'open' ? 'connected' : state;
    } catch (error) {
      return 'error';
    }
  }

  normalizePhone(phone: string): string {
    return normalizePhoneNumber(phone);
  }

  async sendTextMessage(instanceName: string, to: string, text: string): Promise<any> {
    const phone = normalizePhoneNumber(to);
    return this.request('POST', `/message/sendText/${instanceName}`, {
      number: phone,
      text,
    });
  }

  async sendMediaMessage(
    instanceName: string, 
    to: string, 
    mediaUrl: string, 
    caption?: string, 
    mediaType: string = 'document'
  ): Promise<any> {
    const phone = normalizePhoneNumber(to);
    return this.request('POST', `/message/sendMedia/${instanceName}`, {
      number: phone,
      mediatype: mediaType,
      media: mediaUrl,
      caption: caption || '',
    });
  }

  async setWebhook(instanceName: string, webhookUrl: string): Promise<void> {
    await this.request('POST', `/webhook/set/${instanceName}`, {
      webhook: {
        enabled: true,
        url: webhookUrl,
        byEvents: false,
        base64: true,
        events: [
          'MESSAGES_UPSERT',
          'MESSAGES_UPDATE',
          'CONNECTION_UPDATE',
          'QRCODE_UPDATED',
        ],
      },
    });
    logger.info(`Webhook set for instance ${instanceName}`);
  }

  async disconnect(instanceName: string): Promise<void> {
    await this.request('DELETE', `/instance/logout/${instanceName}`);
  }

  async reconnect(instanceName: string): Promise<void> {
    try {
      await this.request('POST', `/instance/restart/${instanceName}`);
    } catch (error: any) {
      // Só recria se a instância não existir mais; outro erro precisa aparecer
      if (!error.message.includes('Evolution API error: 404')) throw error;
      await this.createInstance(instanceName);
    }
  }

  async getConnectedNumber(instanceName: string): Promise<string | null> {
    try {
      const data = await this.request('GET', `/instance/fetchInstances`);
      const instance = Array.isArray(data) 
        ? data.find((i: any) => (i.name || i.instance?.instanceName) === instanceName)
        : null;
      const owner: string | undefined = instance?.ownerJid || instance?.instance?.owner; // v2 || v1
      return owner ? owner.split('@')[0] : null;
    } catch {
      return null;
    }
  }
}

// Dev/Mock Provider for testing without Evolution API
export class MockWhatsAppProvider implements WhatsAppProvider {
  async createInstance(name: string): Promise<any> {
    logger.info(`[MOCK] Creating instance: ${name}`);
    return { instance: { instanceName: name, status: 'created' } };
  }

  async getQRCode(instanceName: string): Promise<{ qrcode: string } | null> {
    logger.info(`[MOCK] Getting QR code for: ${instanceName}`);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="200" height="200">
      <rect width="200" height="200" fill="white"/>
      <rect x="20" y="20" width="50" height="50" fill="black"/>
      <rect x="30" y="30" width="30" height="30" fill="white"/>
      <rect x="37" y="37" width="16" height="16" fill="black"/>
      <rect x="130" y="20" width="50" height="50" fill="black"/>
      <rect x="140" y="30" width="30" height="30" fill="white"/>
      <rect x="147" y="37" width="16" height="16" fill="black"/>
      <rect x="20" y="130" width="50" height="50" fill="black"/>
      <rect x="30" y="140" width="30" height="30" fill="white"/>
      <rect x="37" y="147" width="16" height="16" fill="black"/>
      <rect x="85" y="25" width="30" height="15" fill="black"/>
      <rect x="85" y="55" width="20" height="35" fill="black"/>
      <rect x="25" y="85" width="35" height="20" fill="black"/>
      <rect x="120" y="85" width="25" height="25" fill="black"/>
      <rect x="155" y="85" width="25" height="20" fill="black"/>
      <rect x="85" y="125" width="25" height="50" fill="black"/>
      <rect x="125" y="125" width="50" height="25" fill="black"/>
      <rect x="145" y="160" width="35" height="20" fill="black"/>
    </svg>`;
    const base64Svg = Buffer.from(svg).toString('base64');
    return { qrcode: `data:image/svg+xml;base64,${base64Svg}` };
  }

  async getConnectionStatus(instanceName: string): Promise<string> {
    const conn = await prisma.whatsAppConnection.findUnique({
      where: { instanceName },
    });
    return conn?.status || 'disconnected';
  }

  async sendTextMessage(instanceName: string, to: string, text: string): Promise<any> {
    logger.info(`[MOCK] Sending message to ${to}: ${text.substring(0, 50)}...`);
    return { key: { id: `mock-${Date.now()}` } };
  }

  async sendMediaMessage(instanceName: string, to: string, mediaUrl: string): Promise<any> {
    logger.info(`[MOCK] Sending media to ${to}: ${mediaUrl}`);
    return { key: { id: `mock-media-${Date.now()}` } };
  }

  async setWebhook(instanceName: string, webhookUrl: string): Promise<void> {
    logger.info('[MOCK] Webhook set');
  }

  async disconnect(instanceName: string): Promise<void> {
    logger.info(`[MOCK] Disconnecting: ${instanceName}`);
    await prisma.whatsAppConnection.updateMany({
      where: { instanceName },
      data: {
        status: 'disconnected',
        connectedNumber: null,
        lastActivity: new Date(),
      },
    });
  }

  async reconnect(instanceName: string): Promise<void> {
    logger.info(`[MOCK] Reconnecting: ${instanceName}`);
    await prisma.whatsAppConnection.updateMany({
      where: { instanceName },
      data: {
        status: 'connecting',
        lastActivity: new Date(),
      },
    });
  }

  async getConnectedNumber(instanceName: string): Promise<string | null> {
    const conn = await prisma.whatsAppConnection.findUnique({
      where: { instanceName },
    });
    return conn?.status === 'connected' ? conn.connectedNumber : null;
  }
}

// Produção sem Evolution API: falha de forma visível em vez de fingir que enviou
class UnconfiguredWhatsAppProvider extends MockWhatsAppProvider {
  private fail(): never {
    throw new Error('Evolution API não configurada. Informe a URL e a chave na página WhatsApp.');
  }
  async createInstance(): Promise<any> { this.fail(); }
  async getQRCode(): Promise<null> { return null; }
  async sendTextMessage(): Promise<any> { this.fail(); }
  async sendMediaMessage(): Promise<any> { this.fail(); }
  async setWebhook(): Promise<void> { this.fail(); }
}

// Factory function
export function createWhatsAppProvider(customUrl?: string | null, customKey?: string | null): WhatsAppProvider {
  const url = customUrl || process.env.EVOLUTION_API_URL || '';
  const key = customKey || process.env.EVOLUTION_API_KEY || '';

  if (!url || !key) {
    if (env.NODE_ENV === 'production' && !env.DEMO_MODE) {
      return new UnconfiguredWhatsAppProvider();
    }
    logger.warn('Evolution API not configured, using mock provider');
    return new MockWhatsAppProvider();
  }

  return new EvolutionAPIProvider(url, key);
}
