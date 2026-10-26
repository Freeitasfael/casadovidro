import prisma from '../config/database';
import { logger } from '../utils/logger';

export async function seedDemoDataIfEmpty() {
  try {
    const clientCount = await prisma.client.count();
    if (clientCount > 0) {
      return;
    }

    logger.info('🌱 Empty database detected - seeding initial demo contacts and conversations...');

    // 1. Client 1: Adolfo Pereira
    const client1 = await prisma.client.create({
      data: {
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

    const conv1 = await prisma.conversation.create({
      data: {
        clientId: client1.id,
        state: 'NOVO',
        aiEnabled: true,
        lastMessageAt: new Date(),
        unreadCount: 1,
      },
    });

    await prisma.message.createMany({
      data: [
        {
          conversationId: conv1.id,
          direction: 'INCOMING',
          type: 'TEXT',
          content: 'Olá! Gostaria de um orçamento para fechamento de fachada em vidro laminado e porta pivotante para o nosso escritório.',
          timestamp: new Date(Date.now() - 3600000),
        },
        {
          conversationId: conv1.id,
          direction: 'OUTGOING',
          type: 'TEXT',
          content: 'Olá, Dr. Adolfo! Tudo bem? Será um prazer atendê-lo. Temos excelentes soluções para escritórios de alto padrão. Você já tem as medidas aproximadas do vão?',
          timestamp: new Date(Date.now() - 1800000),
        },
      ],
    });

    // 2. Client 2: StorySong
    const client2 = await prisma.client.create({
      data: {
        phone: '5534999161289',
        name: 'StorySong Estúdio',
        address: 'Rua Tristão de Castro, 850',
        neighborhood: 'São Benedito',
        city: 'Uberaba',
        metadata: {
          category: 'Produção Musical & Áudio',
          website: 'storysong.com.br',
          instagram: '@storysong.studio',
          googleMaps: 'https://maps.google.com/?q=StorySong+Uberaba',
        },
      },
    });

    const conv2 = await prisma.conversation.create({
      data: {
        clientId: client2.id,
        state: 'EM_TRIAGEM',
        aiEnabled: true,
        lastMessageAt: new Date(Date.now() - 7200000),
        unreadCount: 0,
      },
    });

    await prisma.message.createMany({
      data: [
        {
          conversationId: conv2.id,
          direction: 'INCOMING',
          type: 'TEXT',
          content: 'Boa tarde! Vocês trabalham com vidro duplo acústico para cabine de gravação?',
          timestamp: new Date(Date.now() - 7200000),
        },
      ],
    });

    // 3. Client 3: Oliveira Auto Escola
    const client3 = await prisma.client.create({
      data: {
        phone: '5534998682437',
        name: 'Oliveira Auto Escola',
        address: 'Rua Major Eustáquio, 320',
        neighborhood: 'Centro',
        city: 'Uberaba',
        metadata: {
          category: 'Centro de Formação de Condutores',
          website: 'autoescolaoliveira.com.br',
          instagram: '@autoescolaoliveira',
          googleMaps: 'https://maps.google.com/?q=Auto+Escola+Oliveira',
        },
      },
    });

    const conv3 = await prisma.conversation.create({
      data: {
        clientId: client3.id,
        state: 'AGUARDANDO_INFORMACOES',
        aiEnabled: true,
        lastMessageAt: new Date(Date.now() - 86400000),
        unreadCount: 0,
      },
    });

    await prisma.message.createMany({
      data: [
        {
          conversationId: conv3.id,
          direction: 'INCOMING',
          type: 'TEXT',
          content: 'Bom dia! Preciso trocar duas molas de piso da porta de vidro da recepção que estão batendo forte.',
          timestamp: new Date(Date.now() - 86400000),
        },
      ],
    });

    logger.info('✅ Initial demo contacts and conversations seeded successfully!');
  } catch (err: any) {
    logger.warn('Seed demo data check failed (non-blocking):', err.message);
  }
}
