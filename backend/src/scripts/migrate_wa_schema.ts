import prisma from '../config/database';

async function migrate() {
  console.log('Running SQL migration for whatsapp_conversations and whatsapp_messages...');
  
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS whatsapp_conversations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id UUID,
        contact_phone VARCHAR(30) NOT NULL UNIQUE,
        contact_name VARCHAR(255),
        profile_pic_url TEXT,
        last_message TEXT,
        last_message_at TIMESTAMPTZ DEFAULT now(),
        unread_count INT DEFAULT 0,
        status VARCHAR(50) DEFAULT 'open',
        created_at TIMESTAMPTZ DEFAULT now(),
        updated_at TIMESTAMPTZ DEFAULT now()
    );
  `);

  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS whatsapp_messages (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        conversation_id UUID REFERENCES whatsapp_conversations(id) ON DELETE CASCADE,
        evolution_message_id VARCHAR(100) UNIQUE,
        sender VARCHAR(20) NOT NULL,
        content TEXT,
        message_type VARCHAR(30) DEFAULT 'text',
        media_url TEXT,
        status VARCHAR(30) DEFAULT 'sent',
        timestamp TIMESTAMPTZ DEFAULT now(),
        created_at TIMESTAMPTZ DEFAULT now()
    );
  `);

  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS idx_wa_convo_phone ON whatsapp_conversations(contact_phone);
  `);

  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS idx_wa_msg_convo ON whatsapp_messages(conversation_id, timestamp);
  `);

  await prisma.$executeRawUnsafe(`
    CREATE INDEX IF NOT EXISTS idx_wa_msg_evolution_id ON whatsapp_messages(evolution_message_id);
  `);

  console.log('SQL Migration completed successfully!');
}

migrate().catch(console.error).finally(() => prisma.$disconnect());
