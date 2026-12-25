'use client';

import React, { useState, useMemo } from 'react';
import {
  X,
  Phone,
  Copy,
  Check,
  MessageSquare,
  ShieldCheck,
  Image as ImageIcon,
  FileText,
  Link2,
  Edit2,
  Save,
  Bot,
  Tag,
  ClipboardList,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatPhone, statusLabel } from '@/lib/labels';

interface WhatsAppContactDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  conversation: any;
  messages: any[];
  onClientUpdated?: (updatedClient: any) => void;
  onPreviewMedia?: (url: string) => void;
}

export const WhatsAppContactDrawer: React.FC<WhatsAppContactDrawerProps> = ({
  isOpen,
  onClose,
  conversation,
  messages,
  onClientUpdated,
  onPreviewMedia,
}) => {
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [activeMediaTab, setActiveMediaTab] = useState<'links' | 'media' | 'docs'>('links');
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const client = conversation?.client || {};
  const metadata = client.metadata || {};

  // Form states for contact name & internal glazier notes
  const [name, setName] = useState(client.name || '');
  const [notes, setNotes] = useState(metadata.notes || client.notes || '');

  // Extract shared links from messages
  const sharedLinks = useMemo(() => {
    const urlRegex = /(https?:\/\/[^\s]+)/gi;
    const links: { url: string; date: string; fromMe: boolean; messageId: string }[] = [];

    for (const msg of messages) {
      if (!msg.content) continue;
      const matches = msg.content.match(urlRegex);
      if (matches) {
        matches.forEach((url: string) => {
          const cleanUrl = url.replace(/[.,;!?)]+$/, '');
          links.push({
            url: cleanUrl,
            date: msg.timestamp || msg.created_at,
            fromMe: msg.direction === 'OUTGOING',
            messageId: msg.id,
          });
        });
      }
    }
    return links;
  }, [messages]);

  // Extract media items
  const sharedMedia = useMemo(() => {
    return messages.filter(
      (m) =>
        m.type === 'IMAGE' ||
        m.type === 'VIDEO' ||
        m.type === 'AUDIO' ||
        m.mediaUrl ||
        (m.content && (m.content.includes('[Imagem]') || m.content.includes('[Áudio]')))
    );
  }, [messages]);

  // Extract documents
  const sharedDocs = useMemo(() => {
    return messages.filter(
      (m) =>
        m.type === 'DOCUMENT' ||
        (m.attachments && m.attachments.length > 0) ||
        (m.content && m.content.includes('[Documento]'))
    );
  }, [messages]);

  if (!isOpen) return null;

  const rawPhone = client.phone || conversation?.phone || '';
  const cleanPhone = rawPhone.replace(/\D/g, '');
  const displayName = client.name || rawPhone || 'Contato WhatsApp';
  const conversationState = statusLabel(conversation?.state);
  const aiActive = conversation?.aiEnabled !== false;

  const copyToClipboard = (text: string) => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(text);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2000);
    }
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!conversation?.id) return;

    try {
      setSaving(true);
      const res = await api.updateConversationClient(conversation.id, {
        name,
        metadata: {
          ...metadata,
          notes: notes.trim(),
        },
      });
      if (res?.client && onClientUpdated) {
        onClientUpdated(res.client);
      }
      setIsEditing(false);
    } catch (err: any) {
      alert(err.message || 'Erro ao atualizar dados do contato');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      {/* Abaixo de 1536px o painel abre por cima do chat */}
      <div
        className="fixed inset-0 bg-black/60 z-40 2xl:hidden"
        onClick={onClose}
      />

      <aside
        className="fixed inset-y-0 right-0 z-50 w-full sm:w-96 bg-[#0c1220] border-l border-slate-800 flex flex-col overflow-hidden shrink-0 shadow-2xl safe-top 2xl:static 2xl:z-auto 2xl:shadow-none animate-in slide-in-from-right duration-200"
        aria-label="Painel de informações do contato"
      >
        {/* Top Header estilo WhatsApp Web */}
        <div className="h-16 px-4 border-b border-slate-800/80 flex items-center justify-between bg-slate-900/70 shrink-0">
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition-colors cursor-pointer"
              title="Fechar dados do contato"
            >
              <X className="w-5 h-5" />
            </button>
            <span className="font-bold text-sm text-slate-100 tracking-tight">
              Dados do contato
            </span>
          </div>

          <button
            onClick={() => setIsEditing(!isEditing)}
            className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 border border-cyan-500/30 transition-all cursor-pointer"
            title="Editar contato"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>{isEditing ? 'Cancelar' : 'Editar'}</span>
          </button>
        </div>

        {/* Conteúdo com rolagem */}
        <div className="flex-1 overflow-y-auto overscroll-contain divide-y divide-slate-800/80 bg-slate-950/40 safe-bottom">
          {/* ======================================================== */}
          {/* SEÇÃO 1: PERFIL HERO & AVATAR */}
          {/* ======================================================== */}
          <div className="p-6 flex flex-col items-center text-center bg-slate-900/40">
            <div className="relative mb-3.5">
              <div className="w-24 h-24 rounded-full overflow-hidden bg-gradient-to-tr from-cyan-500/20 via-blue-500/20 to-teal-500/20 border-2 border-cyan-500/40 shadow-xl flex items-center justify-center">
                <span className="font-black text-2xl text-cyan-400 font-mono">
                  {displayName.substring(0, 2).toUpperCase()}
                </span>
              </div>
              <span
                className="absolute bottom-0 right-1 w-6 h-6 bg-emerald-500 border-2 border-slate-900 rounded-full flex items-center justify-center text-white shadow-md"
                title="WhatsApp verificado"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
              </span>
            </div>

            <h3 className="font-bold text-base text-white leading-snug max-w-full px-2 break-words">
              {displayName}
            </h3>

            <span className="inline-flex items-center mt-1 px-3 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
              Cliente Casa do Vidro
            </span>

            <div className="flex items-center gap-2 mt-3 font-mono text-xs text-slate-300 bg-slate-800/70 pl-3.5 pr-1 lg:pr-3.5 lg:py-1.5 rounded-xl border border-slate-700/80">
              <Phone className="w-3.5 h-3.5 text-cyan-400" />
              <span>{formatPhone(rawPhone)}</span>
              <button
                onClick={() => copyToClipboard(cleanPhone)}
                className="p-1 hover:bg-slate-700 rounded text-slate-400 hover:text-white transition-colors cursor-pointer"
                title="Copiar número"
              >
                {copiedPhone ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {/* Quick Action Buttons */}
            <div className="grid grid-cols-2 gap-2 w-full mt-4">
              <a
                href={`https://wa.me/${cleanPhone}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-1.5 py-3 lg:py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-600/30 transition-all"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Abrir WhatsApp</span>
              </a>
              <a
                href={`tel:${cleanPhone}`}
                className="flex items-center justify-center gap-1.5 py-3 lg:py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs transition-all"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Ligar</span>
              </a>
            </div>
          </div>

          {/* ======================================================== */}
          {/* SEÇÃO EDITÁVEL (SE ATIVADA) */}
          {/* ======================================================== */}
          {isEditing && (
            <form onSubmit={handleSaveContact} className="p-4 bg-slate-900/80 space-y-3 text-xs">
              <div className="flex items-center justify-between pb-2 border-b border-slate-800">
                <span className="font-bold text-white text-xs flex items-center gap-1.5">
                  <Edit2 className="w-3.5 h-3.5 text-cyan-400" />
                  Editar Dados do Contato
                </span>
              </div>

              <div>
                <label className="block text-slate-400 font-medium mb-1">Nome do Cliente</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Nome do cliente ou empresa"
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block text-slate-400 font-medium mb-1">Observações Internas</label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Anotações sobre a obra, tipos de vidro, medidas ou preferências..."
                  className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 resize-none"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsEditing(false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700 cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-cyan-600/30 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{saving ? 'Salvando...' : 'Salvar Alterações'}</span>
                </button>
              </div>
            </form>
          )}

          {/* ======================================================== */}
          {/* SEÇÃO 2: DETALHES DO ATENDIMENTO & OBSERVAÇÕES */}
          {/* ======================================================== */}
          <div className="p-5 bg-slate-900/50 space-y-3">
            <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5 text-cyan-400">
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Status do Atendimento</span>
            </h4>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 flex flex-col gap-1">
                <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                  <Tag className="w-3 h-3 text-cyan-400" />
                  Etapa
                </span>
                <span className="font-semibold text-slate-200">
                  {conversationState}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 flex flex-col gap-1">
                <span className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
                  <Bot className="w-3 h-3 text-cyan-400" />
                  Atendimento IA
                </span>
                <span
                  className={`font-semibold ${
                    aiActive ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  {aiActive ? 'Ativo (Automático)' : 'Pausado (Manual)'}
                </span>
              </div>
            </div>

            {/* Observações Internas */}
            {(notes || metadata.notes) && (
              <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/60 text-xs">
                <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                  Observações:
                </span>
                <p className="text-slate-300 leading-relaxed whitespace-pre-wrap">
                  {notes || metadata.notes}
                </p>
              </div>
            )}
          </div>

          {/* ======================================================== */}
          {/* SEÇÃO 3: MÍDIA, LINKS E DOCS (TABS DINÂMICAS) */}
          {/* ======================================================== */}
          <div className="p-5 bg-slate-900/50 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                <Link2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Mídia, Links e Docs</span>
              </h4>
            </div>

            {/* Subtabs */}
            <div className="flex rounded-xl bg-slate-800/80 p-1 border border-slate-700/80 text-xs">
              <button
                onClick={() => setActiveMediaTab('links')}
                className={`flex-1 py-1.5 rounded-lg font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                  activeMediaTab === 'links'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Link2 className="w-3 h-3" />
                <span>Links ({sharedLinks.length})</span>
              </button>

              <button
                onClick={() => setActiveMediaTab('media')}
                className={`flex-1 py-1.5 rounded-lg font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                  activeMediaTab === 'media'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <ImageIcon className="w-3 h-3" />
                <span>Mídias ({sharedMedia.length})</span>
              </button>

              <button
                onClick={() => setActiveMediaTab('docs')}
                className={`flex-1 py-1.5 rounded-lg font-semibold transition-all flex items-center justify-center gap-1 cursor-pointer ${
                  activeMediaTab === 'docs'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <FileText className="w-3 h-3" />
                <span>Docs ({sharedDocs.length})</span>
              </button>
            </div>

            {/* Tab Content */}
            <div className="pt-1">
              {activeMediaTab === 'links' && (
                <div className="space-y-2">
                  {sharedLinks.length === 0 ? (
                    <div className="py-6 text-center text-slate-500 text-xs">
                      <Link2 className="w-6 h-6 mx-auto mb-2 opacity-30" />
                      <span>Nenhum link compartilhado nesta conversa.</span>
                    </div>
                  ) : (
                    sharedLinks.map((item, idx) => (
                      <a
                        key={idx}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 text-xs text-blue-400 hover:text-blue-300 transition-colors"
                      >
                        <span className="truncate min-w-0">{item.url}</span>
                        <FileText className="w-3.5 h-3.5 shrink-0 ml-2" />
                      </a>
                    ))
                  )}
                </div>
              )}

              {activeMediaTab === 'media' && (
                <div>
                  {sharedMedia.length === 0 ? (
                    <div className="py-6 text-center text-slate-500 text-xs">
                      <ImageIcon className="w-6 h-6 mx-auto mb-2 opacity-30" />
                      <span>Nenhuma imagem ou mídia enviada nesta conversa.</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2">
                      {sharedMedia.map((m, idx) => (
                        <div
                          key={idx}
                          onClick={() => onPreviewMedia && m.mediaUrl && onPreviewMedia(m.mediaUrl)}
                          className="aspect-square rounded-xl bg-slate-800 border border-slate-700/80 overflow-hidden cursor-pointer hover:opacity-80 transition-opacity flex items-center justify-center"
                        >
                          {m.mediaUrl ? (
                            <img
                              src={m.mediaUrl}
                              alt="Mídia compartilhada"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <ImageIcon className="w-6 h-6 text-slate-500" />
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {activeMediaTab === 'docs' && (
                <div className="space-y-2">
                  {sharedDocs.length === 0 ? (
                    <div className="py-6 text-center text-slate-500 text-xs">
                      <FileText className="w-6 h-6 mx-auto mb-2 opacity-30" />
                      <span>Nenhum documento ou PDF compartilhado.</span>
                    </div>
                  ) : (
                    sharedDocs.map((doc, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-slate-800/60 border border-slate-700/60 text-xs text-slate-200"
                      >
                        <div className="flex items-center gap-2 truncate">
                          <FileText className="w-4 h-4 text-cyan-400 shrink-0" />
                          <span className="truncate">{doc.content || 'Documento / Arquivo'}</span>
                        </div>
                        {doc.mediaUrl && (
                          <a
                            href={doc.mediaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1 text-cyan-400 hover:text-cyan-300"
                          >
                            <FileText className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
