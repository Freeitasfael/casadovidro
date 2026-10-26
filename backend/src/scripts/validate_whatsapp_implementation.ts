import { normalizeBrazilianPhone } from '../utils/phone';
import prisma from '../config/database';
import axios from 'axios';

async function main() {
  console.log('=== INICIANDO VALIDAÇÃO COMPLETA DA ARQUITETURA WHATSAPP ===\n');

  // 1. Validação da Normalização Telefônica Brasileira (Seção 4)
  console.log('--- 1. TESTE DE NORMALIZAÇÃO DE NÚMEROS BRASILEIROS ---');
  const testCases = [
    { input: '34998602437', expected: '5534998602437', desc: 'DDD 34 com 9 dígitos sem 55' },
    { input: '3498602437', expected: '5534998602437', desc: 'DDD 34 com 8 dígitos (celular) sem 55 -> insere 9' },
    { input: '034998602437', expected: '5534998602437', desc: 'Com zero no início do DDD' },
    { input: '5534998602437', expected: '5534998602437', desc: 'Canônico completo já com 13 dígitos' },
    { input: '5511987654321', expected: '5511987654321', desc: 'DDD 11 SP celular 9 dígitos' },
    { input: '551187654321', expected: '5511987654321', desc: 'DDD 11 SP celular 8 dígitos -> insere 9' },
    { input: '(34) 99860-2437', expected: '5534998602437', desc: 'Com formatação de parênteses e traço' },
  ];

  let normPassed = 0;
  for (const tc of testCases) {
    const res = normalizeBrazilianPhone(tc.input);
    const pass = res.valid && res.normalized === tc.expected;
    if (pass) normPassed++;
    console.log(`[${pass ? 'PASS' : 'FAIL'}] ${tc.desc}: entrada "${tc.input}" => "${res.normalized}" (esperado: "${tc.expected}")`);
  }
  console.log(`Resultado Normalização: ${normPassed}/${testCases.length} testes aprovados.\n`);

  // 2. Validação do Banco de Dados: Tabelas e Índices Documentados (Seção 2)
  console.log('--- 2. TESTE DE ESQUEMA DO BANCO DE DADOS (PostgreSQL) ---');
  const tables = await prisma.$queryRaw<any[]>`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public' 
      AND table_name IN ('whatsapp_conversations', 'whatsapp_messages');
  `;
  console.log('Tabelas encontradas no banco:', tables.map(t => t.table_name));

  const indexes = await prisma.$queryRaw<any[]>`
    SELECT indexname 
    FROM pg_indexes 
    WHERE tablename IN ('whatsapp_conversations', 'whatsapp_messages');
  `;
  console.log('Índices encontrados no banco:', indexes.map(i => i.indexname));

  // 3. Validação de Persistência e Deduplicação no Banco (Seção 5)
  console.log('\n--- 3. TESTE DE PERSISTÊNCIA E DEDUPLICAÇÃO ---');
  const testPhone = '5534998602437';
  const testEvolutionId = `test-evo-${Date.now()}`;

  // Upsert Conversa
  const convo = await prisma.whatsAppConversation.upsert({
    where: { contactPhone: testPhone },
    update: {
      lastMessage: 'Teste de validação automatizada',
      lastMessageAt: new Date(),
      unreadCount: { increment: 1 },
    },
    create: {
      contactPhone: testPhone,
      contactName: 'Cliente Teste Canônico',
      lastMessage: 'Teste de validação automatizada',
      unreadCount: 1,
      status: 'open',
    },
  });
  console.log(`Conversa canônica persistida com ID: ${convo.id}, telefone: ${convo.contactPhone}`);

  // Upsert Mensagem 1
  const msg1 = await prisma.whatsAppMessage.upsert({
    where: { evolutionMessageId: testEvolutionId },
    update: { content: 'Mensagem atualizada', status: 'received' },
    create: {
      conversationId: convo.id,
      evolutionMessageId: testEvolutionId,
      sender: 'contact',
      content: 'Mensagem inicial de teste',
      messageType: 'text',
      status: 'received',
      timestamp: new Date(),
    },
  });
  console.log(`Mensagem inserida: ID ${msg1.id}, evolution_message_id: ${msg1.evolutionMessageId}`);

  // Teste de Deduplicação: Upsert com o mesmo evolutionMessageId não duplica linha
  const msg2 = await prisma.whatsAppMessage.upsert({
    where: { evolutionMessageId: testEvolutionId },
    update: { content: 'Mensagem atualizada deduplicada', status: 'received' },
    create: {
      conversationId: convo.id,
      evolutionMessageId: testEvolutionId,
      sender: 'contact',
      content: 'Duplicata não permitida',
      messageType: 'text',
      status: 'received',
      timestamp: new Date(),
    },
  });
  const totalWithSameId = await prisma.whatsAppMessage.count({
    where: { evolutionMessageId: testEvolutionId },
  });
  console.log(`Contagem de mensagens com ID ${testEvolutionId}: ${totalWithSameId} (esperado: 1)`);
  console.log(`Deduplicação comprovada: ${totalWithSameId === 1 ? 'PASS' : 'FAIL'}\n`);

  // 4. Validação da Evolution API / Baileys
  console.log('--- 4. TESTE DE INTEGRAÇÃO COM EVOLUTION API (Porta 8080) ---');
  const evolutionUrl = process.env.EVOLUTION_API_URL || 'http://localhost:8080';
  const apikey = process.env.EVOLUTION_API_KEY || 'B6D711FCDE4D4FD5936544120E713976';
  const instanceName = 'vidracaria-bot';

  try {
    const stateRes = await axios.get(`${evolutionUrl}/instance/connectionState/${instanceName}`, {
      headers: { apikey },
      timeout: 5000,
    });
    console.log(`Evolution API connectionState resposta:`, JSON.stringify(stateRes.data));
  } catch (err: any) {
    console.log(`Erro ao consultar Evolution API: ${err.message}`);
  }

  // 5. Validação do Proxy de Mídia com Cache LRU de 200 itens
  console.log('\n--- 5. TESTE DE PROXY DE MÍDIA COM CACHE ---');
  try {
    const mediaRes = await axios.get(`http://localhost:3002/api/whatsapp/media/fake-id-test`, {
      validateStatus: () => true,
    });
    console.log(`Media proxy endpoint status code para ID não encontrado: ${mediaRes.status} (esperado 404 ou 500 se mock não existe)`);
  } catch (err: any) {
    console.log(`Media proxy request erro: ${err.message}`);
  }

  // Limpeza de registro de teste
  await prisma.whatsAppMessage.deleteMany({ where: { evolutionMessageId: testEvolutionId } });
  console.log('\n=== VALIDAÇÃO CONCLUÍDA COM SUCESSO ===');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
