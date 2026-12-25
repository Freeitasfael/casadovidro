import { ConversationState, Conversation, Message } from '@prisma/client';
import prisma from '../config/database';
import { logger } from '../utils/logger';
import { isValidTransition, shouldAIRespond, AI_INACTIVE_STATES } from './states';
import { createAIProvider, ChatMessage } from '../services/ai.service';
import { createWhatsAppProvider } from '../services/whatsapp.service';
import { notificationService } from '../services/notification.service';
import { continueScheduling, wantsVisit } from './visit-scheduling';

interface ProcessResult {
  response?: string;
  newState?: ConversationState;
  aiEnabled?: boolean;
  collectedData?: Record<string, any>;
  shouldNotify?: boolean;
  notificationType?: string;
  notificationReason?: string;
}

const VISIT_INTRO = 'Claro! Vamos agendar sua visita técnica. 😊';

export class ConversationMachine {
  
  async processIncomingMessage(
    conversationId: string, 
    messageContent: string,
    messageType: string = 'TEXT',
    hasMedia: boolean = false
  ): Promise<ProcessResult> {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
      include: {
        client: true,
        messages: {
          orderBy: { timestamp: 'desc' },
          take: 20,
        },
        quoteRequests: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
    });

    if (!conversation) {
      logger.error(`Conversation not found: ${conversationId}`);
      return {};
    }

    // Check if AI should respond
    if (!shouldAIRespond(conversation.state, conversation.aiEnabled)) {
      logger.info(`AI not active for conversation ${conversationId} (state: ${conversation.state}, ai: ${conversation.aiEnabled})`);
      return {};
    }

    // Get company settings for AI configuration
    const settings = await prisma.companySettings.findFirst();
    if (!settings) {
      logger.error('Company settings not found');
      return {};
    }

    // Create AI provider
    const aiProvider = createAIProvider(
      settings.aiProvider,
      settings.aiApiKey || undefined,
      settings.aiModel
    );

