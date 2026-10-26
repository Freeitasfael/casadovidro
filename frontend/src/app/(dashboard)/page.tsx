'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  FileSpreadsheet,
  Calendar,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
  Sparkles,
  Bot,
  User,
  Phone,
  RefreshCw,
} from 'lucide-react';
import { api } from '@/lib/api';

export default function DashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const res = await api.getStats();
      setStats(res.data);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 20000);
    return () => clearInterval(interval);
  }, []);

  const metrics = stats?.metrics || {
    activeConversations: 0,
    pendingQuotes: 0,
    quotesThisMonth: 0,
    visitsToday: 0,
    visitsUpcoming: 0,
    unreadNotifications: 0,
    whatsappConnected: false,
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Welcome & Quick Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Visão Geral Operacional
            </h2>
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
              Tempo Real
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Triagem automatizada, captura de orçamentos e agendamentos pelo WhatsApp
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-all text-xs flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>

          <Link
            href="/conversas"
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Abrir Central de Chat</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Card 1 */}
        <div className="glass-card rounded-2xl p-5 relative overflow-hidden transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Conversas em Andamento</span>
            <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
              <MessageSquare className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">
              {metrics.activeConversations}
            </span>
            <span className="text-[11px] text-emerald-400 font-medium flex items-center">
              <Bot className="w-3 h-3 mr-0.5 inline" /> IA Ativa
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Clientes em triagem ou aguardando resposta
          </p>
        </div>

        {/* Card 2 */}
        <div className="glass-card rounded-2xl p-5 relative overflow-hidden transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Orçamentos Pendentes</span>
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">
              {metrics.pendingQuotes}
            </span>
            <span className="text-[11px] text-amber-400 font-medium">Requer Atenção</span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Aguardando medição ou envio de proposta
          </p>
        </div>

        {/* Card 3 */}
        <div className="glass-card rounded-2xl p-5 relative overflow-hidden transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Visitas Técnicas Hoje</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
              <Calendar className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">
              {metrics.visitsToday}
            </span>
            <span className="text-[11px] text-slate-400 font-medium">
              +{metrics.visitsUpcoming} agendadas
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Sincronizado com Google Calendar
          </p>
        </div>

        {/* Card 4 */}
        <div className="glass-card rounded-2xl p-5 relative overflow-hidden transition-all duration-300">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-400">Orçamentos no Mês</span>
            <div className="w-9 h-9 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">
              {metrics.quotesThisMonth}
            </span>
            <span className="text-[11px] text-purple-400 font-medium flex items-center">
              <Sparkles className="w-3 h-3 mr-0.5 inline" /> Total capturado
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            Triagem automatizada via WhatsApp
          </p>
        </div>
      </div>

      {/* Two Column Layout: Recent Quotes & Upcoming Visits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Quotes */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Últimos Pedidos de Orçamento</h3>
              <p className="text-xs text-slate-400">Solicitações capturadas pelo assistente virtual</p>
            </div>
            <Link
              href="/orcamentos"
              className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 font-medium"
            >
              Ver todos <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {!stats?.recentQuotes || stats.recentQuotes.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Nenhum orçamento registrado ainda.
              </div>
            ) : (
              stats.recentQuotes.map((q: any) => (
                <div
                  key={q.id}
                  className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/50 flex items-center justify-between hover:bg-slate-800/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-200">
                        {q.client?.name || 'Cliente Sem Nome'}
                      </p>
                      <p className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-500" />
                        {q.client?.phone || 'Telefone não informado'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-700/80 text-slate-300 border border-slate-600/50">
                      {q.status}
                    </span>
                    <p className="text-[10px] text-slate-500 mt-1">
                      {new Date(q.createdAt).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Technical Visits */}
        <div className="glass-panel rounded-2xl p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-semibold text-white">Próximas Visitas Técnicas</h3>
              <p className="text-xs text-slate-400">Medições e conferências agendadas</p>
            </div>
            <Link
              href="/agenda"
              className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 font-medium"
            >
              Abrir agenda <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="space-y-3">
            {!stats?.upcomingVisits || stats.upcomingVisits.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                Nenhuma visita técnica agendada para os próximos dias.
              </div>
            ) : (
              stats.upcomingVisits.map((v: any) => (
                <div
                  key={v.id}
                  className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/50 flex items-center justify-between hover:bg-slate-800/70 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-slate-200">
                        {v.client?.name || 'Cliente'}
                      </p>
                      <p className="text-[11px] text-slate-400 truncate max-w-[200px] mt-0.5">
                        {v.address}
                      </p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="text-[11px] font-semibold text-emerald-400 block">
                      {new Date(v.scheduledAt).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <span className="text-[10px] text-slate-400 uppercase">
                      {v.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
