import prisma from '../config/database';
import { logger } from '../utils/logger';
import { ConversationState, MessageDir, MessageType } from '@prisma/client';

export async function populateSimulatedLeads() {
  logger.info('🤖 Populating rich AI simulated leads in the database...');

  const now = Date.now();

  // ========================================================
  // 1. LEAD 1: Adolfo Pereira de Souza Advocacia
  // ========================================================
  const client1 = await prisma.client.upsert({
    where: { phone: '553433130555' },
    update: {
      name: 'Adolfo Pereira de Souza Advocacia e Consultoria Empresarial',
      metadata: {
        notes: 'Fachada em vidro laminado (5,80m x 2,70m) e Porta Pivotante 10mm fumê. Medição agendada.',
      },
    },
    create: {
      phone: '553433130555',
      name: 'Adolfo Pereira de Souza Advocacia e Consultoria Empresarial',
      metadata: {
        notes: 'Fachada em vidro laminado (5,80m x 2,70m) e Porta Pivotante 10mm fumê. Medição agendada.',
      },
    },
  });

  let conv1 = await prisma.conversation.findFirst({
    where: { clientId: client1.id },
  });

  if (!conv1) {
    conv1 = await prisma.conversation.create({
      data: {
        clientId: client1.id,
        state: ConversationState.AGUARDANDO_AGENDAMENTO,
        aiEnabled: true,
        lastMessageAt: new Date(now - 120000),
        unreadCount: 0,
        collectedData: {
          servico: 'Fachada e Porta Pivotante',
          medidas: '5,80m x 2,70m (fachada) e 1,10m x 2,40m (porta)',
          vidro: 'Laminado na fachada e Temperado 10mm fumê na porta',
          agendamento: 'Quinta-feira às 14:00',
        },
      },
    });
  } else {
    conv1 = await prisma.conversation.update({
      where: { id: conv1.id },
      data: {
        state: ConversationState.AGUARDANDO_AGENDAMENTO,
        aiEnabled: true,
        lastMessageAt: new Date(now - 120000),
        unreadCount: 0,
        collectedData: {
          servico: 'Fachada e Porta Pivotante',
          medidas: '5,80m x 2,70m (fachada) e 1,10m x 2,40m (porta)',
          vidro: 'Laminado na fachada e Temperado 10mm fumê na porta',
          agendamento: 'Quinta-feira às 14:00',
        },
      },
    });
  }

  // Clear previous messages and insert simulated flow
  await prisma.message.deleteMany({ where: { conversationId: conv1.id } });
  await prisma.message.createMany({
    data: [
      {
        conversationId: conv1.id,
        direction: MessageDir.INCOMING,
        type: MessageType.TEXT,
        content: 'Olá! Gostaria de um orçamento para fechamento de fachada comercial em vidro laminado e uma porta pivotante para o nosso escritório de advocacia.',
        timestamp: new Date(now - 3600000),
        isRead: true,
      },
      {
        conversationId: conv1.id,
        direction: MessageDir.OUTGOING,
        type: MessageType.TEXT,
        content: 'Olá, Dr. Adolfo! 👋 Seja bem-vindo à Casa do Vidro! Será um grande prazer atendê-lo. A combinação de fachada em vidro laminado com porta pivotante proporciona excelente isolamento acústico e visual moderno de alto padrão corporativo.\n\nPara elaborarmos a prévia: você já possui as medidas aproximadas do vão?',
        timestamp: new Date(now - 3300000),
        isRead: true,
      },
      {
        conversationId: conv1.id,
        direction: MessageDir.INCOMING,
        type: MessageType.TEXT,
        content: 'O vão frontal da fachada tem 5,80m de largura por 2,70m de altura. A porta pivotante pretendemos fazer com 1,10m x 2,40m com vidro fumê 10mm e puxador inox escovado de 1 metro.',
        timestamp: new Date(now - 2400000),
        isRead: true,
      },
      {
        conversationId: conv1.id,
        direction: MessageDir.OUTGOING,
        type: MessageType.TEXT,
        content: 'Perfeito, Dr. Adolfo! 📐 Anotei todos os detalhes técnicos:\n• Fachada: 5,80m x 2,70m em Vidro Laminado de Segurança\n• Porta Pivotante: 1,10m x 2,40m em Vidro Temperado 10mm fumê com puxador inox 1m\n\nNossa equipe já está estruturando a prévia do orçamento. Para a instalação com nível laser e alinhamento exato, podemos agendar uma medição técnica presencial no seu escritório?',
        timestamp: new Date(now - 1800000),
        isRead: true,
      },
      {
        conversationId: conv1.id,
        direction: MessageDir.INCOMING,
        type: MessageType.TEXT,
        content: 'Sim, com certeza! Vocês têm disponibilidade para vir na quinta-feira às 14h?',
        timestamp: new Date(now - 600000),
        isRead: true,
      },
      {
        conversationId: conv1.id,
        direction: MessageDir.OUTGOING,
        type: MessageType.TEXT,
        content: 'Excelente! Visita técnica pré-agendada para quinta-feira às 14:00 no seu escritório. Nosso especialista levará as amostras de acabamento e confirmará as cotas. Obrigado pela confiança na Casa do Vidro! ✨',
        timestamp: new Date(now - 120000),
        isRead: true,
      },
    ],
  });

  // ========================================================
  // 2. LEAD 2: StorySong Estúdio
  // ========================================================
  const client2 = await prisma.client.upsert({
    where: { phone: '5534999161289' },
    update: {
      name: 'StorySong Estúdio',
      metadata: {
        notes: 'Vidro acústico insulado duplo para cabine de gravação. Vão 1,80m x 1,10m.',
      },
    },
    create: {
      phone: '5534999161289',
      name: 'StorySong Estúdio',
      metadata: {
        notes: 'Vidro acústico insulado duplo para cabine de gravação. Vão 1,80m x 1,10m.',
      },
    },
  });

  let conv2 = await prisma.conversation.findFirst({
    where: { clientId: client2.id },
  });

  if (!conv2) {
    conv2 = await prisma.conversation.create({
      data: {
        clientId: client2.id,
        state: ConversationState.AGUARDANDO_ARQUIVO,
        aiEnabled: true,
        lastMessageAt: new Date(now - 300000),
        unreadCount: 0,
        collectedData: {
          servico: 'Vidro Acústico Insulado Duplo',
          medidas: '1,80m x 1,10m',
          perfil: 'Linha Gold Preto Fosco com vedação hermética',
          isolamento: 'Atenuação acústica 42 dB',
        },
      },
    });
  } else {
    conv2 = await prisma.conversation.update({
      where: { id: conv2.id },
      data: {
        state: ConversationState.AGUARDANDO_ARQUIVO,
        aiEnabled: true,
        lastMessageAt: new Date(now - 300000),
        unreadCount: 0,
        collectedData: {
          servico: 'Vidro Acústico Insulado Duplo',
          medidas: '1,80m x 1,10m',
          perfil: 'Linha Gold Preto Fosco com vedação hermética',
          isolamento: 'Atenuação acústica 42 dB',
        },
      },
    });
  }

  await prisma.message.deleteMany({ where: { conversationId: conv2.id } });
  await prisma.message.createMany({
    data: [
      {
        conversationId: conv2.id,
        direction: MessageDir.INCOMING,
        type: MessageType.TEXT,
        content: 'Boa tarde! Vocês trabalham com vidro acústico insulado duplo para cabine de gravação? Preciso isolar o som da sala técnica.',
        timestamp: new Date(now - 7200000),
        isRead: true,
      },
      {
        conversationId: conv2.id,
        direction: MessageDir.OUTGOING,
        type: MessageType.TEXT,
        content: 'Boa tarde! Sim, com certeza! 🎵 Na Casa do Vidro trabalhamos com vidro duplo insulado termoacústico com gás argônio e esquadrias vedadas de alto padrão, ideais para estúdios musicais e isolamento de frequências sonoras.\n\nVocê já possui as dimensões do vão ou o perfil de fixação já está instalado na parede dupla?',
        timestamp: new Date(now - 5400000),
        isRead: true,
      },
      {
        conversationId: conv2.id,
        direction: MessageDir.INCOMING,
        type: MessageType.TEXT,
        content: 'Temos o vão da janela de visor com 1,80m x 1,10m. A parede é dupla de drywall acústico com 20cm de espessura. Precisamos do vidro duplo com caixilho preto fosco e laudo de atenuação sonora.',
        timestamp: new Date(now - 3600000),
        isRead: true,
      },
      {
        conversationId: conv2.id,
        direction: MessageDir.OUTGOING,
        type: MessageType.TEXT,
        content: 'Excelente! Para esse vão de 1,80m x 1,10m, recomendamos a composição de vidro insulado acústico (laminado 4+4mm + câmara de ar 12mm + laminado 5+5mm com PVB acústico), alcançando atenuação de até 42 dB na Linha Gold acústica preto fosco. Registrei essas especificações no seu pré-orçamento técnico. Você possui a planta ou fotos do local para anexarmos ao projeto?',
        timestamp: new Date(now - 1800000),
        isRead: true,
      },
      {
        conversationId: conv2.id,
        direction: MessageDir.INCOMING,
        type: MessageType.TEXT,
        content: 'Vou tirar uma foto do vão agora e te mandar o projeto acústico em PDF.',
        timestamp: new Date(now - 900000),
        isRead: true,
      },
      {
        conversationId: conv2.id,
        direction: MessageDir.OUTGOING,
        type: MessageType.TEXT,
        content: 'Combinado! Assim que recebermos a foto ou o PDF do projeto acústico, nossa engenharia finalizará a cotação detalhada para o StorySong Estúdio.',
        timestamp: new Date(now - 300000),
        isRead: true,
      },
    ],
  });

  // ========================================================
  // 3. LEAD 3: Oliveira Auto Escola
  // ========================================================
  const client3 = await prisma.client.upsert({
    where: { phone: '5534998682437' },
    update: {
      name: 'Oliveira Auto Escola',
      metadata: {
        notes: 'Troca urgente de 2 molas de piso Dorma BTS 75V em portas de vidro temperado 10mm.',
      },
    },
    create: {
      phone: '5534998682437',
      name: 'Oliveira Auto Escola',
      metadata: {
        notes: 'Troca urgente de 2 molas de piso Dorma BTS 75V em portas de vidro temperado 10mm.',
      },
    },
  });

  let conv3 = await prisma.conversation.findFirst({
    where: { clientId: client3.id },
  });

  if (!conv3) {
    conv3 = await prisma.conversation.create({
      data: {
        clientId: client3.id,
        state: ConversationState.AGUARDANDO_AGENDAMENTO,
        aiEnabled: true,
        lastMessageAt: new Date(now - 60000),
        unreadCount: 0,
        collectedData: {
          servico: 'Troca de Molas de Piso (Manutenção)',
          modelo: 'Dorma BTS 75V',
          quantidade: 2,
          portas: 'Vidro temperado 10mm (90cm de largura)',
          agendamento: 'Amanhã às 08:30 (Recepção)',
        },
      },
    });
  } else {
    conv3 = await prisma.conversation.update({
      where: { id: conv3.id },
      data: {
        state: ConversationState.AGUARDANDO_AGENDAMENTO,
        aiEnabled: true,
        lastMessageAt: new Date(now - 60000),
        unreadCount: 0,
        collectedData: {
          servico: 'Troca de Molas de Piso (Manutenção)',
          modelo: 'Dorma BTS 75V',
          quantidade: 2,
          portas: 'Vidro temperado 10mm (90cm de largura)',
          agendamento: 'Amanhã às 08:30 (Recepção)',
        },
      },
    });
  }

  await prisma.message.deleteMany({ where: { conversationId: conv3.id } });
  await prisma.message.createMany({
    data: [
      {
        conversationId: conv3.id,
        direction: MessageDir.INCOMING,
        type: MessageType.TEXT,
        content: 'Bom dia! Preciso trocar duas molas de piso da porta de vidro da recepção que estão batendo forte e desreguladas.',
        timestamp: new Date(now - 86400000),
        isRead: true,
      },
      {
        conversationId: conv3.id,
        direction: MessageDir.OUTGOING,
        type: MessageType.TEXT,
        content: 'Bom dia! Entendido perfeitamente. Molas desreguladas ou vazando óleo representam risco de quebra do vidro temperado. Para atendimento rápido: qual o modelo da mola atual (ex: Dorma BTS 75, Papaiz ou Santa Marina) e qual a largura aproximada da folha de vidro?',
        timestamp: new Date(now - 43200000),
        isRead: true,
      },
      {
        conversationId: conv3.id,
        direction: MessageDir.INCOMING,
        type: MessageType.TEXT,
        content: 'São molas Dorma BTS 75V. As portas têm 90cm de largura cada em vidro temperado 10mm. O endereço é Rua Major Eustáquio, 320 - Centro.',
        timestamp: new Date(now - 21600000),
        isRead: true,
      },
      {
        conversationId: conv3.id,
        direction: MessageDir.OUTGOING,
        type: MessageType.TEXT,
        content: 'Excelente, temos a mola hidráulica Dorma BTS 75V original e kit de reparo a pronta entrega! Nosso técnico de manutenção pode realizar a troca e a regulagem das duas portas amanhã no primeiro horário (08:30). Podemos confirmar esse horário para o atendimento na recepção da Oliveira Auto Escola?',
        timestamp: new Date(now - 7200000),
        isRead: true,
      },
      {
        conversationId: conv3.id,
        direction: MessageDir.INCOMING,
        type: MessageType.TEXT,
        content: 'Perfeito, pode confirmar para amanhã às 08:30! Obrigado pela rapidez.',
        timestamp: new Date(now - 600000),
        isRead: true,
      },
      {
        conversationId: conv3.id,
        direction: MessageDir.OUTGOING,
        type: MessageType.TEXT,
        content: 'Ordem de serviço de manutenção agendada com sucesso para amanhã às 08:30! Nosso técnico chegará com os equipamentos. Qualquer dúvida, estamos aqui!',
        timestamp: new Date(now - 60000),
        isRead: true,
      },
    ],
  });

  logger.info('✅ Successfully populated simulated AI interactions for all 3 leads!');
}

export async function seedDemoDataIfEmpty() {
  try {
    const clientCount = await prisma.client.count();
    if (clientCount === 0) {
      logger.info('🌱 Empty database detected - populating simulated leads...');
      await populateSimulatedLeads();
    } else {
      // Also ensure the 3 leads have rich simulated interactions
      await populateSimulatedLeads();
    }
  } catch (err: any) {
    logger.warn('Seed demo data check failed (non-blocking):', err.message);
  }
}
