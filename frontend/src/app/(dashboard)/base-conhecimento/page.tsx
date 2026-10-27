'use client';

import React, { useState, useEffect } from 'react';
import {
  BrainCircuit,
  Plus,
  UploadCloud,
  FileText,
  Trash2,
  CheckCircle,
  AlertCircle,
  X,
  File,
  Sparkles,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react';
import { api } from '@/lib/api';
import { KnowledgeDoc } from '@/types';

export default function BaseConhecimentoPage() {
  const [docs, setDocs] = useState<KnowledgeDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [manualModal, setManualModal] = useState(false);
  const [fileModal, setFileModal] = useState(false);

  // Manual form state
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [saving, setSaving] = useState(false);

  // File upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileTitle, setFileTitle] = useState('');

  const loadDocs = async () => {
    try {
      setLoading(true);
      const res = await api.getKnowledge();
      setDocs(res.data || []);
    } catch (err) {
      console.error('Error loading knowledge:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDocs();
  }, []);

  const handleCreateManual = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    try {
      setSaving(true);
      await api.addManualKnowledge({ title, content });
      setTitle('');
      setContent('');
      setManualModal(false);
      await loadDocs();
    } catch (err: any) {
      alert(err.message || 'Falha ao salvar documento');
    } finally {
      setSaving(false);
    }
  };

  const handleUploadFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) return;

    try {
      setSaving(true);
      const formData = new FormData();
      formData.append('file', selectedFile);
      if (fileTitle) formData.append('title', fileTitle);

      await api.uploadKnowledgeFile(formData);
      setSelectedFile(null);
      setFileTitle('');
      setFileModal(false);
      await loadDocs();
    } catch (err: any) {
      alert(err.message || 'Falha ao fazer upload do arquivo');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja realmente excluir este documento da base de conhecimento?')) return;
    try {
      await api.deleteKnowledge(id);
      await loadDocs();
    } catch (err: any) {
      alert(err.message || 'Falha ao excluir documento');
    }
  };

  const handleToggleActive = async (doc: KnowledgeDoc) => {
    try {
      await api.updateKnowledge(doc.id, { isActive: !doc.isActive });
      setDocs(docs.map((d) => (d.id === doc.id ? { ...d, isActive: !d.isActive } : d)));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-2xl font-bold text-white tracking-tight">
              Base de Conhecimento da IA
            </h2>
            <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center gap-1">
              <Sparkles className="w-3 h-3" /> RAG Especializado
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Alimente a IA com normas técnicas de vidros, prazos, catálogos e respostas da sua vidraçaria
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setFileModal(true)}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-xs border border-slate-700/80 flex items-center gap-2 transition-all cursor-pointer"
          >
            <UploadCloud className="w-4 h-4 text-cyan-400" />
            <span>Subir PDF / Arquivo</span>
          </button>

          <button
            onClick={() => setManualModal(true)}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-xs shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Informação / FAQ</span>
          </button>
        </div>
      </div>

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {docs.length === 0 ? (
          <div className="col-span-full py-16 text-center glass-panel rounded-2xl border border-slate-800">
            <BrainCircuit className="w-12 h-12 text-slate-600 mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-300">Nenhum documento cadastrado</p>
            <p className="text-xs text-slate-500 mt-1">
              Adicione manuais ou faça upload de tabelas para que a IA consulte nas conversas.
            </p>
          </div>
        ) : (
          docs.map((doc) => (
            <div
              key={doc.id}
              className={`glass-card rounded-2xl p-5 border transition-all flex flex-col justify-between ${
                doc.isActive ? 'border-slate-800 hover:border-blue-500/30' : 'border-slate-850 opacity-60'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20">
                    {doc.type}
                  </span>

                  <button
                    onClick={() => handleToggleActive(doc)}
                    className="text-xs font-semibold flex items-center gap-1 text-slate-400 hover:text-white"
                  >
                    {doc.isActive ? (
                      <span className="text-emerald-400 flex items-center gap-1">
                        <CheckCircle className="w-3.5 h-3.5" /> Ativo na IA
                      </span>
                    ) : (
                      <span className="text-slate-500">Inativo</span>
                    )}
                  </button>
                </div>

                <h4 className="text-sm font-bold text-white mt-3 line-clamp-1">{doc.title}</h4>
                <p className="text-xs text-slate-400 mt-2 line-clamp-4 leading-relaxed font-mono text-[11px] bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                  {doc.content || '[Arquivo anexado aguardando indexação detalhada]'}
                </p>
              </div>

              <div className="pt-3 mt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-500">
                <span>{new Date(doc.createdAt).toLocaleDateString('pt-BR')}</span>

                <button
                  onClick={() => handleDelete(doc.id)}
                  className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                  title="Excluir"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Manual FAQ Modal */}
      {manualModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-lg glass-panel rounded-2xl sm:rounded-3xl border border-slate-700 p-4 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Adicionar Conhecimento à IA</h3>
              <button
                onClick={() => setManualModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateManual} className="py-4 space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Título do Tópico</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Tabela de Prazos de Instalação para Box Blindex"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Conteúdo Explicativo / Regras</label>
                <textarea
                  required
                  rows={6}
                  placeholder="Instruções claras que a IA usará ao conversar com os clientes..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setManualModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-md shadow-blue-600/30"
                >
                  {saving ? 'Salvando...' : 'Salvar no Conhecimento'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* File Upload Modal */}
      {fileModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="w-full max-w-md glass-panel rounded-2xl sm:rounded-3xl border border-slate-700 p-4 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <h3 className="text-base font-bold text-white">Upload de Catálogo / Documento</h3>
              <button
                onClick={() => setFileModal(false)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUploadFile} className="py-4 space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-medium mb-1">Título de Referência (Opcional)</label>
                <input
                  type="text"
                  placeholder="Ex: Catálogo Esquadrias Linha Suprema 2026"
                  value={fileTitle}
                  onChange={(e) => setFileTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1">Selecione o Arquivo (PDF ou TXT)</label>
                <input
                  type="file"
                  required
                  accept=".pdf,.txt,.docx"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  className="w-full p-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-300 text-xs"
                />
              </div>

              <div className="pt-3 border-t border-slate-800 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setFileModal(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving || !selectedFile}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-md shadow-blue-600/30"
                >
                  {saving ? 'Enviando...' : 'Fazer Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
