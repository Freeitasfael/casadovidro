'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Calendar,
  MessageSquare,
  Eye,
} from 'lucide-react';
import { api } from '@/lib/api';
import { formatPhone, statusLabel } from '@/lib/labels';
import { QuoteRequest, QuoteStatus } from '@/types';
import { Modal } from '@/components/ui/Modal';
import { StatusBadge } from '@/components/ui/StatusBadge';

const STATUSES: QuoteStatus[] = [
  'EM_TRIAGEM',
  'AGUARDANDO_INFORMACOES',
  'AGUARDANDO_VISITA',
  'VISITA_AGENDADA',
  'AGUARDANDO_ORCAMENTO',
  'ENCAMINHADO',
  'FINALIZADO',
];

export default function OrcamentosPage() {
  const [quotes, setQuotes] = useState<QuoteRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [selectedQuote, setSelectedQuote] = useState<QuoteRequest | null>(null);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [savingStatus, setSavingStatus] = useState(false);

  const loadQuotes = async () => {
    try {
      setLoading(true);
      const res = await api.getQuotes({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      setQuotes(res.quotes || res.data || []);
    } catch (err) {
      console.error('Error loading quotes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuotes();
  }, [statusFilter]);

  const handleOpenDetail = (quote: QuoteRequest) => {
    setSelectedQuote(quote);
    setModalOpen(true);
  };

  const handleUpdateStatus = async (newStatus: QuoteStatus) => {
    if (!selectedQuote) return;
    try {
      setSavingStatus(true);
      await api.updateQuote(selectedQuote.id, { status: newStatus });
      setSelectedQuote({ ...selectedQuote, status: newStatus });
      await loadQuotes();
    } catch (err) {
      console.error('Failed to update quote status:', err);
    } finally {
      setSavingStatus(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="space-y-4 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Gestão de Pedidos de Orçamento
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Triagem automatizada, projetos em PDF, medições e encaminhamentos
          </p>
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar -mx-4 px-4 sm:-mx-5 sm:px-5 md:-mx-6 md:px-6 lg:mx-0 lg:px-0 lg:flex-wrap">
          {['ALL', ...STATUSES].map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={statusFilter === id}
              onClick={() => setStatusFilter(id)}
              className={`px-3.5 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white'
              }`}
            >
              {id === 'ALL' ? 'Todos' : statusLabel(id)}
            </button>
          ))}
        </div>
      </div>

      {/* Quotes Table/List */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        {/* Cartões no celular e tablet */}
        <div className="lg:hidden divide-y divide-slate-800/80">
          {quotes.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              Nenhum orçamento encontrado com o filtro selecionado.
            </div>
          ) : (
            quotes.map((q) => (
              <div
                key={q.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenDetail(q)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleOpenDetail(q);
                }}
                className="p-4 hover:bg-slate-800/40 active:bg-slate-800/60 transition-colors space-y-2 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-white text-sm break-words">{q.client?.name || 'Cliente Sem Nome'}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{formatPhone(q.client?.phone)}</p>
                  </div>
                  <StatusBadge status={q.status} />
                </div>

                <div className="flex items-start justify-between gap-3 text-xs">
                  <span className="font-semibold text-cyan-400">
                    {q.serviceType || 'Serviço sob medida'}
                  </span>
                  <span className="text-[11px] text-slate-500 shrink-0">
                    {new Date(q.createdAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  {q.hasProject && (
                    <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[11px]">
                      Projeto/Planta
                    </span>
                  )}
                  {q.hasMeasurements && (
                    <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 text-[11px]">
                      Medidas
                    </span>
                  )}
                  {q.needsVisit && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[11px]">
                      Visita Necessária
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Tabela no computador */}
        <div className="hidden lg:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[11px] border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4 font-semibold">Cliente</th>
                <th className="py-3.5 px-4 font-semibold">Tipo de Serviço</th>
                <th className="py-3.5 px-4 font-semibold">Checklist Técnico</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold">Data</th>
                <th className="py-3.5 px-4 font-semibold text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-slate-300">
              {quotes.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-500 text-xs">
                    Nenhum orçamento encontrado com o filtro selecionado.
                  </td>
                </tr>
              ) : (
                quotes.map((q) => (
                  <tr
                    key={q.id}
                    className="hover:bg-slate-850/40 transition-colors cursor-pointer"
                    onClick={() => handleOpenDetail(q)}
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-white">{q.client?.name || 'Cliente Sem Nome'}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{formatPhone(q.client?.phone)}</p>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-cyan-400">
                      {q.serviceType || 'Não especificado'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        {q.hasProject && (
                          <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[11px]">
                            Projeto/Planta
                          </span>
                        )}
                        {q.hasMeasurements && (
                          <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 text-[11px]">
                            Medidas
                          </span>
                        )}
                        {q.needsVisit && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[11px]">
                            Visita Necessária
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={q.status} />
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {new Date(q.createdAt).toLocaleDateString('pt-BR')}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDetail(q);
                        }}
                        aria-label="Ver detalhes"
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Details & Action Modal */}
      {modalOpen && selectedQuote && (
        <Modal
          title={selectedQuote.client?.name || 'Cliente'}
          subtitle={formatPhone(selectedQuote.client?.phone)}
          onClose={() => setModalOpen(false)}
        >
            <div className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                <span className="text-[11px] text-slate-400 block font-medium">Tipo de Serviço</span>
                <span className="text-sm font-semibold text-white mt-0.5 block">
                  {selectedQuote.serviceType || 'Serviço sob medida'}
                </span>
              </div>

              {/* Technical indicators */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800">
                  <span className="text-[11px] text-slate-400">Possui Projeto / Planta</span>
                  <p className="text-xs font-semibold text-slate-200 mt-1">
                    {selectedQuote.hasProject ? '✅ Sim' : 'Não enviado'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800">
                  <span className="text-[11px] text-slate-400">Medições do Cliente</span>
                  <p className="text-xs font-semibold text-slate-200 mt-1">
                    {selectedQuote.hasMeasurements ? '✅ Informadas' : 'Pendentes'}
                  </p>
                </div>
              </div>

              {/* Status Updater */}
              <div>
                <label htmlFor="quote-status" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Atualizar Situação do Orçamento
                </label>
                <select
                  id="quote-status"
                  value={selectedQuote.status}
                  onChange={(e) => handleUpdateStatus(e.target.value as QuoteStatus)}
                  disabled={savingStatus}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  {STATUSES.map((id) => (
                    <option key={id} value={id}>
                      {statusLabel(id)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
                <Link
                  href="/agenda"
                  className="flex-1 py-3 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 font-medium text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Agendar Visita</span>
                </Link>

                <Link
                  href={`/conversas?c=${selectedQuote.conversationId}`}
                  className="flex-1 py-3 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs flex items-center justify-center gap-2 transition-colors shadow-md shadow-blue-600/20"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Ver conversa</span>
                </Link>
              </div>
            </div>
        </Modal>
      )}
    </div>
  );
}
