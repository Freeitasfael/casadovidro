'use client';

import React, { useState, useEffect, useRef } from 'react';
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
  ToggleLeft,
  ToggleRight,
  RefreshCw,
  MoreVertical,
  Check,
  ChevronRight,
  Download,
} from 'lucide-react';
import { api } from '@/lib/api';
import { Conversation, Message, ConversationState } from '@/types';
import { WhatsAppMediaMessage } from '@/components/whatsapp/WhatsAppMediaMessage';
import { WhatsAppMediaModal } from '@/components/whatsapp/WhatsAppMediaModal';

export default function ConversasPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [previewMediaUrl, setPreviewMediaUrl] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load conversations list
  const loadConversations = async () => {
    try {
      const res = await api.getConversations({
        state: stateFilter === 'ALL' ? undefined : stateFilter,
        search: searchQuery || undefined,
      });
      const list = res.data || [];
      setConversations(list);

      // If no conversation selected yet, pick the first
      if (!selectedId && list.length > 0) {
        setSelectedId(list[0].id);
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
      setActiveConversation(res.data);
      setMessages(res.data?.messages || []);
    } catch (err) {
      console.error('Error fetching conversation details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
    const interval = setInterval(loadConversations, 10000);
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

    try {
      setSending(true);
      const res = await api.sendMessage(selectedId, inputText.trim());
      setInputText('');
      if (res.data) {
        setMessages((prev) => [...prev, res.data]);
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

  return (
    <div className="h-[calc(100vh-8rem)] glass-panel rounded-3xl border border-slate-800 flex overflow-hidden shadow-2xl">
      {/* Left Column: Conversations List */}
      <div className="w-80 md:w-96 border-r border-slate-800 flex flex-col bg-slate-900/50">
        {/* Search & Filter Header */}
        <div className="p-4 border-b border-slate-800/80 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-3 text-slate-500" />
            <input
              type="text"
              placeholder="Buscar por nome ou telefone..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1 text-[11px] no-scrollbar">
            {['ALL', 'NOVO', 'EM_TRIAGEM', 'AGUARDANDO_ARQUIVO', 'TRANSFERIDO_HUMANO'].map((st) => (
              <button
                key={st}
                onClick={() => setStateFilter(st)}
                className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors ${
                  stateFilter === st
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-800/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                {st === 'ALL' ? 'Todos' : st.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        {/* Conversations Scrollable List */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-800/50">
          {conversations.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              Nenhuma conversa encontrada.
            </div>
          ) : (
            conversations.map((conv) => {
              const isSelected = conv.id === selectedId;
              return (
                <button
                  key={conv.id}
                  onClick={() => setSelectedId(conv.id)}
                  className={`w-full text-left p-4 transition-colors flex items-start gap-3 hover:bg-slate-800/40 ${
                    isSelected ? 'bg-blue-600/10 border-l-4 border-blue-500' : ''
                  }`}
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300 font-semibold text-xs">
                      {conv.client?.name?.substring(0, 2).toUpperCase() || 'WH'}
                    </div>
                    {conv.aiEnabled && (
                      <span className="absolute -bottom-1 -right-1 bg-blue-500 text-white p-0.5 rounded-full" title="IA Ativa">
                        <Bot className="w-3 h-3" />
                      </span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-slate-200 truncate">
                        {conv.client?.name || conv.client?.phone || 'Cliente'}
                      </p>
                      {conv.lastMessageAt && (
                        <span className="text-[10px] text-slate-500">
                          {new Date(conv.lastMessageAt).toLocaleTimeString('pt-BR', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-400 truncate mt-0.5">
                      {conv.client?.phone}
                    </p>

                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-[9px] font-semibold px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
                        {conv.state}
                      </span>
                      {conv.unreadCount > 0 && (
                        <span className="ml-auto bg-blue-500 text-white text-[10px] font-bold px-1.5 py-0.2 rounded-full">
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

      {/* Right Column: Chat Window & Details */}
      {activeConversation ? (
        <div className="flex-1 flex flex-col bg-slate-950/60">
          {/* Chat Top Header */}
          <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/60">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-200 font-semibold text-sm">
                {activeConversation.client?.name?.substring(0, 2).toUpperCase() || 'WH'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white">
                    {activeConversation.client?.name || 'Cliente WhatsApp'}
                  </h3>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-cyan-400 border border-cyan-500/30">
                    {activeConversation.state}
                  </span>
                </div>
                <p className="text-xs text-slate-400 flex items-center gap-2 mt-0.5">
                  <Phone className="w-3 h-3 text-slate-500" />
                  {activeConversation.client?.phone}
                </p>
              </div>
            </div>

            {/* Quick Actions (AI Takeover Toggle & State Selector) */}
            <div className="flex items-center gap-3">
              <button
                onClick={handleToggleAi}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  activeConversation.aiEnabled
                    ? 'bg-blue-500/10 text-blue-400 border-blue-500/30 hover:bg-blue-500/20'
                    : 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                }`}
                title={activeConversation.aiEnabled ? 'Clique para assumir manualmente' : 'Clique para reativar a IA'}
              >
                <Bot className="w-4 h-4" />
                <span>{activeConversation.aiEnabled ? 'IA Respondendo' : 'Atendimento Manual'}</span>
              </button>

              <select
                value={activeConversation.state}
                onChange={(e) => handleUpdateState(e.target.value as ConversationState)}
                className="bg-slate-800 text-slate-200 text-xs px-2.5 py-1.5 rounded-xl border border-slate-700 focus:outline-none"
              >
                <option value="NOVO">NOVO</option>
                <option value="EM_TRIAGEM">EM_TRIAGEM</option>
                <option value="AGUARDANDO_INFORMACOES">AGUARDANDO_INFORMACOES</option>
                <option value="AGUARDANDO_ARQUIVO">AGUARDANDO_ARQUIVO</option>
                <option value="AGUARDANDO_AGENDAMENTO">AGUARDANDO_AGENDAMENTO</option>
                <option value="VISITA_AGENDADA">VISITA_AGENDADA</option>
                <option value="AGUARDANDO_ORCAMENTO">AGUARDANDO_ORCAMENTO</option>
                <option value="TRANSFERIDO_HUMANO">TRANSFERIDO_HUMANO</option>
                <option value="FINALIZADO">FINALIZADO</option>
              </select>
            </div>
          </div>

          {/* Messages Stream */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-950/40">
            {messages.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                Nenhuma mensagem nesta conversa ainda.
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
                      {/* Renderização de Mídia via Componente WhatsAppMediaMessage (Seção 6.B) */}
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
            className="p-3 border-t border-slate-800/80 bg-slate-900/60 flex items-center gap-3"
          >
            <input
              type="text"
              placeholder={
                activeConversation.aiEnabled
                  ? 'Digite para responder manualmente (a IA continuará ativa)...'
                  : 'Digite sua mensagem para o cliente...'
              }
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-blue-500 transition-all"
            />

            <button
              type="submit"
              disabled={!inputText.trim() || sending}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-md shadow-blue-600/30 flex items-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              <span>Enviar</span>
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
          <Bot className="w-12 h-12 text-slate-600 mb-3" />
          <p className="text-sm font-medium text-slate-300">Nenhuma conversa selecionada</p>
          <p className="text-xs text-slate-500 mt-1 max-w-sm">
            Selecione uma conversa na lista à esquerda para interagir ou assumir o atendimento.
          </p>
        </div>
      )}

      {/* Modal Interno de Visualização de Mídia - Seção 6.C da Documentação */}
      <WhatsAppMediaModal
        mediaUrl={previewMediaUrl}
        onClose={() => setPreviewMediaUrl(null)}
      />
    </div>
  );
}
