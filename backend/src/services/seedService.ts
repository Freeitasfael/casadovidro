import prisma from '../config/database';
import { logger } from '../utils/logger';

export async function seedDemoDataIfEmpty() {
  try {
    const clientCount = await prisma.client.count();
    if (clientCount > 0) {
      return;
    }

    logger.info('🌱 Empty database detected - seeding initial demo contacts and conversations...');

    // 1. Client 1: Mariana Souza
    const client1 = await prisma.client.create({
      data: {
        phone: '5534991245582',
        name: 'Mariana Souza',
        metadata: {
          notes: 'Interesse em Box Blindex até o teto para suíte e espelho bisotado.',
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
          content: 'Olá! Gostaria de um orçamento para box de banheiro até o teto e um espelho grande para a suíte.',
          timestamp: new Date(Date.now() - 3600000),
        },
        {
          conversationId: conv1.id,
          direction: 'OUTGOING',
          type: 'TEXT',
          content: 'Olá Mariana, tudo bem? Perfeito! Trabalhamos com vidro temperado 8mm de alta segurança. Você tem as medidas aproximadas do box?',
          timestamp: new Date(Date.now() - 1800000),
        },
      ],
    });

    // 2. Client 2: Carlos Eduardo
    const client2 = await prisma.client.create({
      data: {
        phone: '5534998761144',
        name: 'Carlos Eduardo',
        metadata: {
          notes: 'Fechamento de sacada em vidro laminado e guarda-corpo.',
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
          content: 'Boa tarde! Vocês trabalham com fechamento de sacada articulado e guarda-corpo?',
          timestamp: new Date(Date.now() - 7200000),
        },
        {
          conversationId: conv2.id,
          direction: 'OUTGOING',
          type: 'TEXT',
          content: 'Boa tarde Carlos! Sim, temos o sistema Reiki de envidraçamento de sacada. Podemos agendar uma medição técnica sem compromisso no seu condomínio.',
          timestamp: new Date(Date.now() - 3600000),
        },
      ],
    });

    // 3. Client 3: Oliveira Condomínios
    const client3 = await prisma.client.create({
      data: {
        phone: '5534998682437',
        name: 'Oliveira Condomínios',
        metadata: {
          notes: 'Manutenção de molas de piso e portas de vidro temperado.',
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
