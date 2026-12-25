'use client';

import React, { useState, useEffect, Suspense } from 'react';
import {
  Settings,
  Building,
  Bot,
  Bell,
  Calendar,
  Save,
  CheckCircle2,
  Sliders,
  Shield,
  Users,
  Smartphone,
  RefreshCw,
  LogOut,
  ExternalLink,
  CalendarCheck,
  ArrowRightLeft,
  Key,
  AlertCircle,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { CompanySettings } from '@/types';

function ConfiguracoesContent() {
  const [activeTab, setActiveTab] = useState<'empresa' | 'ia' | 'notificacoes' | 'agenda' | 'regras'>('empresa');
  const [settings, setSettings] = useState<CompanySettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Form states
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');

  // AI state
  const [aiProvider, setAiProvider] = useState('gemini');
  const [aiModel, setAiModel] = useState('gemini-2.0-flash');
  const [aiApiKey, setAiApiKey] = useState('');
  const [aiSystemPrompt, setAiSystemPrompt] = useState('');
  const [aiTemperature, setAiTemperature] = useState(0.7);

  // Notifications state
  const [ownerWhatsapp, setOwnerWhatsapp] = useState('');
  const [notifyNewQuote, setNotifyNewQuote] = useState(true);
  const [notifyOldQuote, setNotifyOldQuote] = useState(true);
  const [notifyFileReceived, setNotifyFileReceived] = useState(true);
  const [notifyVisitBooked, setNotifyVisitBooked] = useState(true);
  const [notifyVisitChanged, setNotifyVisitChanged] = useState(true);
  const [notifyAiNeedsHelp, setNotifyAiNeedsHelp] = useState(true);
  const [notifyDisconnect, setNotifyDisconnect] = useState(true);

  // Calendar state
  const searchParams = useSearchParams();
  const [visitDuration, setVisitDuration] = useState(60);
  const [visitInterval, setVisitInterval] = useState(30);
  const [autoConfirmVisits, setAutoConfirmVisits] = useState(false);
  const [calendarConnected, setCalendarConnected] = useState(false);
  const [googleEmail, setGoogleEmail] = useState<string | null>(null);
  const [loadingGoogle, setLoadingGoogle] = useState(false);
  const [migrating, setMigrating] = useState(false);

  // WhatsApp Rules & Whitelist state
  const [allowGroups, setAllowGroups] = useState(false);
  const [testModeOnly, setTestModeOnly] = useState(true);
  const [allowedTestNumbers, setAllowedTestNumbers] = useState('553499161289, 5534984265379');

  const loadSettings = async () => {
    try {
      setLoading(true);
      const res = await api.getSettings();
      const s: CompanySettings = res.data;
      setSettings(s);

      setCompanyName(s.companyName || '');
      setPhone(s.phone || '');
      setAddress(s.address || '');

      setAiProvider(s.aiProvider || 'gemini');
      setAiModel(s.aiModel || 'gemini-2.0-flash');
      setAiSystemPrompt(s.aiSystemPrompt || '');
      setAiTemperature(s.aiTemperature ?? 0.7);

      setOwnerWhatsapp(s.ownerWhatsapp || '');
      setNotifyNewQuote(s.notifyNewQuote ?? true);
      setNotifyOldQuote(s.notifyOldQuote ?? true);
      setNotifyFileReceived(s.notifyFileReceived ?? true);
      setNotifyVisitBooked(s.notifyVisitBooked ?? true);
      setNotifyVisitChanged(s.notifyVisitChanged ?? true);
      setNotifyAiNeedsHelp(s.notifyAiNeedsHelp ?? true);
      setNotifyDisconnect(s.notifyDisconnect ?? true);

      setVisitDuration(s.visitDuration || 60);
      setVisitInterval(s.visitInterval || 30);
      setAutoConfirmVisits(s.autoConfirmVisits ?? false);

      setAllowGroups(s.allowGroups ?? false);
      setTestModeOnly(s.testModeOnly ?? true);
      setAllowedTestNumbers(s.allowedTestNumbers || '553499161289, 5534984265379');

      const calRes = await api.getCalendarStatus().catch(() => null);
      if (calRes) {
        setCalendarConnected(!!calRes.connected);
        setGoogleEmail(calRes.email || null);
      }
    } catch (err) {
      console.error('Failed to load settings:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['empresa', 'ia', 'notificacoes', 'agenda', 'regras'].includes(tabParam)) {
      setActiveTab(tabParam as any);
    }
    loadSettings();
  }, [searchParams]);

  const handleConnectGoogle = async () => {
    try {
      setLoadingGoogle(true);
      setFeedback(null);
      const res = await api.getCalendarAuthUrl();
      if (res?.url) {
        window.location.href = res.url;
      } else {
        setFeedback('Não foi possível gerar URL de autorização do Google.');
      }
    } catch (err: any) {
      setFeedback(`Erro ao conectar com Google: ${err.message}`);
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleDisconnectGoogle = async () => {
    if (!confirm('Deseja realmente desconectar a conta do Google Calendar?')) return;
    try {
      setLoadingGoogle(true);
      await api.disconnectCalendar();
      setCalendarConnected(false);
      setGoogleEmail(null);
      setFeedback('Conta do Google Calendar desconectada com sucesso.');
    } catch (err: any) {
      setFeedback(`Erro ao desconectar: ${err.message}`);
    } finally {
      setLoadingGoogle(false);
    }
  };

  const handleMigrateAppointments = async () => {
    try {
      setMigrating(true);
      setFeedback(null);
      const res = await api.syncAllCalendarAppointments();
      setFeedback(res.message || 'Sincronização de visitas concluída com sucesso!');
    } catch (err: any) {
      setFeedback(`Erro na sincronização: ${err.message}`);
    } finally {
      setMigrating(false);
    }
  };

  const handleSaveCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setFeedback(null);
      await api.updateSettings({ companyName, phone, address });
      setFeedback('Dados da empresa salvos com sucesso!');
    } catch (err: any) {
      setFeedback(`Erro: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAi = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setFeedback(null);
      await api.updateAiSettings({
        aiProvider,
        aiModel,
        aiApiKey: aiApiKey.trim() ? aiApiKey : undefined,
        aiSystemPrompt,
        aiTemperature,
      });
      setFeedback('Configurações de IA salvas com sucesso!');
    } catch (err: any) {
      setFeedback(`Erro: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveNotifications = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setFeedback(null);
      await api.updateNotificationSettings({
        ownerWhatsapp,
        notifyNewQuote,
        notifyOldQuote,
        notifyFileReceived,
        notifyVisitBooked,
        notifyVisitChanged,
        notifyAiNeedsHelp,
        notifyDisconnect,
      });
      setFeedback('Preferências de notificações salvas com sucesso!');
    } catch (err: any) {
      setFeedback(`Erro: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCalendar = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setFeedback(null);
      await api.updateCalendarSettings({
        visitDuration,
        visitInterval,
        autoConfirmVisits,
      });
      setFeedback('Configurações de agenda salvas com sucesso!');
    } catch (err: any) {
      setFeedback(`Erro: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRules = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSaving(true);
      setFeedback(null);
      await api.updateWhatsAppSettings({
        allowGroups,
        testModeOnly,
        allowedTestNumbers,
      });
      setFeedback('Regras e filtros do WhatsApp salvos com sucesso!');
    } catch (err: any) {
      setFeedback(`Erro: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Configurações do Sistema
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Parâmetros da vidraçaria, motor de IA, regras de grupo e modo de teste
          </p>
        </div>

        {/* No celular fica preso embaixo: o botão Salvar está longe do topo da página */}
        {feedback && (
          <div
            role="status"
            className={`fixed z-40 inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] lg:static px-3.5 py-3 lg:py-1.5 rounded-xl border text-xs flex items-center gap-2 shadow-xl lg:shadow-none ${
              feedback.startsWith('Erro')
                ? 'bg-rose-950 lg:bg-rose-500/10 border-rose-500/40 text-rose-200'
                : 'bg-emerald-950 lg:bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
            }`}
          >
            {feedback.startsWith('Erro') ? (
              <AlertCircle className="w-4 h-4 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            )}
            <span>{feedback}</span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-slate-800 pb-2 text-xs overflow-x-auto no-scrollbar -mx-4 px-4 sm:-mx-5 sm:px-5 md:-mx-6 md:px-6 lg:mx-0 lg:px-0">
        {[
          { id: 'empresa', label: 'Empresa', icon: Building },
          { id: 'regras', label: 'Regras & Grupos', icon: Shield },
          { id: 'ia', label: 'Inteligência Artificial', icon: Bot },
          { id: 'notificacoes', label: 'Notificações WhatsApp', icon: Bell },
          { id: 'agenda', label: 'Agenda & Visitas', icon: Calendar },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id as any);
                setFeedback(null);
              }}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold transition-all cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab: Regras WhatsApp & Grupos (NEW) */}
      {activeTab === 'regras' && (
        <form onSubmit={handleSaveRules} className="glass-panel rounded-3xl p-4 sm:p-6 border border-slate-800 max-w-3xl space-y-5 text-xs">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Shield className="w-4 h-4 text-cyan-400" />
              <span>Filtro de Teste & Controle de Atendimento</span>
            </h3>
            <p className="text-slate-400 text-xs mt-1">
              Controle exatamente quais números podem ser respondidos pela IA e impeça respostas indevidas em grupos.
            </p>
          </div>

          <div className="p-4 rounded-2xl bg-blue-500/5 border border-blue-500/20 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={testModeOnly}
                onChange={(e) => setTestModeOnly(e.target.checked)}
                className="w-5 h-5 shrink-0 mt-0.5 rounded accent-blue-500 focus:ring-0 bg-slate-800 border-slate-700"
              />
              <div>
                <span className="font-semibold text-white block">
                  Ativar Modo de Teste Restrito (Recomendado na fase de testes)
                </span>
                <span className="text-slate-400 text-[11px] block mt-0.5">
                  Quando ativo, a IA responderá EXCLUSIVAMENTE aos telefones autorizados abaixo. Qualquer outro contato que enviar mensagem será ignorado e não receberá respostas do robô.
                </span>
              </div>
            </label>

            {testModeOnly && (
              <div className="pt-2 sm:pl-7 space-y-1">
                <label className="block text-slate-300 font-medium text-xs">
                  Telefones Autorizados para Teste (separados por vírgula):
                </label>
                <input
                  type="text"
                  value={allowedTestNumbers}
                  onChange={(e) => setAllowedTestNumbers(e.target.value)}
                  placeholder="Ex: 553499161289, 5534984265379"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500 font-mono"
                />
                <p className="text-[11px] text-slate-500">
                  Os números informados (+55 34 9916-1289 e 34 98426-5379) já estão cadastrados na lista de permissão.
                </p>
              </div>
            )}
          </div>

          <div className="p-4 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={allowGroups}
                onChange={(e) => setAllowGroups(e.target.checked)}
                className="w-5 h-5 shrink-0 mt-0.5 rounded accent-blue-500 focus:ring-0 bg-slate-800 border-slate-700"
              />
              <div>
                <span className="font-semibold text-white block">
                  Permitir que a IA responda mensagens em Grupos
                </span>
                <span className="text-slate-400 text-[11px] block mt-0.5">
                  Deixe <strong className="text-rose-400">DESMARCADO</strong> para que a IA ignore mensagens de grupos automaticamente, evitando que o robô responda tudo o que as pessoas conversam em grupos.
                </span>
              </div>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-md shadow-blue-600/30 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Salvar Regras de Atendimento</span>
          </button>
        </form>
      )}

      {/* Tab: Empresa */}
      {activeTab === 'empresa' && (
        <form onSubmit={handleSaveCompany} className="glass-panel rounded-3xl p-4 sm:p-6 border border-slate-800 max-w-2xl space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-medium mb-1">Nome Fantasia da Empresa</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Telefone / WhatsApp Comercial</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Endereço da Loja / Showroom</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-md shadow-blue-600/30 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Salvar Informações</span>
          </button>
        </form>
      )}

      {/* Tab: IA */}
      {activeTab === 'ia' && (
        <form onSubmit={handleSaveAi} className="glass-panel rounded-3xl p-4 sm:p-6 border border-slate-800 max-w-3xl space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-medium mb-1">Provedor de IA</label>
              <select
                value={aiProvider}
                onChange={(e) => setAiProvider(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
              >
                <option value="gemini">Google Gemini (Recomendado)</option>
                <option value="openai">OpenAI ChatGPT</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">Modelo de Linguagem</label>
              <input
                type="text"
                value={aiModel}
                onChange={(e) => setAiModel(e.target.value)}
                placeholder="gemini-2.0-flash ou gpt-4o-mini"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">Chave de API (API Key)</label>
            <div className="relative">
              <input
                type="password"
                placeholder={settings?.hasAiKey ? '•••••••••••••••• (Chave cadastrada)' : 'Insira sua chave de API'}
                value={aiApiKey}
                onChange={(e) => setAiApiKey(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500 font-mono"
              />
              <Key className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-slate-300 font-medium">Temperatura (Criatividade): {aiTemperature}</label>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={aiTemperature}
              onChange={(e) => setAiTemperature(parseFloat(e.target.value))}
              className="w-full accent-blue-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-medium mb-1">
              Prompt de Sistema (Personalidade e Regras da IA)
            </label>
            <textarea
              rows={6}
              value={aiSystemPrompt}
              onChange={(e) => setAiSystemPrompt(e.target.value)}
              placeholder="Você é o assistente virtual da Vidraçaria Modelo. Seja cordial, pergunte o tipo de serviço, dimensões aproximadas e ofereça visita técnica..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-md shadow-blue-600/30 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Salvar Configuração de IA</span>
          </button>
        </form>
      )}

      {/* Tab: Notificações */}
      {activeTab === 'notificacoes' && (
        <form onSubmit={handleSaveNotifications} className="glass-panel rounded-3xl p-4 sm:p-6 border border-slate-800 max-w-2xl space-y-5 text-xs">
          <div>
            <label className="block text-slate-300 font-medium mb-1">
              WhatsApp do Proprietário (para receber alertas instantâneos)
            </label>
            <input
              type="text"
              placeholder="Ex: 5534984265379"
              value={ownerWhatsapp}
              onChange={(e) => setOwnerWhatsapp(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500 font-mono"
            />
          </div>

          <div className="space-y-3 pt-2">
            <h4 className="text-xs font-semibold text-white">Gatilhos de Notificação Automática</h4>

            {[
              { label: 'Novo Orçamento Identificado', checked: notifyNewQuote, setter: setNotifyNewQuote },
              { label: 'Arquivo / Planta / PDF Recebido', checked: notifyFileReceived, setter: setNotifyFileReceived },
              { label: 'Visita Técnica Agendada pelo Cliente', checked: notifyVisitBooked, setter: setNotifyVisitBooked },
              { label: 'Visita Técnica Remarcada ou Cancelada', checked: notifyVisitChanged, setter: setNotifyVisitChanged },
              { label: 'IA Precisa de Ajuda Humana (Dúvida complexa)', checked: notifyAiNeedsHelp, setter: setNotifyAiNeedsHelp },
              { label: 'Instância do WhatsApp Desconectada', checked: notifyDisconnect, setter: setNotifyDisconnect },
            ].map((item, idx) => (
              <label key={idx} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-900/60 border border-slate-800 hover:bg-slate-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={item.checked}
                  onChange={(e) => item.setter(e.target.checked)}
                  className="w-5 h-5 shrink-0 rounded accent-blue-500 focus:ring-0 bg-slate-800 border-slate-700"
                />
                <span className="text-slate-200">{item.label}</span>
              </label>
            ))}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-md shadow-blue-600/30 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>Salvar Alertas</span>
          </button>
        </form>
      )}

      {/* Tab: Agenda */}
      {activeTab === 'agenda' && (
        <div className="space-y-6 max-w-3xl text-xs">
          {/* Card: Google Calendar OAuth Integration */}
          <div className="glass-panel rounded-3xl p-4 sm:p-6 border border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 shrink-0 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white shadow-md shadow-blue-500/20">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white flex flex-wrap items-center gap-x-2 gap-y-1">
                    Sincronização Google Calendar
                    {calendarConnected ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                        Conectado
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-800 text-slate-400 border border-slate-700">
                        Desconectado
                      </span>
                    )}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Permite que a IA crie e consulte visitas técnicas direto na sua agenda do Google
                  </p>
                </div>
              </div>

              {calendarConnected ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConnectGoogle}
                    disabled={loadingGoogle}
                    className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5 text-blue-400" />
                    <span>Trocar de Conta</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleDisconnectGoogle}
                    disabled={loadingGoogle}
                    className="px-3 py-1.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Desconectar</span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleConnectGoogle}
                  disabled={loadingGoogle}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-xs shadow-lg shadow-white/10 flex items-center gap-2 transition-all cursor-pointer"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  <span>{loadingGoogle ? 'Abrindo Google...' : 'Fazer Login com Google'}</span>
                </button>
              )}
            </div>

            {calendarConnected ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-2xl bg-slate-900/60 border border-slate-800 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 break-words">
                    <span className="text-[11px] text-slate-400 block">Conta Google Vinculada</span>
                    <span className="text-xs font-semibold text-white font-mono">
                      {googleEmail || 'Conta Google autenticada'}
                    </span>
                  </div>
                  <div className="px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-400 text-[11px] font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Sincronização Ativa</span>
                  </div>
                </div>

                {/* Migration Feature */}
                <div className="p-4 rounded-2xl bg-blue-500/5 border border-blue-500/20 space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 mt-0.5">
                      <CalendarCheck className="w-4 h-4" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-xs font-bold text-white">Migrar / Sincronizar Visitas para esta Conta</h4>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                        Se você trocou de e-mail ou possui visitas agendadas no sistema que ainda não aparecem na sua nova agenda do Google, clique abaixo para exportá-las com 1 clique sem perder nada.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleMigrateAppointments}
                    disabled={migrating}
                    className="w-full py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md shadow-blue-600/20"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${migrating ? 'animate-spin' : ''}`} />
                    <span>{migrating ? 'Sincronizando visitas...' : 'Sincronizar Visitas do Sistema com este Google Calendar'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-2xl bg-slate-900/40 border border-slate-800/80 text-slate-400 text-[11px] leading-relaxed">
                💡 <strong className="text-slate-300">Como funciona:</strong> Ao fazer login com o Google, o bot terá permissão para verificar seus horários livres e registrar as visitas técnicas agendadas pelos clientes no WhatsApp diretamente no seu aplicativo Google Agenda.
              </div>
            )}
          </div>

          {/* Form: Agenda Parameters */}
          <form onSubmit={handleSaveCalendar} className="glass-panel rounded-3xl p-4 sm:p-6 border border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-white mb-2">Parâmetros das Visitas Técnicas</h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Duração da Visita (minutos)</label>
                <input
                  type="number"
                  value={visitDuration}
                  onChange={(e) => setVisitDuration(parseInt(e.target.value) || 60)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Intervalo Entre Visitas (minutos)</label>
                <input
                  type="number"
                  value={visitInterval}
                  onChange={(e) => setVisitInterval(parseInt(e.target.value) || 30)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 p-3 rounded-xl bg-slate-900/60 border border-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={autoConfirmVisits}
                onChange={(e) => setAutoConfirmVisits(e.target.checked)}
                className="w-5 h-5 shrink-0 rounded accent-blue-500 focus:ring-0 bg-slate-800 border-slate-700"
              />
              <span className="text-slate-200">Confirmar automaticamente visitas marcadas sem aprovação manual</span>
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto py-2.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-md shadow-blue-600/30 flex items-center gap-2 transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Parâmetros da Agenda</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default function ConfiguracoesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-slate-400">Carregando configurações...</div>}>
      <ConfiguracoesContent />
    </Suspense>
  );
}
