import { logger } from '../utils/logger';
import prisma from '../config/database';

// Alias mantido pelo Google: aponta sempre para o Flash atual (o 2.0 foi desligado em jun/2026)
const DEFAULT_GEMINI_MODEL = 'gemini-flash-latest';

// AI Provider Interface
export interface AIProvider {
  generateResponse(systemPrompt: string, messages: ChatMessage[], temperature?: number): Promise<string>;
  analyzeIntent(text: string, context?: string): Promise<IntentAnalysis>;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface IntentAnalysis {
  intent: string;
  confidence: number;
  entities: Record<string, any>;
  suggestedState?: string;
}

// Gemini Implementation
export class GeminiProvider implements AIProvider {
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model: string = DEFAULT_GEMINI_MODEL) {
    this.apiKey = apiKey;
    this.model = model;
  }

  async generateResponse(systemPrompt: string, messages: ChatMessage[], temperature: number = 0.7): Promise<string> {
    const startTime = Date.now();
    
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${this.model}:generateContent`;
      
      // Build contents array from messages
      const contents = messages
        .filter(m => m.role !== 'system')
        .map(m => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: m.content }],
        }));

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': this.apiKey },
        signal: AbortSignal.timeout(45000),
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: systemPrompt }],
          },
          contents,
          generationConfig: {
            temperature,
            maxOutputTokens: 4096,
            topP: 0.95,
          },
        }),
      });

      const data: any = await response.json();
      const duration = Date.now() - startTime;

      if (response.ok) await this.logIntegration('generateResponse', 'success', duration);

      if (data.candidates?.[0]?.content?.parts?.[0]?.text) {
        return data.candidates[0].content.parts[0].text;
      }

      throw new Error(`Gemini API: ${data.error?.message || 'resposta em formato inesperado'}`);
    } catch (error: any) {
      const duration = Date.now() - startTime;
      await this.logIntegration('generateResponse', 'error', duration, error.message);
      throw error;
    }
  }

  async analyzeIntent(text: string, context?: string): Promise<IntentAnalysis> {
    const prompt = `Analise a seguinte mensagem de um cliente de uma vidraçaria/esquadrias e retorne APENAS um JSON válido (sem markdown) com a seguinte estrutura:
{
  "intent": "string - uma das opções: orcamento_novo, orcamento_antigo, informacao, agendamento, atendimento_humano, saudacao, agradecimento, outro",
  "confidence": "number - confiança de 0 a 1",
  "entities": {
    "nome": "string ou null",
    "servico": "string ou null - tipo de serviço mencionado",
    "tem_projeto": "boolean ou null",
    "tem_quadro": "boolean ou null",
    "tem_medidas": "boolean ou null",
    "medidas": "string ou null - medidas mencionadas",
    "endereco": "string ou null",
    "bairro": "string ou null",
    "cidade": "string ou null",
    "quantidade": "number ou null",
    "tipo_produto": "string ou null - box, janela, porta, etc",
    "detalhes_adicionais": "string ou null"
  }
}

${context ? `Contexto da conversa: ${context}` : ''}

Mensagem do cliente: "${text}"`;

    const response = await this.generateResponse(
      'Você é um analisador de intenções especializado. Responda APENAS com JSON válido.',
      [{ role: 'user', content: prompt }],
      0.3
    );

    try {
      // Try to extract JSON from the response
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('No JSON found in response');
    } catch (error) {
      logger.warn('Failed to parse AI intent analysis, using defaults');
      return {
        intent: 'outro',
        confidence: 0.3,
        entities: {},
      };
    }
  }

  private async logIntegration(action: string, status: string, duration: number, errorMessage?: string) {
    await prisma.integrationLog.create({
      data: {
        service: 'ai',
        action,
        status,
        duration,
        errorMessage,
      },
    }).catch(err => logger.error('Failed to log AI integration:', err));
  }
}

// OpenAI Implementation
export class OpenAIProvider implements AIProvider {
  private apiKey: string;
  private model: string;

  constructor(apiKey: string, model: string = 'gpt-4o-mini') {
    this.apiKey = apiKey;
    this.model = model;
  }

  async generateResponse(systemPrompt: string, messages: ChatMessage[], temperature: number = 0.7): Promise<string> {
    const startTime = Date.now();
    
    try {
      const allMessages = [
        { role: 'system' as const, content: systemPrompt },
        ...messages,
      ];

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
        },
        signal: AbortSignal.timeout(45000),
        body: JSON.stringify({
          model: this.model,
          messages: allMessages,
          temperature,
          max_tokens: 1024,
        }),
      });

      const data: any = await response.json();
      const duration = Date.now() - startTime;

      if (response.ok) await this.logIntegration('generateResponse', 'success', duration);

      if (data.choices?.[0]?.message?.content) {
        return data.choices[0].message.content;
      }

      throw new Error(`OpenAI API: ${data.error?.message || 'resposta em formato inesperado'}`);
    } catch (error: any) {
      const duration = Date.now() - startTime;
      await this.logIntegration('generateResponse', 'error', duration, error.message);
      throw error;
    }
  }

  async analyzeIntent(text: string, context?: string): Promise<IntentAnalysis> {
    const prompt = `Analise a seguinte mensagem de um cliente de uma vidraçaria/esquadrias e retorne APENAS um JSON válido (sem markdown) com a seguinte estrutura:
{
  "intent": "string - uma das opções: orcamento_novo, orcamento_antigo, informacao, agendamento, atendimento_humano, saudacao, agradecimento, outro",
  "confidence": "number - confiança de 0 a 1",
  "entities": {
    "nome": "string ou null",
    "servico": "string ou null - tipo de serviço mencionado",
    "tem_projeto": "boolean ou null",
    "tem_quadro": "boolean ou null",
    "tem_medidas": "boolean ou null",
    "medidas": "string ou null - medidas mencionadas",
    "endereco": "string ou null",
    "bairro": "string ou null",
    "cidade": "string ou null",
    "quantidade": "number ou null",
    "tipo_produto": "string ou null - box, janela, porta, etc",
    "detalhes_adicionais": "string ou null"
  }
}

${context ? `Contexto da conversa: ${context}` : ''}

Mensagem do cliente: "${text}"`;

    const response = await this.generateResponse(
      'Você é um analisador de intenções especializado em identificar solicitações de clientes de vidraçarias. Responda APENAS com JSON válido.',
      [{ role: 'user', content: prompt }],
      0.3
    );

    try {
      const jsonMatch = response.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      throw new Error('No JSON found in response');
    } catch (error) {
      logger.warn('Failed to parse AI intent analysis, using defaults');
      return {
        intent: 'outro',
        confidence: 0.3,
        entities: {},
      };
    }
  }

  private async logIntegration(action: string, status: string, duration: number, errorMessage?: string) {
    await prisma.integrationLog.create({
      data: {
        service: 'ai',
        action,
        status,
        duration,
        errorMessage,
      },
    }).catch(err => logger.error('Failed to log AI integration:', err));
  }
}

// Mock AI Provider for development
export class MockAIProvider implements AIProvider {
  async generateResponse(systemPrompt: string, messages: ChatMessage[], temperature?: number): Promise<string> {
    const lastMessage = messages[messages.length - 1]?.content || '';
    logger.info(`[MOCK AI] Processing: ${lastMessage.substring(0, 50)}...`);
    
    // Simple pattern matching for development
    const lower = lastMessage.toLowerCase();
    
    if (lower.includes('orçamento') && (lower.includes('antigo') || lower.includes('já fiz') || lower.includes('meu pedido'))) {
      return 'Perfeito! Vou encaminhar seu atendimento diretamente ao nosso responsável, que dará continuidade com você. 😊';
    }
    
    if (lower.includes('olá') || lower.includes('oi') || lower.includes('bom dia') || lower.includes('boa tarde')) {
      return 'Olá! 👋 Seja bem-vindo(a)! Será um prazer atender você. Você gostaria de solicitar um orçamento novo ou falar sobre um orçamento que já foi realizado?';
    }
    
    if (lower.includes('box') || lower.includes('blindex') || lower.includes('vidro temperado')) {
      return 'Ótimo! Para o box/Blindex, preciso de algumas informações. Qual seria a largura e altura aproximada do vão? E seria um box de canto ou frontal?';
    }
    
    if (lower.includes('esquadria') || lower.includes('janela') || lower.includes('porta')) {
      return 'Excelente! Para as esquadrias, você já possui um projeto, quadro de esquadrias ou as medidas do que deseja instalar?';
    }
    
    return 'Obrigado pela informação! Vou registrar esses dados e encaminhar ao nosso responsável para dar continuidade ao seu orçamento. 😊';
  }

  async analyzeIntent(text: string, context?: string): Promise<IntentAnalysis> {
    const lower = text.toLowerCase();
    
    if (lower.includes('já fiz') || lower.includes('orçamento antigo') || lower.includes('meu pedido')) {
      return { intent: 'orcamento_antigo', confidence: 0.9, entities: {} };
    }
    if (lower.includes('orçamento') || lower.includes('quero') || lower.includes('preciso')) {
      return { intent: 'orcamento_novo', confidence: 0.8, entities: {} };
    }
    if (lower.includes('pessoa') || lower.includes('humano') || lower.includes('atendente')) {
      return { intent: 'atendimento_humano', confidence: 0.95, entities: {} };
    }
    if (lower.includes('olá') || lower.includes('oi') || lower.includes('bom dia')) {
      return { intent: 'saudacao', confidence: 0.9, entities: {} };
    }
    
    return { intent: 'orcamento_novo', confidence: 0.5, entities: {} };
  }
}

// Resilient wrapper that falls back to MockAIProvider if the real AI throws
class ResilientAIProvider implements AIProvider {
  constructor(private primary: AIProvider, private fallback: MockAIProvider = new MockAIProvider()) {}

  async generateResponse(systemPrompt: string, messages: ChatMessage[], temperature?: number): Promise<string> {
    try {
      return await this.primary.generateResponse(systemPrompt, messages, temperature);
    } catch (err: any) {
      logger.error('Primary AI provider failed, falling back to Mock AI:', err?.message || err);
      return await this.fallback.generateResponse(systemPrompt, messages, temperature);
    }
  }

  async analyzeIntent(text: string, context?: string): Promise<IntentAnalysis> {
    try {
      return await this.primary.analyzeIntent(text, context);
    } catch (err: any) {
      logger.error('Primary AI analyzeIntent failed, falling back to Mock AI:', err?.message || err);
      return await this.fallback.analyzeIntent(text, context);
    }
  }
}

// Factory
export function createAIProvider(provider?: string, apiKey?: string, model?: string): AIProvider {
  const resolvedProvider = provider || process.env.AI_PROVIDER || 'mock';
  const resolvedKey = apiKey || (resolvedProvider === 'gemini' ? process.env.GEMINI_API_KEY : process.env.OPENAI_API_KEY) || '';
  let resolvedModel = model || process.env.AI_MODEL || '';

  if (!resolvedKey || resolvedProvider === 'mock') {
    logger.warn('AI API key not configured, using mock provider');
    return new MockAIProvider();
  }

  switch (resolvedProvider) {
    case 'gemini': {
      if (!resolvedModel || resolvedModel.includes('gpt') || resolvedModel.startsWith('gemini-2.0')) {
        resolvedModel = DEFAULT_GEMINI_MODEL;
      }
      const p = new GeminiProvider(resolvedKey, resolvedModel);
      return new ResilientAIProvider(p);
    }
    case 'openai': {
      if (!resolvedModel || resolvedModel.includes('gemini')) {
        resolvedModel = 'gpt-4o-mini';
      }
      const p = new OpenAIProvider(resolvedKey, resolvedModel);
      return new ResilientAIProvider(p);
    }
    default:
      logger.warn(`Unknown AI provider: ${resolvedProvider}, using mock`);
      return new MockAIProvider();
  }
}

