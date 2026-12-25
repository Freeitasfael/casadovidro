'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  FileSpreadsheet,
  Calendar,
  TrendingUp,
  ArrowUpRight,
  Phone,
  RefreshCw,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatPhone } from '@/lib/labels';
import { StatusBadge } from '@/components/ui/StatusBadge';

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

  const cards = [
    {
      label: 'Conversas em andamento',
      value: metrics.activeConversations,
      hint: 'IA ativa',
      description: 'Clientes em triagem ou aguardando resposta',
      href: '/conversas',
      icon: MessageSquare,
      tone: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
      hintColor: 'text-emerald-400',
    },
    {
      label: 'Orçamentos pendentes',
      value: metrics.pendingQuotes,
      hint: 'requer atenção',
      description: 'Aguardando medição ou envio de proposta',
      href: '/orcamentos',
      icon: FileSpreadsheet,
      tone: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
      hintColor: 'text-amber-400',
    },
    {
      label: 'Visitas técnicas hoje',
      value: metrics.visitsToday,
      hint: `+${metrics.visitsUpcoming} agendadas`,
      description: 'Sincronizado com Google Calendar',
      href: '/agenda',
      icon: Calendar,
      tone: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
      hintColor: 'text-slate-400',
    },
    {
      label: 'Orçamentos no mês',
      value: metrics.quotesThisMonth,
      hint: 'total capturado',
      description: 'Triagem automatizada via WhatsApp',
      href: '/orcamentos',
      icon: TrendingUp,
      tone: 'bg-purple-500/10 border-purple-500/20 text-purple-400',
      hintColor: 'text-purple-400',
    },
  ];

  return (
    <div className="space-y-5 sm:space-y-8 animate-in fade-in duration-300">
      {/* Welcome & Quick Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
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
            className="px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700/60 transition-all text-xs flex items-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Atualizar</span>
          </button>

          <Link
            href="/conversas"
            className="flex-1 sm:flex-none justify-center whitespace-nowrap min-h-11 lg:min-h-0 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Abrir Central de Chat</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className="glass-card rounded-2xl p-4 sm:p-5 flex flex-col transition-all duration-300"
          >
            <div className="flex items-start justify-between gap-2">
              <span className="text-xs font-medium text-slate-300 leading-snug">{card.label}</span>
              <div className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${card.tone}`}>
                <card.icon className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-auto pt-3 flex flex-wrap items-baseline gap-x-2">
              <span className="text-3xl font-extrabold text-white">{card.value}</span>
              <span className={`text-xs font-medium ${card.hintColor}`}>{card.hint}</span>
            </div>
            <p className="hidden sm:block text-xs text-slate-500 mt-2">{card.description}</p>
          </Link>
        ))}
      </div>

      {/* Two Column Layout: Recent Quotes & Upcoming Visits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Quotes */}
        <div className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-800">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Últimos Pedidos de Orçamento</h3>
              <p className="text-xs text-slate-400">Solicitações capturadas pelo assistente virtual</p>
            </div>
            <Link
              href="/orcamentos"
              className="min-h-11 lg:min-h-0 shrink-0 text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 font-medium"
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
                <Link
                  key={q.id}
                  href={`/conversas?c=${q.conversationId}`}
                  className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/50 flex items-center justify-between gap-3 hover:bg-slate-800/70 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 shrink-0 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-400">
                      <FileSpreadsheet className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-200 truncate">
                        {q.client?.name || 'Cliente Sem Nome'}
                      </p>
                      <p className="text-xs text-slate-400 flex items-center gap-1.5 mt-0.5">
                        <Phone className="w-3 h-3 text-slate-500" />
                        {formatPhone(q.client?.phone) || 'Telefone não informado'}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <StatusBadge status={q.status} />
                    <p className="text-[11px] text-slate-500 mt-1">
                      {new Date(q.createdAt).toLocaleDateString('pt-BR')}
                    </p>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Technical Visits */}
        <div className="glass-panel rounded-2xl p-4 sm:p-6 border border-slate-800">
          <div className="flex items-center justify-between gap-3 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Próximas Visitas Técnicas</h3>
              <p className="text-xs text-slate-400">Medições e conferências agendadas</p>
            </div>
            <Link
              href="/agenda"
              className="min-h-11 lg:min-h-0 shrink-0 text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 font-medium"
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
                  className="p-3.5 rounded-xl bg-slate-800/40 border border-slate-700/50 flex items-center justify-between gap-3 hover:bg-slate-800/70 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 shrink-0 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-200 truncate">
                        {v.client?.name || 'Cliente'}
                      </p>
                      <p className="text-xs text-slate-400 truncate mt-0.5">
                        {v.address}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-xs font-semibold text-emerald-400 block mb-1">
                      {new Date(v.scheduledAt).toLocaleDateString('pt-BR', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <StatusBadge status={v.status} />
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
