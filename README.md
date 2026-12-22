# 🏢 Casa do Vidro - Sistema Inteligente de Atendimento WhatsApp & Gestão

> Sistema completo e robusto para automação de triagem no WhatsApp, captura de orçamentos sob medida (Box Blindex, Espelhos, Janelas, Portas, Esquadrias Linhas Suprema/Gold), agendamento de visitas técnicas com Google Calendar e painel administrativo em tempo real para o proprietário.

---

## 🌟 Principais Recursos

1. **Atendente Virtual com IA Especializada**:
   - Compreende linguagem natural e terminologias de vidraçaria (8mm, 10mm, Blindex, Linha Suprema, Linha Gold, jateado, bisotado, incolor, fumê).
   - Coleta medidas preliminares ou recebe plantas/projetos em PDF ou imagens.
   - Máquina de Estados Finita (FSM) com 9 estados para garantir coerência de fluxo.

2. **Painel Administrativo Completo (Next.js)**:
   - **Dashboard**: Métricas em tempo real de atendimentos, conversões, orçamentos e visitas.
   - **Central de Conversas**: Chat estilo WhatsApp Web com histórico, pré-visualização de arquivos e botão de **Intervenção Humana** (assume o chat desativando a IA instantaneamente).
   - **Gestão de Orçamentos**: Tabela com filtros de checklist técnico (possui projeto, medidas informadas, necessita visita presencial).
   - **Agenda de Visitas Técnicas**: Sincronização bidirecional com Google Calendar.
   - **Base de Conhecimento RAG**: Área para upload de tabelas de prazos, catálogos e FAQs personalizadas.
   - **Conexão WhatsApp**: QR Code em tempo real, monitoramento da conexão e re-conexão automática.
   - **Configurações Gerais**: Ajuste de horários comerciais, chaves de IA (Gemini ou OpenAI), temperatura e alertas para o WhatsApp do proprietário.

3. **Notificações em Tempo Real para o Proprietário**:
   - Disparo automático de alertas diretamente no WhatsApp pessoal do dono da vidraçaria sempre que um novo orçamento for concluído, quando o cliente enviar uma planta/projeto ou quando uma visita for agendada.

4. **Operação Contínua em VPS**:
   - Arquitetura conteinerizada em Docker, rodando em background continuamente, mesmo com o painel fechado no navegador.

---

## 🏗️ Arquitetura Tecnológica

- **Frontend**: Next.js 16 (App Router), React 19, Tailwind CSS, Lucide Icons, Glassmorphic UI.
- **Backend**: Node.js, Express, TypeScript, Socket.IO para eventos em tempo real.
- **Banco de Dados**: PostgreSQL com Prisma ORM e histórico de auditoria.
- **Filas & Mensageria**: Redis com BullMQ para processamento resiliente de mensagens.
- **Integração WhatsApp**: Evolution API / WhatsApp Baileys com fallback para Mock em ambiente de desenvolvimento.
- **Modelos de IA**: Google Gemini (`gemini-flash-latest`) e OpenAI (`gpt-4o-mini`).
- **Proxy Reverso & SSL**: Caddy Server com emissão automática de certificado HTTPS Let's Encrypt.

---

## 🚀 Como Executar Localmente (Desenvolvimento)

### Pré-requisitos
- Node.js 20+
- PostgreSQL e Redis rodando localmente (ou via Docker)

### 1. Clonar e configurar o Backend
```bash
cd backend
npm install
cp ../.env.example .env # ajuste o banco, ADMIN_EMAIL e ADMIN_PASSWORD
npx prisma migrate deploy
npm run prisma:seed
npm run dev
```
O servidor backend iniciará em `http://localhost:3001`.

### 2. Configurar o Frontend
```bash
cd ../frontend
npm install
npm run dev
```
O painel administrativo abrirá em `http://localhost:3000`.

**Acesso ao painel:** o primeiro administrador é criado com `ADMIN_EMAIL` e `ADMIN_PASSWORD` do `.env`. Não existe senha padrão.

**Modo demonstração:** para mostrar dados fictícios e os botões de simulação, use `DEMO_MODE=true` no backend e `NEXT_PUBLIC_DEMO_MODE=true` no build do frontend. Nunca ligue com clientes reais.

---

## 🌐 Deploy em Produção (VPS Ubuntu)

### 1. Conectar via SSH na sua VPS
```bash
ssh root@seu-ip-vps
```

### 2. Clonar o repositório
```bash
git clone <URL_DO_REPOSITORIO> vidracaria-whatsapp
cd vidracaria-whatsapp
```

### 3. Configurar Variáveis de Ambiente
```bash
cp .env.example .env
nano .env
```
Preencha seu domínio (ex: `painel.vidracariamodelo.com.br`), as senhas, o primeiro acesso (`ADMIN_EMAIL` e `ADMIN_PASSWORD`) e a chave de IA (`GEMINI_API_KEY`). O WhatsApp do proprietário é definido no painel, em Configurações.

### 4. Executar Provisionamento Automático
```bash
chmod +x scripts/*.sh
./scripts/setup.sh
```
O script instalará o Docker, configurará o firewall UFW e subirá todos os serviços com HTTPS automático via Caddy.

---

## 💾 Backups e Restauração

- **Executar Backup Manual:**
  ```bash
  ./scripts/backup.sh
  ```
- **Restaurar Backup:**
  ```bash
  ./scripts/restore.sh backups/db_backup_XXXXXXXX.sql.gz backups/uploads_backup_XXXXXXXX.tar.gz
  ```
- **Backup Automático Diário via Cron:**
  ```bash
  crontab -e
  # Adicionar linha para rodar às 03:00 da manhã:
  0 3 * * * cd /caminho/do/projeto && ./scripts/backup.sh >> /var/log/vidrobot_backup.log 2>&1
  ```

---

## 📋 Fluxo da Máquina de Estados (FSM)

```mermaid
graph TD
    NOVO[1. NOVO] -->|Saudação & Identificação| EM_TRIAGEM[2. EM_TRIAGEM]
    EM_TRIAGEM -->|Falta medidas/projeto| AGUARDANDO_INFORMACOES[3. AGUARDANDO_INFORMACOES]
    EM_TRIAGEM -->|Cliente enviará planta| AGUARDANDO_ARQUIVO[4. AGUARDANDO_ARQUIVO]
    EM_TRIAGEM -->|Necessita medição presencial| AGUARDANDO_AGENDAMENTO[5. AGUARDANDO_AGENDAMENTO]
    AGUARDANDO_AGENDAMENTO -->|Data confirmada| VISITA_AGENDADA[6. VISITA_AGENDADA]
    VISITA_AGENDADA -->|Dados consolidados| AGUARDANDO_ORCAMENTO[7. AGUARDANDO_ORCAMENTO]
    EM_TRIAGEM -->|Dúvida fora do padrão| TRANSFERIDO_HUMANO[8. TRANSFERIDO_HUMANO]
    AGUARDANDO_ORCAMENTO -->|Encaminhado ao proprietário| FINALIZADO[9. FINALIZADO]
```

---

Desenvolvido para máxima eficiência comercial e escalabilidade.