    // Process based on current state
    switch (conversation.state) {
      case ConversationState.NOVO:
        return this.handleNovoState(conversation, messageContent, aiProvider, settings);
      
      case ConversationState.EM_TRIAGEM:
        return this.handleTriagemState(conversation, messageContent, messageType, hasMedia, aiProvider, settings);
      
      case ConversationState.AGUARDANDO_INFORMACOES:
        return this.handleAguardandoInfoState(conversation, messageContent, messageType, hasMedia, aiProvider, settings);
      
      case ConversationState.AGUARDANDO_ARQUIVO:
        return this.handleAguardandoArquivoState(conversation, messageContent, messageType, hasMedia, aiProvider, settings);
      
      case ConversationState.AGUARDANDO_AGENDAMENTO:
        return this.handleAguardandoAgendamentoState(conversation, messageContent, messageType, hasMedia, aiProvider, settings);
      
      default:
        return {};
    }
  }

  private async handleNovoState(
    conversation: any,
    messageContent: string,
    aiProvider: any,
    settings: any
  ): Promise<ProcessResult> {
    const companyName = settings.companyName || 'nossa empresa';
    
    // Analyze intent of first message
    const intent = await aiProvider.analyzeIntent(messageContent);
    
    // Build collected data
    const collectedData: Record<string, any> = {
      ...(conversation.collectedData as Record<string, any>),
    };

    // Extract name if provided
    if (intent.entities?.nome) {
      collectedData.nome = intent.entities.nome;
      await prisma.client.update({
        where: { id: conversation.clientId },
        data: { name: intent.entities.nome },
      });
    }

    // Check if client mentioned old quote
    if (intent.intent === 'orcamento_antigo') {
      return this.handleOldQuote(conversation, collectedData, companyName, aiProvider, settings);
    }

    // Check if client wants human
    if (intent.intent === 'atendimento_humano') {
      return this.transferToHuman(conversation, 'Cliente solicitou atendimento humano');
    }

    // Extract service type if mentioned
    if (intent.entities?.servico || intent.entities?.tipo_produto) {
      collectedData.servico = intent.entities.servico || intent.entities.tipo_produto;
    }

    // Generate welcome + contextual response
    const systemPrompt = this.buildSystemPrompt(settings, collectedData);
    const chatHistory = this.buildChatHistory(conversation.messages);
    const visitRequested = wantsVisit(conversation, messageContent, intent);
    
    let response = '';
    
    if (visitRequested) {
      // The scheduling flow below writes the reply
    } else if (intent.intent === 'saudacao' || intent.confidence < 0.6) {
      // Simple greeting - send welcome
      response = `Olá! 👋 Seja bem-vindo(a) à ${companyName}!\n\nSerá um prazer atender você.\n\nVocê gostaria de solicitar um orçamento novo ou falar sobre um orçamento que já foi realizado?`;
    } else {
      // Client already mentioned what they want
      chatHistory.push({ role: 'user', content: messageContent });
      response = await aiProvider.generateResponse(systemPrompt, chatHistory);
    }

    // Create quote request
    await prisma.quoteRequest.create({
      data: {
        conversationId: conversation.id,
        clientId: conversation.clientId,
        serviceType: collectedData.servico || null,
        isNewQuote: true,
        collectedInfo: collectedData,
      },
    });

    if (visitRequested) {
      return this.startScheduling(
        conversation, messageContent, intent, collectedData, aiProvider, settings,
        `Olá! 👋 Seja bem-vindo(a) à ${companyName}!\n\n${VISIT_INTRO}`
      );
    }

    return {
      response,
      newState: ConversationState.EM_TRIAGEM,
      collectedData,
    };
  }

  private async handleTriagemState(
    conversation: any,
    messageContent: string,
    messageType: string,
    hasMedia: boolean,
    aiProvider: any,
    settings: any
  ): Promise<ProcessResult> {
    const collectedData: Record<string, any> = {
      ...(conversation.collectedData as Record<string, any>),
    };

    // Analyze intent
    const intent = await aiProvider.analyzeIntent(messageContent, this.intentContext(conversation, collectedData));

    // Check for old quote intent
    if (intent.intent === 'orcamento_antigo') {
      return this.handleOldQuote(conversation, collectedData, settings.companyName, aiProvider, settings);
    }

    // Check for human request
    if (intent.intent === 'atendimento_humano') {
      return this.transferToHuman(conversation, 'Cliente solicitou atendimento humano');
    }

    // Update collected data from intent entities
    this.mergeEntities(collectedData, intent.entities);

    // Update client name if found
    if (intent.entities?.nome && !conversation.client.name) {
      await prisma.client.update({
        where: { id: conversation.clientId },
        data: { name: intent.entities.nome },
      });
    }

    // Check if this is a file/document
    if (hasMedia && (messageType === 'DOCUMENT' || messageType === 'IMAGE')) {
      collectedData.has_arquivo = true;
      
      // If we were waiting for a file, process it
      const quoteRequest = conversation.quoteRequests[0];
      if (quoteRequest) {
        await prisma.quoteRequest.update({
          where: { id: quoteRequest.id },
          data: {
            hasFrameSchedule: messageType === 'DOCUMENT' ? true : quoteRequest.hasFrameSchedule,
            collectedInfo: collectedData,
          },
        });
      }
    }

    // Determine service type and next steps
    const servico = collectedData.servico || intent.entities?.servico || intent.entities?.tipo_produto;
    if (servico) {
      collectedData.servico = servico;
    }

    if (!hasMedia && wantsVisit(conversation, messageContent, intent)) {
      return this.startScheduling(conversation, messageContent, intent, collectedData, aiProvider, settings, VISIT_INTRO);
    }

    // Build AI response
    const systemPrompt = this.buildSystemPrompt(settings, collectedData);
    const chatHistory = this.buildChatHistory(conversation.messages);
    chatHistory.push({ role: 'user', content: messageContent });

    const response = await aiProvider.generateResponse(systemPrompt, chatHistory);

    // Determine if we have enough info to determine next state
    let newState: ConversationState = ConversationState.EM_TRIAGEM;

    // Check if we need to ask about project/measurements
    if (servico && !collectedData.asked_about_project) {
      newState = ConversationState.AGUARDANDO_INFORMACOES;
      collectedData.asked_about_project = true;
    }

    // Update quote request
    const quoteRequest = conversation.quoteRequests[0];
    if (quoteRequest) {
      await prisma.quoteRequest.update({
        where: { id: quoteRequest.id },
        data: {
          serviceType: servico || quoteRequest.serviceType,
          collectedInfo: collectedData,
        },
      });
    }

    return {
      response,
      newState,
      collectedData,
    };
  }

  private async handleAguardandoInfoState(
    conversation: any,
    messageContent: string,
    messageType: string,
    hasMedia: boolean,
    aiProvider: any,
    settings: any
  ): Promise<ProcessResult> {
    const collectedData: Record<string, any> = {
      ...(conversation.collectedData as Record<string, any>),
    };

    const intent = await aiProvider.analyzeIntent(messageContent, this.intentContext(conversation, collectedData));

    // Check for human request
    if (intent.intent === 'atendimento_humano') {
      return this.transferToHuman(conversation, 'Cliente solicitou atendimento humano');
    }

    // Merge new entities
    this.mergeEntities(collectedData, intent.entities);

    // Check if client sent a file (project/quadro de esquadrias)
    if (hasMedia && (messageType === 'DOCUMENT' || messageType === 'IMAGE')) {
      collectedData.arquivo_recebido = true;
      
      const quoteRequest = conversation.quoteRequests[0];
      if (quoteRequest) {
        await prisma.quoteRequest.update({
          where: { id: quoteRequest.id },
          data: {
            hasFrameSchedule: true,
            collectedInfo: collectedData,
            status: 'AGUARDANDO_ORCAMENTO',
          },
        });
      }

      // File received - transfer to owner
      const response = `Recebemos seu arquivo! ✅\n\nVou encaminhar as informações ao nosso responsável, que fará a análise e retornará com seu orçamento.\n\nMuito obrigado pelo contato!`;
      
      return {
        response,
        newState: ConversationState.AGUARDANDO_ORCAMENTO,
        aiEnabled: false,
        collectedData,
        shouldNotify: true,
        notificationType: 'file_received',
      };
    }

    if (wantsVisit(conversation, messageContent, intent)) {
      return this.startScheduling(conversation, messageContent, intent, collectedData, aiProvider, settings, VISIT_INTRO);
    }

    // Check if client has project/quadro
    const hasProject = intent.entities?.tem_projeto || collectedData.tem_projeto;
    const hasQuadro = intent.entities?.tem_quadro || collectedData.tem_quadro;
    const hasMedidas = intent.entities?.tem_medidas || collectedData.tem_medidas;

    if (hasProject !== undefined) collectedData.tem_projeto = hasProject;
    if (hasQuadro !== undefined) collectedData.tem_quadro = hasQuadro;
    if (hasMedidas !== undefined) collectedData.tem_medidas = hasMedidas;

    // Decision tree
    let newState: ConversationState = ConversationState.AGUARDANDO_INFORMACOES;
    let response: string;

    if (hasQuadro === true || hasProject === true) {
      // Ask for the document
      newState = ConversationState.AGUARDANDO_ARQUIVO;
      const systemPrompt = this.buildSystemPrompt(settings, collectedData);
      const chatHistory = this.buildChatHistory(conversation.messages);
      chatHistory.push({ role: 'user', content: messageContent });
      response = await aiProvider.generateResponse(systemPrompt, chatHistory);
    } else if (hasMedidas === true || intent.entities?.medidas) {
      // Has measurements - can proceed
      if (intent.entities?.medidas) collectedData.medidas = intent.entities.medidas;
      
      // Check if we have enough to forward to owner
      if (collectedData.servico && (collectedData.medidas || collectedData.nome)) {
        // Enough info - forward to owner
        const quoteRequest = conversation.quoteRequests[0];
        if (quoteRequest) {
          await prisma.quoteRequest.update({
            where: { id: quoteRequest.id },
            data: {
              hasMeasurements: true,
              needsVisit: false,
              collectedInfo: collectedData,
              status: 'AGUARDANDO_ORCAMENTO',
            },
          });
        }
        
        response = `Perfeito! Com essas informações, nosso responsável poderá avaliar e preparar seu orçamento. Vou encaminhar tudo para ele, e nossa equipe retornará com você. 😊`;
        newState = ConversationState.AGUARDANDO_ORCAMENTO;
        
        return {
          response,
          newState,
          aiEnabled: false,
          collectedData,
          shouldNotify: true,
          notificationType: 'new_quote',
        };
      } else {
        // Need more info
        const systemPrompt = this.buildSystemPrompt(settings, collectedData);
        const chatHistory = this.buildChatHistory(conversation.messages);
        chatHistory.push({ role: 'user', content: messageContent });
        response = await aiProvider.generateResponse(systemPrompt, chatHistory);
      }
    } else if (hasProject === false && hasQuadro === false && hasMedidas === false) {
      // No project, no quadro, no measurements - need visit
      return this.startScheduling(
        conversation, messageContent, intent, collectedData, aiProvider, settings,
        'Sem problemas! Nesse caso, podemos agendar uma visita para avaliar o local e tirar as medidas para o orçamento.'
      );
    } else {
      // Continue collecting info
      const systemPrompt = this.buildSystemPrompt(settings, collectedData);
      const chatHistory = this.buildChatHistory(conversation.messages);
      chatHistory.push({ role: 'user', content: messageContent });
      response = await aiProvider.generateResponse(systemPrompt, chatHistory);
    }

    // Update quote
    const quoteRequest = conversation.quoteRequests[0];
    if (quoteRequest) {
      await prisma.quoteRequest.update({
        where: { id: quoteRequest.id },
        data: { collectedInfo: collectedData },
      });
    }

    return {
      response,
      newState,
      collectedData,
    };
  }

  private async handleAguardandoArquivoState(
    conversation: any,
    messageContent: string,
    messageType: string,
    hasMedia: boolean,
    aiProvider: any,
    settings: any
  ): Promise<ProcessResult> {
    const collectedData: Record<string, any> = {
      ...(conversation.collectedData as Record<string, any>),
    };

    // Check for human request
    const intent = await aiProvider.analyzeIntent(messageContent, this.intentContext(conversation, collectedData));
    if (intent.intent === 'atendimento_humano') {
      return this.transferToHuman(conversation, 'Cliente solicitou atendimento humano');
    }

    if (hasMedia && (messageType === 'DOCUMENT' || messageType === 'IMAGE')) {
      // File received!
      collectedData.arquivo_recebido = true;
      
      const quoteRequest = conversation.quoteRequests[0];
      if (quoteRequest) {
        await prisma.quoteRequest.update({
          where: { id: quoteRequest.id },
          data: {
            hasFrameSchedule: true,
            collectedInfo: collectedData,
            status: 'AGUARDANDO_ORCAMENTO',
          },
        });
      }

      const response = `Recebemos seu arquivo! ✅\n\nVou encaminhar as informações ao nosso responsável, que fará a análise e retornará com seu orçamento.\n\nMuito obrigado pelo contato!`;
      
      return {
        response,
        newState: ConversationState.AGUARDANDO_ORCAMENTO,
        aiEnabled: false,
        collectedData,
        shouldNotify: true,
        notificationType: 'file_received',
      };
    }

    if (wantsVisit(conversation, messageContent, intent)) {
      return this.startScheduling(conversation, messageContent, intent, collectedData, aiProvider, settings, VISIT_INTRO);
    }

    // No file - remind or handle
    const systemPrompt = this.buildSystemPrompt(settings, collectedData);
    const chatHistory = this.buildChatHistory(conversation.messages);
    chatHistory.push({ role: 'user', content: messageContent });
    const response = await aiProvider.generateResponse(systemPrompt, chatHistory);

    return {
      response,
      collectedData,
    };
  }

  /** O cliente quer uma visita: a partir daqui quem conduz é o fluxo de agendamento. */
  private async startScheduling(
    conversation: any,
    messageContent: string,
    intent: any,
    collectedData: Record<string, any>,
    aiProvider: any,
    settings: any,
    intro: string
  ): Promise<ProcessResult> {
    const quoteRequest = conversation.quoteRequests[0];
    if (quoteRequest) {
      await prisma.quoteRequest.update({
        where: { id: quoteRequest.id },
        data: { needsVisit: true, collectedInfo: collectedData, status: 'AGUARDANDO_VISITA' },
      });
    }
    return this.schedule(conversation, messageContent, intent, collectedData, aiProvider, settings, intro);
  }

  private async schedule(
    conversation: any,
    messageContent: string,
    intent: any,
    collectedData: Record<string, any>,
    aiProvider: any,
    settings: any,
    intro?: string
  ): Promise<ProcessResult> {
    const { needsHuman, ...result } = await continueScheduling({
      conversation,
      text: messageContent,
      intent,
      collectedData,
      settings,
      intro,
      answerQuestion: () => {
        const chatHistory = this.buildChatHistory(conversation.messages);
        chatHistory.push({ role: 'user', content: messageContent });
        return aiProvider.generateResponse(this.buildSystemPrompt(settings, collectedData), chatHistory);
      },
    });
    return needsHuman
      ? { ...result, shouldNotify: true, notificationType: 'ai_help', notificationReason: 'Combinar a visita técnica com o cliente' }
      : result;
  }

  private async handleAguardandoAgendamentoState(
    conversation: any,
    messageContent: string,
    messageType: string,
    hasMedia: boolean,
    aiProvider: any,
    settings: any
  ): Promise<ProcessResult> {
    const collectedData: Record<string, any> = {
      ...(conversation.collectedData as Record<string, any>),
    };

    if (hasMedia && (messageType === 'DOCUMENT' || messageType === 'IMAGE')) {
      collectedData.arquivo_recebido = true;
      return {
        response: 'Recebi seu arquivo e já deixei junto do seu atendimento! ✅\n\nPodemos continuar com a visita: me responda a mensagem anterior, por favor.',
        collectedData,
      };
    }

    const intent = await aiProvider.analyzeIntent(messageContent, this.intentContext(conversation, collectedData));

    // Check for human request
    if (intent.intent === 'atendimento_humano') {
      return this.transferToHuman(conversation, 'Cliente solicitou atendimento humano');
    }

    if (intent.entities?.nome) {
      collectedData.nome = intent.entities.nome;
      conversation.client = await prisma.client.update({
        where: { id: conversation.clientId },
        data: { name: intent.entities.nome },
      });
    }

    const result = await this.schedule(conversation, messageContent, intent, collectedData, aiProvider, settings);

    // Update client address
    const { endereco, bairro, cidade } = result.collectedData || {};
    if (endereco && endereco !== collectedData.endereco) {
      await prisma.client.update({
        where: { id: conversation.clientId },
        data: { address: endereco, neighborhood: bairro || undefined, city: cidade || undefined },
      });
    }

    return result;
  }

  private async handleOldQuote(
    conversation: any,
    collectedData: Record<string, any>,
    companyName: string,
    aiProvider: any,
    settings: any
  ): Promise<ProcessResult> {
    // Create quote request for old quote
    await prisma.quoteRequest.create({
      data: {
        conversationId: conversation.id,
        clientId: conversation.clientId,
        isNewQuote: false,
        status: 'ENCAMINHADO',
        collectedInfo: collectedData,
      },
    });

    const response = `Perfeito! Vou encaminhar seu atendimento diretamente ao nosso responsável, que dará continuidade com você. 😊`;

    return {
      response,
      newState: ConversationState.TRANSFERIDO_HUMANO,
      aiEnabled: false,
      collectedData,
      shouldNotify: true,
      notificationType: 'old_quote',
    };
  }

  private async transferToHuman(
    conversation: any,
    reason: string
  ): Promise<ProcessResult> {
    const response = `Entendido! Vou transferir seu atendimento para nosso responsável. Ele entrará em contato com você em breve. 😊`;

    return {
      response,
      newState: ConversationState.TRANSFERIDO_HUMANO,
      aiEnabled: false,
      shouldNotify: true,
      notificationType: 'ai_help',
    };
  }

  async transitionState(
    conversationId: string,
    newState: ConversationState,
    trigger: string = 'system',
    metadata: Record<string, any> = {}
  ): Promise<boolean> {
    const conversation = await prisma.conversation.findUnique({
      where: { id: conversationId },
    });

    if (!conversation) return false;

    if (!isValidTransition(conversation.state, newState)) {
      logger.warn(`Invalid state transition: ${conversation.state} -> ${newState} for conversation ${conversationId}`);
      return false;
    }

    // Record transition
    await prisma.stateTransition.create({
      data: {
        conversationId,
        fromState: conversation.state,
        toState: newState,
        trigger,
        metadata,
      },
    });

    // Update conversation
    const updateData: any = { state: newState };
    
    if (AI_INACTIVE_STATES.includes(newState)) {
      updateData.aiEnabled = false;
    }

    await prisma.conversation.update({
      where: { id: conversationId },
      data: updateData,
    });

    logger.info(`State transition: ${conversation.state} -> ${newState} (${trigger})`);
    return true;
  }

  private buildSystemPrompt(settings: any, collectedData: Record<string, any>): string {
    const companyName = settings.companyName || 'nossa empresa';
    const customPrompt = settings.aiSystemPrompt || '';
    
    const dataContext = Object.entries(collectedData)
      .filter(([k, v]) => v !== null && v !== undefined && !k.startsWith('asked_'))
      .map(([k, v]) => `- ${k}: ${v}`)
      .join('\n');

    return `Você é a assistente virtual da ${companyName}, especializada em atendimento inicial para serviços de vidros e esquadrias.

Sua comunicação deve ser:
- Educada, natural, profissional, acolhedora e objetiva
- Em português brasileiro
- Use emojis com moderação

Regras OBRIGATÓRIAS:
- Faça preferencialmente UMA pergunta por vez
- NÃO transforme a conversa em questionário excessivo
- Use as informações já fornecidas (listadas abaixo)
- NÃO repita perguntas que já foram respondidas
- Entenda mensagens informais
- NÃO invente preços, prazos ou condições comerciais
- NÃO realize cálculos financeiros
- NÃO prometa prazos sem informação autorizada
- NÃO invente dados da empresa
- NÃO combine dia ou horário de visita e NUNCA diga que uma visita está marcada: o sistema cuida disso depois que o cliente aceitar a visita
- Se o cliente solicitar uma pessoa, respeite IMEDIATAMENTE
- Quando houver dúvida técnica, indique que o responsável poderá esclarecer

Fluxo de atendimento:
1. Identificar se é orçamento novo ou antigo
2. Para orçamento novo: coletar tipo de serviço, verificar se tem projeto/quadro/medidas
3. Se tem quadro de esquadrias: solicitar envio do documento
4. Se tem medidas suficientes: registrar e encaminhar ao responsável
5. Se não tem medidas nem projeto: perguntar se deseja agendar uma visita técnica
6. Para Blindex/box: perguntar tipo, dimensões, quantidade
7. Para orçamento antigo: solicitar nome e encaminhar ao responsável

Serviços comuns: esquadrias de alumínio, janelas, portas, portas de correr, vidros, box de banheiro, Blindex, fachadas, guarda-corpos.

Dados já coletados do cliente:
${dataContext || 'Nenhum dado coletado ainda.'}

${customPrompt}

IMPORTANTE: Sua função é apenas triagem. Colete informações e encaminhe ao responsável. Não faça orçamentos.`;
  }

  private buildChatHistory(messages: Message[]): ChatMessage[] {
    return messages
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime())
      .slice(-10) // Last 10 messages for context
      .map(m => ({
        role: m.direction === 'INCOMING' ? 'user' as const : 'assistant' as const,
        content: m.content || '[Arquivo/Mídia enviado]',
      }));
  }

  private mergeEntities(collectedData: Record<string, any>, entities: Record<string, any>) {
    if (!entities) return;
    
    for (const [key, value] of Object.entries(entities)) {
      if (value !== null && value !== undefined) {
        // Don't overwrite existing values with null
        collectedData[key] = value;
      }
    }
  }

  /** A última mensagem enviada dá sentido a respostas curtas como "sim" ou "pode ser". */
  private intentContext(conversation: any, collectedData: Record<string, any>): string {
    const last = this.buildChatHistory(conversation.messages).filter((m) => m.role === 'assistant').pop();
    const summary = this.summarizeCollectedData(collectedData);
    return last ? `${summary}\nÚltima mensagem que enviamos ao cliente: "${last.content}"` : summary;
  }

  private summarizeCollectedData(data: Record<string, any>): string {
    const entries = Object.entries(data)
      .filter(([k, v]) => v !== null && v !== undefined && !k.startsWith('asked_'))
      .map(([k, v]) => `${k}: ${v}`);
    
    return entries.length > 0 
      ? `Informações coletadas: ${entries.join(', ')}` 
      : 'Nenhuma informação coletada ainda';
  }
}

export const conversationMachine = new ConversationMachine();
