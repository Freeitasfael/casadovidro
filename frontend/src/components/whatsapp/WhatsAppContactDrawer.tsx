'use client';

import React, { useState, useMemo } from 'react';
import {
  X,
  Phone,
  MapPin,
  Globe,
  ExternalLink,
  Copy,
  Check,
  Building2,
  Sparkles,
  ChevronRight,
  MessageSquare,
  ShieldCheck,
  Image as ImageIcon,
  FileText,
  Link2,
  Edit2,
  Save,
} from 'lucide-react';
import { api } from '@/lib/api';

const InstagramIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
  </svg>
);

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

  // Form states for editing digital presence & contact info
  const [name, setName] = useState(client.name || '');
  const [category, setCategory] = useState(metadata.category || 'Vidraçaria & Esquadrias');
  const [website, setWebsite] = useState(metadata.website || '');
  const [instagram, setInstagram] = useState(metadata.instagram || '');
  const [googleMaps, setGoogleMaps] = useState(metadata.googleMaps || '');
  const [address, setAddress] = useState(client.address || '');
  const [city, setCity] = useState(client.city || '');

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
  const displayCategory = metadata.category || 'Cliente Casa do Vidro';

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
        address,
        city,
        metadata: {
          category,
          website: website.trim(),
          instagram: instagram.trim(),
          googleMaps: googleMaps.trim(),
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
      {/* Mobile backdrop */}
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-xs z-40 lg:hidden"
        onClick={onClose}
      />

      <aside
        className="fixed inset-y-0 right-0 z-50 w-full sm:w-96 max-w-[100vw] bg-[#0c1220] border-l border-slate-800 flex flex-col h-full overflow-hidden shrink-0 shadow-2xl lg:static lg:z-auto lg:w-80 xl:w-96 animate-in slide-in-from-right duration-200"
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
          title="Editar presença digital e dados"
        >
          <Edit2 className="w-3.5 h-3.5" />
          <span>{isEditing ? 'Cancelar' : 'Editar'}</span>
        </button>
      </div>

      {/* Conteúdo com rolagem */}
      <div className="flex-1 overflow-y-auto divide-y divide-slate-800/80 bg-slate-950/40">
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

          <h3 className="font-bold text-base text-white leading-snug max-w-full px-2">
            {displayName}
          </h3>

          <span className="inline-flex items-center mt-1 px-3 py-0.5 rounded-full text-[11px] font-semibold bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
            {displayCategory}
          </span>

          <div className="flex items-center gap-2 mt-3 font-mono text-xs text-slate-300 bg-slate-800/70 px-3.5 py-1.5 rounded-xl border border-slate-700/80">
            <Phone className="w-3.5 h-3.5 text-cyan-400" />
            <span>{rawPhone}</span>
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
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-600/30 transition-all"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp Web</span>
            </a>
            <a
              href={`tel:${cleanPhone}`}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs transition-all"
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
                Editar Dados e Presença Digital
              </span>
            </div>

            <div>
              <label className="block text-slate-400 font-medium mb-1">Nome do Contato</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-medium mb-1">Categoria / Ramo</label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-medium mb-1">Website Oficial</label>
              <input
                type="text"
                placeholder="Ex: casadovidro.com.br"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-medium mb-1">Instagram (@handle ou URL)</label>
              <input
                type="text"
                placeholder="Ex: @casadovidro.oficial"
                value={instagram}
                onChange={(e) => setInstagram(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-medium mb-1">Google Meu Negócio / Maps URL</label>
              <input
                type="text"
                placeholder="Ex: https://maps.google.com/?q=..."
                value={googleMaps}
                onChange={(e) => setGoogleMaps(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-cyan-500 font-mono"
              />
            </div>

            <div>
              <label className="block text-slate-400 font-medium mb-1">Endereço Completo</label>
              <input
                type="text"
                placeholder="Ex: Av. Afonso Pena, 1500"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs hover:bg-slate-700"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-xs flex items-center gap-1.5 shadow-md shadow-cyan-600/30"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{saving ? 'Salvando...' : 'Salvar Alterações'}</span>
              </button>
            </div>
          </form>
        )}

        {/* ======================================================== */}
        {/* SEÇÃO 2: PRESENÇA DIGITAL (SITE, INSTAGRAM, GOOGLE) */}
        {/* ======================================================== */}
        <div className="p-5 bg-slate-900/50">
          <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-cyan-400">
              <Globe className="w-3.5 h-3.5" />
              <span>Presença Digital</span>
            </span>
            <button
              onClick={() => setIsEditing(true)}
              className="text-[10px] text-cyan-400 hover:text-cyan-300 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Edit2 className="w-2.5 h-2.5" />
              <span>Editar</span>
            </button>
          </h4>

          <div className="grid grid-cols-1 gap-2.5">
            {/* Website Oficial */}
            {metadata.website ? (
              <a
                href={
                  metadata.website.startsWith('http')
                    ? metadata.website
                    : `https://${metadata.website}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between p-3 rounded-2xl border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/20 transition-all cursor-pointer shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-600/30">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-blue-200">Website Oficial</div>
                    <div className="text-[11px] text-blue-300 truncate max-w-[190px]">
                      {metadata.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                    </div>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-blue-400 group-hover:text-blue-200 shrink-0" />
              </a>
            ) : (
              <div
                onClick={() => setIsEditing(true)}
                className="flex items-center justify-between p-3 rounded-2xl border border-dashed border-slate-700/80 bg-slate-900/40 hover:bg-slate-800/50 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-300">Website Oficial</div>
                    <div className="text-[11px] text-slate-500 italic">Clique para cadastrar</div>
                  </div>
                </div>
                <span className="text-[10px] text-amber-400 bg-amber-500/10 border border-amber-500/30 px-2 py-0.5 rounded-full font-semibold">
                  + Adicionar
                </span>
              </div>
            )}

            {/* Instagram */}
            {metadata.instagram ? (
              <a
                href={
                  metadata.instagram.startsWith('http')
                    ? metadata.instagram
                    : `https://instagram.com/${metadata.instagram.replace('@', '')}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between p-3 rounded-2xl border border-pink-500/30 bg-pink-500/10 hover:bg-pink-500/20 transition-all cursor-pointer shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-purple-600 via-pink-500 to-orange-400 text-white flex items-center justify-center shrink-0 shadow-md shadow-pink-500/30">
                    <InstagramIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-pink-200">Instagram</div>
                    <div className="text-[11px] text-pink-300 truncate max-w-[190px]">
                      {metadata.instagram.startsWith('@') ? metadata.instagram : `@${metadata.instagram}`}
                    </div>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-pink-400 group-hover:text-pink-200 shrink-0" />
              </a>
            ) : (
              <div
                onClick={() => setIsEditing(true)}
                className="flex items-center justify-between p-3 rounded-2xl border border-dashed border-slate-700/80 bg-slate-900/40 hover:bg-slate-800/50 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
                    <InstagramIcon className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-300">Instagram</div>
                    <div className="text-[11px] text-slate-500 italic">Clique para cadastrar</div>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 bg-slate-800 border border-slate-700 px-2 py-0.5 rounded-full font-semibold">
                  + Adicionar
                </span>
              </div>
            )}

            {/* Google Meu Negócio / Maps */}
            {metadata.googleMaps ? (
              <a
                href={
                  metadata.googleMaps.startsWith('http')
                    ? metadata.googleMaps
                    : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                        metadata.googleMaps
                      )}`
                }
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between p-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 transition-all cursor-pointer shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-600/30">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-emerald-200">Google Meu Negócio</div>
                    <div className="text-[11px] text-emerald-300 truncate max-w-[190px]">
                      Ver perfil no Google Maps
                    </div>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-emerald-400 group-hover:text-emerald-200 shrink-0" />
              </a>
            ) : (
              <div
                onClick={() => setIsEditing(true)}
                className="flex items-center justify-between p-3 rounded-2xl border border-dashed border-slate-700/80 bg-slate-900/40 hover:bg-slate-800/50 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-slate-800 text-slate-500 flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="text-xs font-semibold text-slate-300">Google Meu Negócio</div>
                    <div className="text-[11px] text-slate-500 italic">Não vinculado</div>
                  </div>
                </div>
                <span className="text-[10px] text-slate-400 bg-slate-800 border border-slate-700 px-2 py-0.5 rounded-full font-semibold">
                  + Vincular
                </span>
              </div>
            )}
          </div>
        </div>

        {/* ======================================================== */}
        {/* SEÇÃO 3: ENDEREÇO & LOCALIZAÇÃO */}
        {/* ======================================================== */}
        <div className="p-5 bg-slate-900/30">
          <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-cyan-400" />
            <span>Endereço & Localização</span>
          </h4>

          {client.address || client.city ? (
            <div className="bg-slate-800/60 p-3 rounded-2xl border border-slate-700/70 text-xs">
              {client.address && (
                <p className="font-medium text-slate-200 leading-relaxed">{client.address}</p>
              )}
              {client.city && (
                <p className="text-cyan-400 text-[11px] mt-1 font-semibold">
                  {[client.neighborhood, client.city].filter(Boolean).join(' • ')}
                </p>
              )}
            </div>
          ) : (
            <div
              onClick={() => setIsEditing(true)}
              className="p-3 rounded-2xl border border-dashed border-slate-700/80 bg-slate-900/30 hover:bg-slate-800/40 cursor-pointer text-slate-500 text-xs italic"
            >
              Endereço não informado. Clique para adicionar.
            </div>
          )}
        </div>

        {/* ======================================================== */}
        {/* SEÇÃO 4: MÍDIA, LINKS E DOCS (TABS DINÂMICAS) */}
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
              className={`flex-1 py-1.5 rounded-lg font-semibold transition-all flex items-center justify-center gap-1 ${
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
              className={`flex-1 py-1.5 rounded-lg font-semibold transition-all flex items-center justify-center gap-1 ${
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
              className={`flex-1 py-1.5 rounded-lg font-semibold transition-all flex items-center justify-center gap-1 ${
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
                      <span className="truncate max-w-[220px]">{item.url}</span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 ml-2" />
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
                            alt="Mídia"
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
                          <ExternalLink className="w-3.5 h-3.5" />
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
