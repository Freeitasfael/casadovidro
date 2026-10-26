import prisma from '../config/database';

async function main() {
  const tables = await prisma.$queryRawUnsafe(`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public'
    ORDER BY table_name;
  `);
  console.log('EXISTING_TABLES:', JSON.stringify(tables, null, 2));
}

main().catch(console.error).finally(() => prisma.$disconnect());
