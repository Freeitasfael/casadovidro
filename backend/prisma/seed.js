"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma = new client_1.PrismaClient();
async function main() {
    console.log('🌱 Starting database seed...');
    // 1. Seed Admin user
    const adminEmail = 'admin@vidracaria.com';
    const existingAdmin = await prisma.admin.findUnique({
        where: { email: adminEmail },
    });
    if (!existingAdmin) {
        const passwordHash = await bcryptjs_1.default.hash('admin123', 10);
        const admin = await prisma.admin.create({
            data: {
                email: adminEmail,
                passwordHash,
                name: 'Administrador Vidraçaria',
            },
        });
        console.log(`✅ Admin created: ${admin.email} (password: admin123)`);
    }
    else {
        console.log(`ℹ️ Admin already exists: ${adminEmail}`);
    }
    // 2. Seed Company Settings
    const existingSettings = await prisma.companySettings.findFirst();
    if (!existingSettings) {
        await prisma.companySettings.create({
            data: {
                companyName: 'Vidraçaria & Esquadrias Modelo',
                phone: '11999998888',
                address: 'Av. Paulista, 1000 - Bela Vista, São Paulo - SP',
                workingHours: {
                    segunda: { open: '08:00', close: '18:00', active: true },
                    terca: { open: '08:00', close: '18:00', active: true },
                    quarta: { open: '08:00', close: '18:00', active: true },
                    quinta: { open: '08:00', close: '18:00', active: true },
                    sexta: { open: '08:00', close: '18:00', active: true },
                    sabado: { open: '08:00', close: '12:00', active: true },
                    domingo: { open: '00:00', close: '00:00', active: false },
                },
                aiProvider: 'gemini',
                aiModel: 'gemini-2.0-flash',
                aiTemperature: 0.7,
                visitDuration: 60,
                visitInterval: 30,
                autoConfirmVisits: false,
                notifyNewQuote: true,
                notifyOldQuote: true,
                notifyFileReceived: true,
                notifyVisitBooked: true,
                notifyVisitChanged: true,
                notifyAiNeedsHelp: true,
                notifyDisconnect: true,
            },
        });
        console.log('✅ Company settings initialized');
    }
    // 3. Seed Knowledge Base Documents
    const kbCount = await prisma.knowledgeDocument.count();
    if (kbCount === 0) {
        await prisma.knowledgeDocument.createMany({
            data: [
                {
                    title: 'Tabela de Prazos Padrão e Garantias',
                    type: 'manual',
                    content: `
PRAZOS MÉDIOS DE INSTALAÇÃO:
- Box de vidro temperado padrão (incolor/verde/fumê): 5 a 7 dias úteis após medição final.
- Espelhos bisotados / lapidados: 7 a 10 dias úteis.
- Portas e Janelas Blindex: 10 a 15 dias úteis.
- Esquadrias de Alumínio sob medida (Linha Suprema / Gold): 20 a 30 dias úteis dependendo da anodização ou pintura eletrostática.
- Guarda-corpo e Coberturas de vidro laminado: 15 a 25 dias úteis.

GARANTIAS:
- 1 ano contra defeitos de vedação e funcionamento de roldanas e fechaduras.
- Vidros temperados certificados conforme norma ABNT NBR 14698.
          `.trim(),
                    isActive: true,
                },
                {
                    title: 'Tipos de Vidros, Cores e Espessuras',
                    type: 'manual',
                    content: `
ESPECIFICAÇÕES DE VIDROS:
- Vidro Temperado: 8mm (padrão para box e janelas pequenas) e 10mm (portas de correr, pivotantes, vitrines).
- Cores disponíveis: Incolor, Verde, Fumê, Bronze, Antílope e Acidato/Jateado.
- Vidro Laminado: 4+4mm, 5+5mm, indicado para coberturas, claraboias e guarda-corpos por segurança.
- Esquadrias: Linha Suprema (residencial padrão), Linha Gold (alto padrão com maior isolamento acústico e estrutural).
- Cores de alumínio: Branco, Preto fosco, Bronze, Amadeirado e Alumínio Natural Anodizado.
          `.trim(),
                    isActive: true,
                },
                {
                    title: 'Perguntas Frequentes (FAQ) de Clientes',
                    type: 'manual',
                    content: `
FAQ:
P: A visita técnica para medição é gratuita?
R: Sim, realizamos a visita técnica para conferência de medidas na nossa região sem taxa de deslocamento.

P: Vocês aceitam cartão de crédito ou parcelamento?
R: Sim, parcelamos em até 10x no cartão ou com desconto especial para pagamento à vista via PIX/transferência.

P: É obrigatório enviar a planta ou medidas exatas?
R: Para o primeiro orçamento estimativo, medidas aproximadas ou foto do local já são suficientes. Para o valor final fechado, nossa equipe técnica faz a medição presencial no local.
          `.trim(),
                    isActive: true,
                },
            ],
        });
        console.log('✅ Knowledge base seeded with standard industry catalog & FAQs');
    }
    console.log('🎉 Seed completed successfully!');
}
main()
    .catch((e) => {
    console.error('❌ Error during seed:', e);
    process.exit(1);
})
    .finally(async () => {
    await prisma.$disconnect();
});
//# sourceMappingURL=seed.js.map