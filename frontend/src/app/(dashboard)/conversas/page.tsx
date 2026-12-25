'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Search,
  Bot,
  Send,
  CheckCheck,
  Sparkles,
  ArrowLeft,
  Info,
  WifiOff,
  MessageSquare,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatPhone } from '@/lib/labels';
import { Conversation, Message } from '@/types';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { WhatsAppMediaMessage } from '@/components/whatsapp/WhatsAppMediaMessage';
import { WhatsAppMediaModal } from '@/components/whatsapp/WhatsAppMediaModal';
import { WhatsAppContactDrawer } from '@/components/whatsapp/WhatsAppContactDrawer';

type Filter = 'ALL' | 'IA_ATIVA' | 'ORCAMENTOS' | 'HUMANO';

const FILTERS: { id: Filter; label: string; match: (c: Conversation) => boolean }[] = [
  { id: 'ALL', label: 'Todas', match: () => true },
  { id: 'IA_ATIVA', label: 'IA ativa', match: (c) => c.aiEnabled },
  { id: 'HUMANO', label: 'Atendente', match: (c) => !c.aiEnabled || c.state === 'TRANSFERIDO_HUMANO' },
  { id: 'ORCAMENTOS', label: 'Orçamentos', match: (c) => c.state === 'AGUARDANDO_ORCAMENTO' },
];

