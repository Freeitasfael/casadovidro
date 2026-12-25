import prisma from '../config/database';

// Clientes de exemplo que versões anteriores criavam automaticamente.
// Só apaga quando telefone E nome coincidem, para nunca atingir um cliente real.
const DEMO_LEADS = [
  { phone: '553433130555', name: 'Adolfo Pereira de Souza Advocacia e Consultoria Empresarial' },
  { phone: '5534999161289', name: 'StorySong Estúdio' },
  { phone: '5534998682437', name: 'Oliveira Auto Escola' },
  { phone: '5534991245582', name: 'Mariana Souza' },
];

async function main() {
  // Conversas, mensagens, orçamentos e visitas saem junto (onDelete: Cascade)
  const { count } = await prisma.client.deleteMany({ where: { OR: DEMO_LEADS } });
  console.log(`[DEMO] Clientes de demonstração removidos: ${count}`);
}

main()
  .catch((err) => {
    console.error('[DEMO] Falha ao remover clientes de demonstração:', err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
