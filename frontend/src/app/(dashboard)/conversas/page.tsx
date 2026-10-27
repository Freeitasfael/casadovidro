'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Search,
  Bot,
  User,
  Send,
  Calendar,
  FileText,
  Paperclip,
  CheckCheck,
  Phone,
  MapPin,
  Clock,
  Sparkles,
  RefreshCw,
  MoreVertical,
  Check,
  ChevronRight,
  ArrowLeft,
  Download,
  Info,
  Globe,
  Wifi,
  WifiOff,
  Sliders,
  ExternalLink,
  MessageSquare,
  QrCode,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Conversation, Message, ConversationState } from '@/types';
import { WhatsAppMediaMessage } from '@/components/whatsapp/WhatsAppMediaMessage';
import { WhatsAppMediaModal } from '@/components/whatsapp/WhatsAppMediaModal';
import { WhatsAppContactDrawer } from '@/components/whatsapp/WhatsAppContactDrawer';

const DEMO_CONVERSATIONS: Conversation[] = [
  {
    id: 'demo-adolfo',
    clientId: 'client-adolfo',
    state: 'NOVO' as any,
    aiEnabled: true,
    unreadCount: 1,
    lastMessageAt: new Date(Date.now() - 600000).toISOString() as any,
    client: {
      id: 'client-adolfo',
      name: 'Adolfo Pereira de Souza Advocacia e Consultoria Empresarial',
      phone: '+55 (34) 3313-0555',
      address: 'Av. Leopoldino de Oliveira, 4100 - Sala 802',
      neighborhood: 'Centro',
      city: 'Uberaba',
      metadata: {
        category: 'Serviços jurídicos',
        website: 'juridicocerto.com/p/adolfopereiradesouza',
        instagram: '@adolfopereiraadv',
        googleMaps: 'https://maps.google.com/?q=Adolfo+Pereira+Advocacia+Uberaba',
      },
      createdAt: new Date().toISOString() as any,
      updatedAt: new Date().toISOString() as any,
    } as any,
    messages: [
      {
        id: 'm1',
        conversationId: 'demo-adolfo',
        direction: 'INCOMING' as any,
        type: 'TEXT' as any,
        content: 'Olá! Gostaria de um orçamento para fechamento de fachada em vidro laminado e porta pivotante para o nosso escritório de advocacia.',
        timestamp: new Date(Date.now() - 3600000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm2',
        conversationId: 'demo-adolfo',
        direction: 'OUTGOING' as any,
        type: 'TEXT' as any,
        content: 'Olá, Dr. Adolfo! Tudo bem? Será um prazer atendê-lo. Temos excelentes soluções com vidros laminados e esquadrias de alto padrão. Você já tem as medidas aproximadas do vão?',
        timestamp: new Date(Date.now() - 1800000).toISOString() as any,
        isRead: true,
      } as any,
    ],
    createdAt: new Date().toISOString() as any,
    updatedAt: new Date().toISOString() as any,
  } as any,
  {
    id: 'demo-storysong',
    clientId: 'client-storysong',
    state: 'NOVO' as any,
    aiEnabled: false,
    unreadCount: 0,
    lastMessageAt: new Date(Date.now() - 7200000).toISOString() as any,
    client: {
      id: 'client-storysong',
      name: 'StorySong',
      phone: '+55 (34) 99916-1289',
      address: 'Rua Tristão de Castro, 850',
      neighborhood: 'São Benedito',
      city: 'Uberaba',
      metadata: {
        category: 'Produção Musical',
        website: 'storysong.com.br',
        instagram: '@storysong',
        googleMaps: 'https://maps.google.com/?q=StorySong+Uberaba',
      },
      createdAt: new Date().toISOString() as any,
      updatedAt: new Date().toISOString() as any,
    } as any,
    messages: [
      {
        id: 'm3',
        conversationId: 'demo-storysong',
        direction: 'INCOMING' as any,
        type: 'TEXT' as any,
        content: 'Boa tarde! Vocês trabalham com vidro acústico insulado duplo para cabine de gravação?',
        timestamp: new Date(Date.now() - 7200000).toISOString() as any,
        isRead: true,
      } as any,
    ],
    createdAt: new Date().toISOString() as any,
    updatedAt: new Date().toISOString() as any,
  } as any,
  {
    id: 'demo-autoescola',
    clientId: 'client-autoescola',
    state: 'AGUARDANDO_INFORMACOES' as any,
    aiEnabled: true,
    unreadCount: 0,
    lastMessageAt: new Date(Date.now() - 14400000).toISOString() as any,
    client: {
      id: 'client-autoescola',
      name: 'Oliveira Auto Escola',
      phone: '+55 (34) 99868-2437',
      address: 'Rua Major Eustáquio, 320',
      neighborhood: 'Centro',
      city: 'Uberaba',
      metadata: {
        category: 'Centro de Formação de Condutores',
        website: 'autoescolaoliveira.com.br',
        instagram: '@autoescolaoliveira',
        googleMaps: 'https://maps.google.com/?q=Auto+Escola+Oliveira',
      },
      createdAt: new Date().toISOString() as any,
      updatedAt: new Date().toISOString() as any,
    } as any,
    messages: [],
    createdAt: new Date().toISOString() as any,
    updatedAt: new Date().toISOString() as any,
  } as any,
  {
    id: 'demo-espaco',
    clientId: 'client-espaco',
    state: 'NOVO' as any,
    aiEnabled: true,
    unreadCount: 0,
    lastMessageAt: new Date(Date.now() - 28800000).toISOString() as any,
    client: {
      id: 'client-espaco',
      name: 'Una Espaço Integrado',
      phone: '+55 (34) 3224-2427',
      address: 'Av. Santos Dumont, 1200',
      city: 'Uberaba',
      metadata: {
        category: 'Coworking & Eventos',
        website: 'unaespaco.com.br',
        instagram: '@unaespacointegrado',
      },
      createdAt: new Date().toISOString() as any,
      updatedAt: new Date().toISOString() as any,
    } as any,
    messages: [],
    createdAt: new Date().toISOString() as any,
    updatedAt: new Date().toISOString() as any,
  } as any,
  {
    id: 'demo-academia',
    clientId: 'client-academia',
    state: 'NOVO' as any,
    aiEnabled: false,
    unreadCount: 0,
    lastMessageAt: new Date(Date.now() - 43200000).toISOString() as any,
    client: {
      id: 'client-academia',
      name: 'Minas Fit Academia',
      phone: '+55 (34) 99792-9883',
      address: 'Av. Leopoldino de Oliveira, 2300',
      city: 'Uberaba',
      metadata: {
        category: 'Fitness & Saúde',
        website: 'minasfit.com.br',
        instagram: '@minasfitacademia',
      },
      createdAt: new Date().toISOString() as any,
      updatedAt: new Date().toISOString() as any,
    } as any,
    messages: [],
    createdAt: new Date().toISOString() as any,
    updatedAt: new Date().toISOString() as any,
  } as any,
  {
    id: 'demo-office',
    clientId: 'client-office',
    state: 'NOVO' as any,
    aiEnabled: true,
    unreadCount: 0,
    lastMessageAt: new Date(Date.now() - 86400000).toISOString() as any,
    client: {
      id: 'client-office',
      name: 'Wca Office Móveis para Escritório',
      phone: '+55 (34) 3214-3779',
      address: 'Rua São Benedito, 450',
      city: 'Uberaba',
      metadata: {
        category: 'Móveis Corporativos',
        website: 'wcaoffice.com.br',
        instagram: '@wcaoffice',
      },
      createdAt: new Date().toISOString() as any,
      updatedAt: new Date().toISOString() as any,
    } as any,
    messages: [],
    createdAt: new Date().toISOString() as any,
    updatedAt: new Date().toISOString() as any,
  } as any,
];

export default function ConversasPage() {
  const [conversations, setConversations] = useState<Conversation[]>(DEMO_CONVERSATIONS);
  const [selectedId, setSelectedId] = useState<string | null>('demo-adolfo');
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(DEMO_CONVERSATIONS[0]);
  const [messages, setMessages] = useState<Message[]>(DEMO_CONVERSATIONS[0].messages || []);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [previewMediaUrl, setPreviewMediaUrl] = useState<string | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const [whatsappStatus, setWhatsappStatus] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize desktop drawer open
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setShowDrawer(true);
      setMobileView('chat');
    }
  }, []);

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
      const res = await api.getConversations({
        state: stateFilter === 'ALL' ? undefined : stateFilter,
        search: searchQuery || undefined,
      });

      const backendList = res.conversations || res.data || (Array.isArray(res) ? res : []);
      const finalList = (backendList && backendList.length > 0) ? backendList : DEMO_CONVERSATIONS;

      // Filter locally if demo conversations are used
      const filteredList = finalList.filter((c: any) => {
        if (stateFilter !== 'ALL' && c.state !== stateFilter) return false;
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const name = (c.client?.name || '').toLowerCase();
          const phone = (c.client?.phone || '').toLowerCase();
          return name.includes(q) || phone.includes(q);
        }
        return true;
      });

      setConversations(filteredList);

      if (!selectedId && filteredList.length > 0) {
        setSelectedId(filteredList[0].id);
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
    }
  };

  // Load active conversation details & messages
  const loadActiveConversation = async (id: string) => {
    try {
      setLoading(true);

      // Check if it's a demo conversation
      if (id.startsWith('demo-')) {
        const demo = DEMO_CONVERSATIONS.find((d) => d.id === id);
        if (demo) {
          setActiveConversation(demo);
          setMessages(demo.messages || []);
          return;
        }
      }

      const res = await api.getConversation(id);
      const conv = res.conversation || res.data || res;
      if (conv) {
        setActiveConversation(conv);
        setMessages(conv.messages || []);
      }
    } catch (err) {
      console.error('Error fetching conversation details:', err);
    } finally {
      setLoading(false);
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
  }, [stateFilter, searchQuery]);

  useEffect(() => {
    if (selectedId) {
      loadActiveConversation(selectedId);
      const interval = setInterval(() => {
        loadActiveConversation(selectedId);
      }, 5000);
      return () => clearInterval(interval);
    }
  }, [selectedId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedId || sending) return;

    const content = inputText.trim();
    setInputText('');

    if (selectedId.startsWith('demo-')) {
      const demoMsg: any = {
        id: `demo-msg-${Date.now()}`,
        conversationId: selectedId,
        direction: 'OUTGOING',
        type: 'TEXT',
        content,
        timestamp: new Date().toISOString(),
        isRead: true,
      };
      setMessages((prev) => [...prev, demoMsg]);
      return;
    }

    try {
      setSending(true);
      const res = await api.sendMessage(selectedId, content);
      if (res?.data || res?.message) {
        setMessages((prev) => [...prev, res.data || res.message]);
      }
      await loadActiveConversation(selectedId);
    } catch (err) {
      console.error('Error sending message:', err);
    } finally {
      setSending(false);
    }
  };

  const handleToggleAi = async () => {
    if (!activeConversation) return;
    const newStatus = !activeConversation.aiEnabled;
    try {
      await api.toggleAi(activeConversation.id, newStatus);
      setActiveConversation({
        ...activeConversation,
        aiEnabled: newStatus,
      });
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConversation.id ? { ...c, aiEnabled: newStatus } : c))
      );
    } catch (err) {
      console.error('Error toggling AI:', err);
    }
  };

  const handleUpdateState = async (newState: ConversationState) => {
    if (!activeConversation) return;
    try {
      await api.updateState(activeConversation.id, newState);
      setActiveConversation({
        ...activeConversation,
        state: newState,
      });
      loadConversations();
    } catch (err) {
      console.error('Error updating state:', err);
    }
  };

  const isConnected = whatsappStatus?.status === 'connected';

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* Top Banner: WhatsApp Connection Status & Hub Shortcut */}
      <div className="glass-panel p-3.5 px-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">Conexão do WhatsApp</h3>
              <span className="text-[10px] font-semibold text-cyan-300 px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30">
                CASA DO VIDRO
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Gerencie o pareamento, o atendimento inteligente com IA e a presença digital dos clientes em tempo real
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border flex items-center gap-1.5 ${
              isConnected
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
              }`}
            />
            {isConnected ? 'WhatsApp Conectado' : 'WhatsApp Desconectado'}
          </span>

          <Link
            href="/whatsapp"
            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-600/30 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Gerenciar Conexão</span>
          </Link>
        </div>
      </div>

      {/* Main Container: 3 Columns (List | Chat | Contact Drawer) */}
      <div className="h-[calc(100dvh-12rem)] sm:h-[calc(100vh-12rem)] glass-panel rounded-2xl sm:rounded-3xl border border-slate-800 flex overflow-hidden shadow-2xl relative">
        {/* Left Column: Conversations List */}
        <div
          className={`w-full lg:w-80 xl:w-88 border-r border-slate-800 flex flex-col bg-slate-900/50 shrink-0 ${
            mobileView === 'chat' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* Hub de Conexão Shortcut */}
          <Link
            href="/whatsapp"
            className="p-3 px-4 border-b border-slate-800/80 bg-slate-900/80 hover:bg-slate-800/60 flex items-center justify-between text-xs transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                <QrCode className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="font-semibold text-slate-200 group-hover:text-cyan-400 transition-colors">
                  Hub de Conexão
                </p>
                <p className="text-[10px] text-slate-500">Visualizar pareamento e QR Code</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 transition-transform group-hover:translate-x-0.5" />
          </Link>

          {/* Search & Filter Header */}
          <div className="p-3.5 border-b border-slate-800/80 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Buscar lead, empresa ou telefone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all font-mono"
              />
            </div>

            {/* Filter Pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 text-[11px] no-scrollbar">
              {[
                { id: 'ALL', label: `Todas (${conversations.length})` },
                { id: 'EM_TRIAGEM', label: '🤖 IA Ativa' },
                { id: 'AGUARDANDO_ORCAMENTO', label: 'Orçamentos' },
                { id: 'TRANSFERIDO_HUMANO', label: 'Humano' },
              ].map((filter) => (
                <button
                  key={filter.id}
                  onClick={() => setStateFilter(filter.id)}
                  className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    stateFilter === filter.id
                      ? 'bg-cyan-600 text-white'
                      : 'bg-slate-800/70 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          {/* Conversations Scrollable List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/50">
            {conversations.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 space-y-3">
                <p>Nenhuma conversa encontrada.</p>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await api.seedDemoConversation();
                      if (res && res.conversation) {
                        await fetchConversations();
                        setSelectedId(res.conversation.id);
                      }
                    } catch (err) {
                      console.error('Erro ao carregar demonstração:', err);
                    }
                  }}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs flex items-center justify-center gap-2 mx-auto cursor-pointer shadow-md shadow-cyan-900/40 transition-all hover:scale-[1.02]"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>Carregar Demonstração</span>
                </button>
              </div>
            ) : (
              conversations.map((conv) => {
                const isSelected = conv.id === selectedId;
                const clientName = conv.client?.name || conv.client?.phone || 'Cliente';
                const meta = (conv.client?.metadata as any) || {};

                return (
                  <button
                    key={conv.id}
                    onClick={() => {
                      setSelectedId(conv.id);
                      setMobileView('chat');
                    }}
                    className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 hover:bg-slate-800/40 cursor-pointer ${
                      isSelected
                        ? 'bg-cyan-600/10 border-l-4 border-cyan-500'
                        : 'border-l-4 border-transparent'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-500/20 via-blue-500/20 to-teal-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-300 font-bold text-xs font-mono">
                        {clientName.substring(0, 2).toUpperCase()}
                      </div>
                      {conv.aiEnabled && (
                        <span
                          className="absolute -bottom-1 -right-1 bg-cyan-500 text-slate-950 p-0.5 rounded-full font-bold shadow-xs"
                          title="IA Ativa"
                        >
                          <Bot className="w-3 h-3" />
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold text-slate-200 truncate">
                          {clientName}
                        </p>
                        {conv.lastMessageAt && (
                          <span className="text-[10px] text-slate-500 shrink-0 font-mono">
                            {new Date(conv.lastMessageAt).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-slate-400 truncate mt-0.5 font-mono">
                        {conv.client?.phone}
                      </p>

                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[9px] font-semibold px-2 py-0.5 rounded-md bg-slate-800 text-cyan-400 border border-slate-700/80">
                          {conv.state.replace('_', ' ')}
                        </span>
                        {meta.website && (
                          <Globe className="w-3 h-3 text-blue-400 shrink-0" title="Possui Website" />
                        )}
                        {conv.unreadCount > 0 && (
                          <span className="ml-auto bg-cyan-500 text-slate-950 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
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

        {/* Center Column: Chat Window */}
        {activeConversation ? (
          <div
            className={`flex-1 flex flex-col bg-slate-950/60 min-w-0 ${
              mobileView === 'list' ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Chat Top Header */}
            <div className="p-3 sm:p-3.5 px-3 sm:px-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/70 gap-2 sm:gap-3">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                {/* Mobile Back Button */}
                <button
                  type="button"
                  onClick={() => setMobileView('list')}
                  className="lg:hidden p-1.5 -ml-1 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                  title="Voltar para a lista"
                  aria-label="Voltar para a lista de conversas"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-cyan-500/20 via-blue-500/20 to-teal-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-300 font-bold text-xs sm:text-sm shrink-0 font-mono">
                  {activeConversation.client?.name?.substring(0, 2).toUpperCase() || 'CV'}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-white truncate max-w-[130px] sm:max-w-xs md:max-w-md">
                      {activeConversation.client?.name || 'Cliente WhatsApp'}
                    </h3>
                    <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-cyan-400 border border-cyan-500/30 font-semibold shrink-0">
                      {(activeConversation.client?.metadata as any)?.category || 'Vidraçaria & Esquadrias'}
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono truncate">
                    <Phone className="w-3 h-3 text-cyan-400 shrink-0" />
                    <span className="truncate">{activeConversation.client?.phone}</span>
                    {activeConversation.client?.city && (
                      <span className="hidden md:inline text-slate-500 font-sans">
                        • {activeConversation.client.city}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowDrawer(true)}
                      className="text-cyan-400 hover:text-cyan-300 hover:underline text-[11px] font-sans font-medium ml-1 cursor-pointer shrink-0"
                    >
                      Ver dados
                    </button>
                  </p>
                </div>
              </div>

              {/* Quick Actions (AI Takeover & Info Drawer Toggle) */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <span className="hidden md:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 border border-slate-700">
                  {activeConversation.state.replace('_', ' ')}
                </span>

                <button
                  type="button"
                  onClick={handleToggleAi}
                  className={`flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    activeConversation.aiEnabled
                      ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/20'
                      : 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                  }`}
                  title={
                    activeConversation.aiEnabled
                      ? 'Clique para assumir manualmente'
                      : 'Clique para reativar a IA'
                  }
                >
                  <Bot className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden xs:inline">{activeConversation.aiEnabled ? 'IA ATIVA' : 'ASSUMIR'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowDrawer(!showDrawer)}
                  className={`p-1.5 sm:px-3 sm:py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${
                    showDrawer
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                  }`}
                  title="Abrir painel de informações e presença digital"
                >
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Info</span>
                </button>
              </div>
            </div>

            {/* Messages Stream */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-950/40">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-200">
                      Nenhuma mensagem nesta conversa ainda
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm">
                      Contato registrado no sistema. Você pode digitar uma mensagem abaixo ou deixar a IA iniciar o atendimento automático.
                    </p>
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.direction === 'OUTGOING';

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl p-3.5 text-xs shadow-md ${
                          isMe
                            ? 'bg-blue-600 text-white rounded-tr-none'
                            : 'bg-slate-800 text-slate-200 rounded-tl-none border border-slate-700/60'
                        }`}
                      >
                        {msg.mediaUrl || msg.type === 'IMAGE' || msg.type === 'AUDIO' ? (
                          <WhatsAppMediaMessage
                            message={{
                              id: msg.id,
                              externalId: msg.externalId || undefined,
                              message_type: msg.type?.toLowerCase(),
                              type: msg.type?.toLowerCase(),
                              content: msg.content,
                              mediaUrl: msg.mediaUrl || undefined,
                            }}
                            onPreviewImage={(url) => setPreviewMediaUrl(url)}
                          />
                        ) : (
                          <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        )}

                        <div
                          className={`flex items-center justify-end gap-1 mt-1 text-[9px] ${
                            isMe ? 'text-blue-200' : 'text-slate-400'
                          }`}
                        >
                          <span>
                            {new Date(msg.timestamp).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {isMe && <CheckCheck className="w-3 h-3 text-cyan-300" />}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Chat Message Input Bar */}
            <form
              onSubmit={handleSendMessage}
              className="p-2 sm:p-3 border-t border-slate-800/80 bg-slate-900/60 flex items-center gap-2 sm:gap-3"
            >
              <input
                type="text"
                placeholder={
                  activeConversation.aiEnabled
                    ? 'IA está ativa. Digite sua mensagem...'
                    : 'Digite sua mensagem...'
                }
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="flex-1 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all"
              />

              <button
                type="submit"
                disabled={!inputText.trim() || sending}
                className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-xs shadow-md shadow-cyan-600/30 flex items-center gap-1.5 sm:gap-2 transition-all disabled:opacity-50 cursor-pointer shrink-0"
              >
                <span className="hidden xs:inline sm:inline">Enviar</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
            <Bot className="w-12 h-12 text-slate-600 mb-3" />
            <p className="text-sm font-medium text-slate-300">Nenhuma conversa selecionada</p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              Selecione uma conversa na lista à esquerda para interagir, ver a presença digital ou assumir o atendimento.
            </p>
          </div>
        )}

        {/* Right Column: Contact Drawer (Presença Digital, Mídia, Links & Docs) */}
        {activeConversation && (
          <WhatsAppContactDrawer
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