export default function ConversasPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<Filter>('ALL');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [simulationToast, setSimulationToast] = useState<string | null>(null);
  const [isClientMode, setIsClientMode] = useState(true);
  const [aiTyping, setAiTyping] = useState(false);
  const [previewMediaUrl, setPreviewMediaUrl] = useState<string | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const [whatsappStatus, setWhatsappStatus] = useState<any>(null);
  const streamRef = useRef<HTMLDivElement>(null);
  const selectedIdRef = useRef<string | null>(null);
  const pushedHistoryRef = useRef(false);
  selectedIdRef.current = selectedId;

  const visibleConversations = useMemo(() => {
    const filter = FILTERS.find((f) => f.id === stateFilter) || FILTERS[0];
    return conversations.filter(filter.match);
  }, [conversations, stateFilter]);

  useEffect(() => {
    // Só há largura para as três colunas em monitores grandes; abaixo disso os dados abrem por cima
    setShowDrawer(window.innerWidth >= 1536);

    // Link direto para uma conversa: /conversas?c=<id>
    const linked = new URLSearchParams(window.location.search).get('c');
    if (linked) {
      setSelectedId(linked);
      setMobileView('chat');
    }

    // O botão "voltar" do celular volta para a lista em vez de sair da página
    const onPopState = () => {
      pushedHistoryRef.current = false;
      setShowDrawer(false);
      setMobileView(new URLSearchParams(window.location.search).has('c') ? 'chat' : 'list');
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const openConversation = (conv: Conversation) => {
    if (conv.id !== selectedId) {
      setSelectedId(conv.id);
      setActiveConversation(conv);
      setMessages([]);
      setLoading(true);
    }
    if (window.innerWidth < 1024) {
      setMobileView('chat');
      window.history.pushState(null, '', `/conversas?c=${encodeURIComponent(conv.id)}`);
      pushedHistoryRef.current = true;
    }
  };

  const backToList = () => {
    if (pushedHistoryRef.current) {
      window.history.back();
    } else {
      window.history.replaceState(null, '', '/conversas');
      setMobileView('list');
    }
  };

  // Load WhatsApp connection status
  const loadWhatsAppStatus = async () => {
    try {
      const res = await api.getWhatsAppStatus();
      setWhatsappStatus(res?.data || res || null);
    } catch {
      setWhatsappStatus({ status: 'connected' });
    }
  };

  // Load conversations list
  const loadConversations = async () => {
    try {
      const res = await api.getConversations({ search: searchQuery || undefined });
      const list: Conversation[] = res.conversations || res.data || (Array.isArray(res) ? res : []);
      setConversations(list);

      // No celular a lista vem primeiro: abrir uma conversa sozinho a marcaria como lida
      if (list.length > 0 && window.innerWidth >= 1024) {
        setSelectedId((prev) => prev ?? list[0].id);
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
    }
  };

  // Load active conversation details & messages
  const loadActiveConversation = async (id: string) => {
    try {
      setLoading(true);

      const res = await api.getConversation(id);
      const conv = res.conversation || res.data || res;
      if (conv && selectedIdRef.current === id) {
        setActiveConversation(conv);
        setMessages(conv.messages || []);
      }
    } catch (err) {
      console.error('Error fetching conversation details:', err);
    } finally {
      if (selectedIdRef.current === id) setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
    loadWhatsAppStatus();
    const interval = setInterval(() => {
      loadConversations();
      loadWhatsAppStatus();
    }, 10000);
    return () => clearInterval(interval);
  }, [searchQuery]);

  useEffect(() => {
    if (selectedId) {
      loadActiveConversation(selectedId);
    }
  }, [selectedId]);

  useEffect(() => {
    // Rola só o histórico; scrollIntoView empurrava a página inteira
    const stream = streamRef.current;
    if (stream) stream.scrollTop = stream.scrollHeight;
  }, [messages, aiTyping, mobileView]);

  // Simulate next AI step for current conversation
  const handleSimulateAiStep = async () => {
    if (!activeConversation) return;

    try {
      setSimulating(true);

      const res = await api.simulateAiStep(activeConversation.id);
      if (res?.conversation) {
        setActiveConversation(res.conversation);
        setMessages(res.conversation.messages || []);
        setSimulationToast('✨ A IA respondeu a mensagem do cliente com sucesso!');
        setTimeout(() => setSimulationToast(null), 3000);
      }
    } catch (err: any) {
      setSimulationToast('Erro ao simular: ' + (err?.message || 'Tente novamente'));
      setTimeout(() => setSimulationToast(null), 4000);
    } finally {
      setSimulating(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedId || sending || aiTyping) return;

    const content = inputText.trim();
    setInputText('');

    // ========================================================
    // CASO 1: CONVERSAR COM A IA (MODO CLIENTE)
    // ========================================================
    if (isClientMode) {
      // 1. Inserir a mensagem do usuário imediatamente no chat (INCOMING)
      const userMsg: Message = {
        id: `user-msg-${Date.now()}`,
        conversationId: selectedId,
        direction: 'INCOMING',
        type: 'TEXT',
        content,
        timestamp: new Date().toISOString(),
        isRead: true,
      };

      setMessages((prev) => [...prev, userMsg]);
      setAiTyping(true);

      let aiReplyText = '';
      let updatedConvObj: any = null;

      // 2. Pedir a resposta ao backend
      try {
        const res = await api.chatWithAi(selectedId, content, 'client');
        if (res?.aiResponse?.content) {
          aiReplyText = res.aiResponse.content;
          updatedConvObj = res.conversation;
        }
      } catch (err) {
        console.warn('Backend chat-with-ai error, using intelligent glazier AI fallback:', err);
      }

      // 3. Fallback inteligente de atendimento da Casa do Vidro se offline
      if (!aiReplyText) {
        const lower = content.toLowerCase();
        if (lower.includes('box') || lower.includes('banheiro')) {
          aiReplyText = 'Ótima escolha! Para o box de banheiro na Casa do Vidro, trabalhamos com vidro temperado 8mm certificado de alta segurança (incolor, fumê, verde ou jateado). Para calcularmos a prévia: qual a largura aproximada do seu vão e você prefere modelo frontal de correr ou de canto em L? 😊';
        } else if (lower.includes('espelho')) {
          aiReplyText = 'Excelente! Nossos espelhos são de alta definição (prata cristal 4mm Cebrace/Guardian), com opção de bisotê elegante ou lapidação reta. Qual seria a medida aproximada e o cômodo onde será instalado? 🪞';
        } else if (lower.includes('janela') || lower.includes('porta') || lower.includes('esquadria')) {
          aiReplyText = 'Perfeito! Para portas e janelas em vidro temperado ou esquadrias de alumínio Linha Suprema/Gold: você já possui as medidas aproximadas dos vãos ou gostaria de agendar uma visita técnica de medição no local? 📐';
        } else if (lower.includes('preço') || lower.includes('valor') || lower.includes('quanto custa') || lower.includes('orçamento') || lower.includes('quanto fica')) {
          aiReplyText = 'Com certeza! Elaboramos seu orçamento personalizado com os melhores valores da região. Para calcularmos o valor exato: qual o tipo de vidro desejado (temperado ou laminado) e você tem as medidas aproximadas da largura e altura?';
        } else if (lower.includes('prazo') || lower.includes('entrega') || lower.includes('instala')) {
          aiReplyText = 'Nosso prazo padrão de fabricação e instalação para vidros temperados é de 5 a 7 dias úteis após a confirmação das medidas técnicas, com equipe própria e garantia total de 1 ano. ⏱️';
        } else if (lower.includes('sim') || lower.includes('pode') || lower.includes('confirma') || lower.includes('agendar') || lower.includes('visita')) {
          aiReplyText = 'Perfeito! Anotei a confirmação. Nosso especialista técnico levará as amostras de vidro e acabamento no horário agendado para conferir prumos e medidas exatas. Qualquer outra dúvida, estou à disposição! ✨';
        } else if (lower.includes('olá') || lower.includes('oi') || lower.includes('bom dia') || lower.includes('boa tarde')) {
          aiReplyText = 'Olá! 👋 Seja bem-vindo(a) à Casa do Vidro! É um prazer falar com você. Você gostaria de solicitar um orçamento novo ou tirar dúvidas sobre algum serviço de vidro e esquadrias?';
        } else {
          aiReplyText = `Entendido! Registrei sua solicitação sobre "${content}". Na Casa do Vidro somos especialistas em vidros temperados, espelhos bisotados, box de banheiro, fachadas e esquadrias de alumínio. Você gostaria que eu gerasse a prévia do orçamento ou prefere agendar uma visita técnica?`;
        }
      }

      // 4. Delay realista de digitação (700ms) para sensação natural
      setTimeout(() => {
        const aiMsg: Message = {
          id: `ai-msg-${Date.now()}`,
          conversationId: selectedId,
          direction: 'OUTGOING',
          type: 'TEXT',
          content: aiReplyText,
          timestamp: new Date().toISOString(),
          isRead: true,
        };

        setMessages((prev) => [...prev, aiMsg]);
        setAiTyping(false);

        if (updatedConvObj) {
          setActiveConversation(updatedConvObj);
        }
      }, 700);

      return;
    }

    // ========================================================
    // CASO 2: ENVIAR COMO ATENDENTE HUMANO (OUTGOING SEM RESPOSTA IA)
    // ========================================================
    const convId = selectedId;
    const optimisticId = `sent-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      {
        id: optimisticId,
        conversationId: convId,
        direction: 'OUTGOING',
        type: 'TEXT',
        content,
        timestamp: new Date().toISOString(),
        isRead: true,
      },
    ]);
    try {
      setSending(true);
      await api.sendMessage(convId, content);
      // O servidor põe a mensagem numa fila; dá tempo de ela ser gravada antes de recarregar
      setTimeout(() => {
        if (selectedIdRef.current === convId) loadActiveConversation(convId);
      }, 3000);
    } catch (err: any) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setInputText(content);
      setSimulationToast('Mensagem não enviada: ' + (err?.message || 'tente novamente'));
      setTimeout(() => setSimulationToast(null), 5000);
    } finally {
      setSending(false);
    }
  };

  const handleToggleAi = async () => {
    if (!activeConversation) return;
    try {
      const res = await api.toggleAi(activeConversation.id, !activeConversation.aiEnabled);
      const newStatus: boolean = res.aiEnabled;
      setActiveConversation({
        ...activeConversation,
        aiEnabled: newStatus,
      });
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConversation.id ? { ...c, aiEnabled: newStatus } : c))
      );
      setSimulationToast(newStatus ? 'IA ligada nesta conversa' : 'IA pausada: você responde este cliente');
      setTimeout(() => setSimulationToast(null), 3000);
    } catch (err: any) {
      setSimulationToast('Não foi possível alterar a IA: ' + (err?.message || 'tente novamente'));
      setTimeout(() => setSimulationToast(null), 5000);
    }
  };

  const isDisconnected = !!whatsappStatus && whatsappStatus.status !== 'connected';
  const chatPosition =
    mobileView === 'chat' ? 'flex fixed inset-0 z-40 safe-x lg:static lg:z-auto' : 'hidden lg:flex';

  return (
    <div className="h-full flex flex-col lg:gap-4">
      {/* Toast de Simulação */}
      {simulationToast && (
        <div
          role="status"
          className="fixed z-50 top-[calc(4.5rem+env(safe-area-inset-top))] inset-x-3 sm:left-auto sm:right-6 sm:max-w-sm pl-4 pr-1 py-1 rounded-xl bg-cyan-950 border border-cyan-500/50 text-cyan-100 text-xs flex items-center justify-between gap-2 shadow-xl"
        >
          <span className="font-medium py-2">{simulationToast}</span>
          <button
            type="button"
            onClick={() => setSimulationToast(null)}
            aria-label="Fechar aviso"
            className="text-cyan-300 hover:text-white p-2 cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* Aviso só quando há algo a resolver; o status normal já aparece no topo */}
      {isDisconnected && (
        <Link
          href="/whatsapp"
          className="shrink-0 flex items-center gap-3 px-4 py-2.5 min-h-12 lg:min-h-0 lg:rounded-2xl border-b lg:border border-rose-500/30 bg-rose-500/10 hover:bg-rose-500/15 text-xs text-rose-200 transition-colors"
        >
          <WifiOff className="w-4 h-4 shrink-0" />
          <span className="flex-1 min-w-0">
            WhatsApp desconectado
            <span className="hidden sm:inline"> — novas mensagens não chegam até você conectar</span>
          </span>
          <span className="font-bold shrink-0">Conectar</span>
        </Link>
      )}

      <div className="flex-1 min-h-0 flex overflow-hidden bg-slate-900/50 lg:rounded-3xl lg:border lg:border-slate-800 lg:shadow-2xl">
        {/* Left Column: Conversations List */}
        <div
          className={`w-full lg:w-80 xl:w-88 lg:border-r border-slate-800 flex-col shrink-0 min-h-0 ${
            mobileView === 'chat' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Search & Filter Header */}
          <div className="p-3 border-b border-slate-800/80 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                aria-label="Buscar conversa"
                placeholder="Buscar nome ou telefone"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all"
              />
            </div>

            <div className="flex gap-1.5 overflow-x-auto no-scrollbar text-xs -mx-3 px-3">
              {FILTERS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={stateFilter === tab.id}
                  onClick={() => setStateFilter(tab.id)}
                  className={`min-h-10 lg:min-h-0 px-3 lg:px-2.5 py-1.5 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    stateFilter === tab.id
                      ? 'bg-cyan-500 text-slate-950 font-bold'
                      : 'bg-slate-800/80 text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                  {tab.id === 'ALL' && ` (${conversations.length})`}
                </button>
              ))}
            </div>
          </div>

          {/* Conversations List */}
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain divide-y divide-slate-800/60">
            {visibleConversations.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">Nenhuma conversa encontrada</div>
            ) : (
              visibleConversations.map((conv) => {
                const isSelected = selectedId === conv.id;
                const phone = formatPhone(conv.client?.phone);
                const clientName = conv.client?.name || phone || 'Cliente';

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => openConversation(conv)}
                    className={`w-full p-3.5 px-4 flex items-start gap-3 transition-colors text-left cursor-pointer lg:border-l-2 ${
                      isSelected ? 'lg:bg-cyan-500/10 lg:border-l-cyan-400' : 'lg:border-l-transparent hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <div className="w-11 h-11 lg:w-10 lg:h-10 rounded-full bg-gradient-to-tr from-cyan-500/20 via-blue-500/20 to-teal-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-300 font-bold text-xs">
                        {clientName.substring(0, 2).toUpperCase()}
                      </div>
                      {conv.aiEnabled && (
                        <span
                          className="absolute -bottom-1 -right-1 bg-cyan-500 text-slate-950 p-0.5 rounded-full"
                          title="IA ativa"
                        >
                          <Bot className="w-3 h-3" />
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-100 truncate">{clientName}</p>
                        {conv.lastMessageAt && (
                          <span className="text-[11px] text-slate-500 shrink-0">
                            {new Date(conv.lastMessageAt).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>

                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        {conv.messages?.[0]?.content || phone}
                      </p>

                      <div className="flex items-center gap-2 mt-1.5">
                        <StatusBadge status={conv.state} />
                        {conv.unreadCount > 0 && !isSelected && (
                          <span
                            className="ml-auto min-w-5 h-5 px-1.5 bg-cyan-500 text-slate-950 text-[11px] font-bold rounded-full flex items-center justify-center"
                            aria-label={`${conv.unreadCount} não lidas`}
                          >
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Center Column: Chat Window (tela cheia no celular) */}
        {activeConversation ? (
          <div className={`flex-1 flex-col bg-[#0a0f1a] min-w-0 min-h-0 ${chatPosition}`}>
            {/* Chat Top Header */}
            <div className="shrink-0 border-b border-slate-800 bg-[#0c1220] safe-top">
              <div className="h-16 px-1 sm:px-4 flex items-center gap-1 sm:gap-3">
                <button
                  type="button"
                  onClick={backToList}
                  className="lg:hidden rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                  aria-label="Voltar para a lista de conversas"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                {/* Tocar no nome abre os dados do contato */}
                <button
                  type="button"
                  onClick={() => setShowDrawer(true)}
                  className="flex-1 min-w-0 flex items-center justify-start gap-2.5 text-left rounded-xl cursor-pointer"
                  title="Ver dados do contato"
                >
                  <span className="w-9 h-9 rounded-full bg-gradient-to-tr from-cyan-500/20 via-blue-500/20 to-teal-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-300 font-bold text-xs shrink-0">
                    {(activeConversation.client?.name || 'CV').substring(0, 2).toUpperCase()}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-white truncate">
                      {activeConversation.client?.name || 'Cliente WhatsApp'}
                    </span>
                    <span className="block text-xs text-slate-400 truncate">
                      {formatPhone(activeConversation.client?.phone)}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleSimulateAiStep}
                  disabled={simulating}
                  aria-label="Simular IA"
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 border border-purple-500/30 transition-all shrink-0 cursor-pointer disabled:opacity-50"
                  title="Simular próxima interação do cliente e resposta da IA"
                >
                  <Sparkles className={`w-4 h-4 shrink-0 ${simulating ? 'animate-pulse' : ''}`} />
                  <span className="hidden md:inline">Simular IA</span>
                </button>

                <button
                  type="button"
                  onClick={handleToggleAi}
                  aria-pressed={activeConversation.aiEnabled}
                  className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all shrink-0 cursor-pointer ${
                    activeConversation.aiEnabled
                      ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/20'
                      : 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                  }`}
                  title={
                    activeConversation.aiEnabled
                      ? 'A IA está respondendo. Clique para pausar e assumir.'
                      : 'IA pausada. Clique para reativar.'
                  }
                >
                  <Bot className="w-4 h-4 shrink-0" />
                  <span>{activeConversation.aiEnabled ? 'IA ligada' : 'IA pausada'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowDrawer(!showDrawer)}
                  aria-label="Dados do contato"
                  aria-expanded={showDrawer}
                  className={`hidden sm:flex p-2 rounded-xl border transition-all shrink-0 cursor-pointer ${
                    showDrawer
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                  }`}
                  title="Dados do contato"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Messages Stream */}
            <div ref={streamRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain p-3 sm:p-5 space-y-3">
              {messages.length === 0 && loading ? (
                <div className="h-full flex items-center justify-center" role="status" aria-label="Carregando mensagens">
                  <div className="w-7 h-7 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-200">Nenhuma mensagem nesta conversa ainda</h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm">
                      Digite uma mensagem abaixo ou deixe a IA iniciar o atendimento automático.
                    </p>
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.direction === 'OUTGOING';

                  return (
                    <div key={msg.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`max-w-[85%] lg:max-w-[75%] rounded-2xl px-3.5 py-2.5 text-[15px] lg:text-sm [overflow-wrap:anywhere] shadow-md ${
                          isMe
                            ? 'bg-blue-600 text-white rounded-tr-none'
                            : 'bg-slate-800 text-slate-100 rounded-tl-none border border-slate-700/80'
                        }`}
                      >
                        <WhatsAppMediaMessage message={msg} onPreviewImage={setPreviewMediaUrl} />

                        <div
                          className={`flex items-center justify-end gap-1.5 mt-1 text-[11px] ${
                            isMe ? 'text-blue-100' : 'text-slate-400'
                          }`}
                        >
                          <span>
                            {new Date(msg.timestamp).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {isMe && <CheckCheck className="w-3.5 h-3.5" />}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Indicador de Digitação da IA */}
              {aiTyping && (
                <div className="flex justify-end" role="status">
                  <div className="bg-blue-600/40 text-blue-50 rounded-2xl rounded-tr-none p-3 px-4 flex items-center gap-2.5 text-xs">
                    <Bot className="w-4 h-4 animate-pulse" />
                    <span>IA digitando…</span>
                  </div>
                </div>
              )}
            </div>

            {/* Quem escreve: testar a IA como cliente ou responder o cliente */}
            <div className="shrink-0 border-t border-slate-800 bg-[#0c1220] px-3 pt-2.5 pb-[calc(0.75rem+env(safe-area-inset-bottom))] space-y-2.5">
              <div className="flex items-center gap-3">
                <div className="flex flex-1 lg:flex-none rounded-xl bg-slate-800/80 p-1 text-xs" role="group" aria-label="Modo de envio">
                  {[
                    { client: true, label: 'Testar a IA', active: 'bg-cyan-500 text-slate-950' },
                    { client: false, label: 'Responder cliente', active: 'bg-amber-400 text-slate-950' },
                  ].map((mode) => (
                    <button
                      key={mode.label}
                      type="button"
                      aria-pressed={isClientMode === mode.client}
                      onClick={() => setIsClientMode(mode.client)}
                      className={`flex-1 lg:flex-none min-h-9 lg:min-h-0 px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        isClientMode === mode.client ? mode.active : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
                <p className="hidden md:block text-xs text-slate-400 truncate">
                  {isClientMode
                    ? 'Você escreve como se fosse o cliente e a IA responde'
                    : 'Sua mensagem vai para o WhatsApp do cliente'}
                </p>
              </div>

              <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                <input
                  type="text"
                  enterKeyHint="send"
                  autoComplete="off"
                  aria-label="Mensagem"
                  placeholder={isClientMode ? 'Escreva como se fosse o cliente' : 'Mensagem para o cliente'}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  disabled={aiTyping}
                  className="flex-1 min-w-0 bg-slate-800/80 border border-slate-700/80 rounded-xl px-4 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all disabled:opacity-60"
                />
                <button
                  type="submit"
                  aria-label="Enviar"
                  disabled={!inputText.trim() || sending || aiTyping}
                  className="px-3.5 sm:px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-xl text-sm font-semibold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer"
                >
                  <span className="hidden sm:inline">Enviar</span>
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </div>
          </div>
        ) : (
          <div
            className={`flex-1 flex-col items-center justify-center p-8 text-center text-slate-500 bg-[#0a0f1a] ${chatPosition}`}
          >
            {selectedId && loading ? (
              <div className="w-7 h-7 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" role="status" aria-label="Carregando conversa" />
            ) : (
              <>
                <Bot className="w-12 h-12 text-slate-600 mb-3" />
                <p className="text-sm font-medium text-slate-300">
                  {selectedId ? 'Não foi possível abrir esta conversa' : 'Nenhuma conversa selecionada'}
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-sm">
                  Escolha uma conversa na lista para ver as mensagens e assumir o atendimento.
                </p>
              </>
            )}
            <button
              type="button"
              onClick={backToList}
              className="lg:hidden mt-4 px-4 rounded-xl bg-slate-800 text-slate-200 text-sm font-semibold cursor-pointer"
            >
              Ver todas as conversas
            </button>
          </div>
        )}

        {/* Right Column: Contact Drawer (Dados do Contato, Mídia, Links & Docs) */}
        {activeConversation && (
          <WhatsAppContactDrawer
            // Sem a key, o formulário mantinha o nome do contato anterior ao trocar de conversa
            key={activeConversation.id}
            isOpen={showDrawer}
            onClose={() => setShowDrawer(false)}
            conversation={activeConversation}
            messages={messages}
            onClientUpdated={(updatedClient) => {
              setActiveConversation((prev: any) => ({
                ...prev,
                client: updatedClient,
              }));
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === activeConversation.id ? { ...c, client: updatedClient } : c
                )
              );
            }}
            onPreviewMedia={(url) => setPreviewMediaUrl(url)}
          />
        )}
      </div>

      {/* Modal Interno de Visualização de Mídia */}
      <WhatsAppMediaModal
        mediaUrl={previewMediaUrl}
        onClose={() => setPreviewMediaUrl(null)}
      />
    </div>
  );
}
