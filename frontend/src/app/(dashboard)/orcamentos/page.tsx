'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  FileSpreadsheet,
  Search,
  Filter,
  CheckCircle,
  Clock,
  Calendar,
  Phone,
  MessageSquare,
  ArrowRight,
  Eye,
  Edit3,
  X,
  FileCheck,
  Ruler,
  Building2,
} from 'lucide-react';
import { api } from '@/lib/api';
import { QuoteRequest, QuoteStatus } from '@/types';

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
      setQuotes(res.quotes || []);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Gestão de Pedidos de Orçamento
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Triagem automatizada, projetos em PDF, medições e encaminhamentos
          </p>
        </div>

        {/* Status Filters */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs no-scrollbar">
          {[
            { id: 'ALL', label: 'Todos' },
            { id: 'EM_TRIAGEM', label: 'Em Triagem' },
            { id: 'AGUARDANDO_INFORMACOES', label: 'Aguardando Dados' },
            { id: 'AGUARDANDO_VISITA', label: 'Aguardando Visita' },
            { id: 'VISITA_AGENDADA', label: 'Visita Agendada' },
            { id: 'AGUARDANDO_ORCAMENTO', label: 'Aguardando Orçamento' },
            { id: 'ENCAMINHADO', label: 'Encaminhado' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setStatusFilter(item.id)}
              className={`px-3 py-1.5 rounded-xl font-medium whitespace-nowrap transition-colors ${
                statusFilter === item.id
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quotes Table/List */}
      <div className="glass-panel rounded-2xl border border-slate-800 overflow-hidden shadow-xl">
        {/* Mobile Cards List (< sm) */}
        <div className="sm:hidden divide-y divide-slate-800/80">
          {quotes.length === 0 ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              Nenhum orçamento encontrado com o filtro selecionado.
            </div>
          ) : (
            quotes.map((q) => (
              <div
                key={q.id}
                onClick={() => handleOpenDetail(q)}
                className="p-4 hover:bg-slate-800/40 transition-colors space-y-2 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-bold text-white text-sm">{q.client?.name || 'Cliente Sem Nome'}</p>
                    <p className="text-xs text-slate-400 font-mono mt-0.5">{q.client?.phone}</p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                    {q.status}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-cyan-400">
                    {q.serviceType || 'Serviço sob medida'}
                  </span>
                  <span className="text-[10px] text-slate-500">
                    {new Date(q.createdAt).toLocaleDateString('pt-BR')}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  {q.hasProject && (
                    <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px]">
                      Projeto/Planta
                    </span>
                  )}
                  {q.hasMeasurements && (
                    <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 text-[10px]">
                      Medidas
                    </span>
                  )}
                  {q.needsVisit && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px]">
                      Visita Necessária
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table (>= sm) */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-900/80 text-slate-400 uppercase tracking-wider text-[10px] border-b border-slate-800">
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
                      <p className="text-[11px] text-slate-400 mt-0.5">{q.client?.phone}</p>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-cyan-400">
                      {q.serviceType || 'Não especificado'}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-2">
                        {q.hasProject && (
                          <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px]">
                            Projeto/Planta
                          </span>
                        )}
                        {q.hasMeasurements && (
                          <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 text-[10px]">
                            Medidas
                          </span>
                        )}
                        {q.needsVisit && (
                          <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px]">
                            Visita Necessária
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-slate-800 text-slate-300 border border-slate-700">
                        {q.status}
                      </span>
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
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-lg glass-panel rounded-2xl sm:rounded-3xl border border-slate-700 p-4 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {selectedQuote.client?.name || 'Cliente'}
                  </h3>
                  <p className="text-xs text-slate-400">{selectedQuote.client?.phone}</p>
                </div>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="py-4 space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/60 border border-slate-800">
                <span className="text-[11px] text-slate-400 block font-medium">Tipo de Serviço</span>
                <span className="text-sm font-semibold text-white mt-0.5 block">
                  {selectedQuote.serviceType || 'Serviço sob medida'}
                </span>
              </div>

              {/* Technical indicators */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800">
                  <span className="text-[10px] text-slate-400">Possui Projeto / Planta</span>
                  <p className="text-xs font-semibold text-slate-200 mt-1">
                    {selectedQuote.hasProject ? '✅ Sim (Arquivo Anexo)' : '❌ Não'}
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/40 border border-slate-800">
                  <span className="text-[10px] text-slate-400">Medições do Cliente</span>
                  <p className="text-xs font-semibold text-slate-200 mt-1">
                    {selectedQuote.hasMeasurements ? '✅ Informadas' : '❌ Pendente'}
                  </p>
                </div>
              </div>

              {/* Status Updater */}
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Atualizar Situação do Orçamento
                </label>
                <select
                  value={selectedQuote.status}
                  onChange={(e) => handleUpdateStatus(e.target.value as QuoteStatus)}
                  disabled={savingStatus}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  <option value="EM_TRIAGEM">EM_TRIAGEM</option>
                  <option value="AGUARDANDO_INFORMACOES">AGUARDANDO_INFORMACOES</option>
                  <option value="AGUARDANDO_VISITA">AGUARDANDO_VISITA</option>
                  <option value="VISITA_AGENDADA">VISITA_AGENDADA</option>
                  <option value="AGUARDANDO_ORCAMENTO">AGUARDANDO_ORCAMENTO</option>
                  <option value="ENCAMINHADO">ENCAMINHADO (Proprietário)</option>
                  <option value="FINALIZADO">FINALIZADO</option>
                </select>
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
                <Link
                  href="/agenda"
                  className="flex-1 py-2.5 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 font-medium text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <Calendar className="w-4 h-4" />
                  <span>Agendar Visita</span>
                </Link>

                <Link
                  href="/conversas"
                  className="flex-1 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs flex items-center justify-center gap-2 transition-colors shadow-md shadow-blue-600/20"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Ver no WhatsApp</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
