'use client';

import React, { useState, useEffect } from 'react';
import {
  QrCode,
  Wifi,
  WifiOff,
  RefreshCw,
  LogOut,
  Send,
  CheckCircle2,
  AlertCircle,
  Smartphone,
  ShieldCheck,
} from 'lucide-react';
import { api } from '@/lib/api';

export default function WhatsAppConnectionPage() {
  const [statusData, setStatusData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const [testNumber, setTestNumber] = useState('');
  const [testMessage, setTestMessage] = useState('Olá! Esta é uma mensagem de teste da Casa do Vidro.');
  const [testSending, setTestSending] = useState(false);
  const [testFeedback, setTestFeedback] = useState<string | null>(null);
  const [qrCountdown, setQrCountdown] = useState(35);

  const loadStatus = async () => {
    try {
      setLoading(true);
      const res = await api.getWhatsAppStatus();
      setStatusData(res.data);
    } catch (err) {
      console.error('Failed to load WhatsApp status:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
    const interval = setInterval(loadStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (statusData?.status === 'connected' || !statusData?.qrCode) {
      setQrCountdown(35);
      return;
    }

    const timer = setInterval(() => {
      setQrCountdown((prev) => {
        if (prev <= 1) {
          handleConnect();
          return 35;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [statusData?.status, statusData?.qrCode]);

  const handleConnect = async () => {
    try {
      setReconnecting(true);
      const res = await api.connectWhatsApp();
      if (res?.data?.qrcode) {
        setStatusData((prev: any) => ({
          ...prev,
          status: 'connecting',
          qrCode: res.data.qrcode,
        }));
      }
      await loadStatus();
    } catch (err: any) {
      alert(err.message || 'Falha ao iniciar conexão');
    } finally {
      setReconnecting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!confirm('Deseja realmente desconectar a instância do WhatsApp?')) return;
    try {
      await api.disconnectWhatsApp();
      await loadStatus();
    } catch (err: any) {
      alert(err.message || 'Falha ao desconectar');
    }
  };

  const handleSendTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!testNumber.trim()) return;

    try {
      setTestSending(true);
      setTestFeedback(null);
      await api.sendTestMessage(testNumber, testMessage);
      setTestFeedback('Mensagem de teste enviada com sucesso!');
    } catch (err: any) {
      setTestFeedback(`Erro: ${err.message || 'Falha no envio'}`);
    } finally {
      setTestSending(false);
    }
  };

  const isConnected = statusData?.status === 'connected';

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-800">
        <div>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            Conexão WhatsApp
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Emparelhamento da instância Evolution API / Baileys para automação contínua
          </p>
        </div>

        <button
          onClick={loadStatus}
          disabled={loading}
          className="p-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-2 border border-slate-700/80 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Sincronizar Status</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left Card: Connection Status & QR Code */}
        <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                  isConnected ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                }`}
              >
                {isConnected ? <Wifi className="w-5 h-5" /> : <WifiOff className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Status da Conexão</h3>
                <p className="text-xs text-slate-400">
                  Instância: <span className="font-mono text-cyan-400">{statusData?.instanceName || 'vidracaria-bot'}</span>
                </p>
              </div>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border ${
                isConnected
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                  : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
              }`}
            >
              {isConnected ? 'Conectado' : 'Desconectado'}
            </span>
          </div>

          {isConnected ? (
            <div className="p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h4 className="text-sm font-bold text-white">Instância Ativa e Operando</h4>
              <p className="text-xs text-slate-300">
                Número Conectado: <span className="font-semibold text-emerald-300 font-mono">{statusData?.connectedNumber || 'Ativo'}</span>
              </p>
              <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                O bot está pronto para responder clientes e registrar orçamentos 24 horas por dia.
              </p>

              <div className="pt-2">
                <button
                  onClick={handleDisconnect}
                  className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-semibold flex items-center gap-2 mx-auto transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Desconectar Instância</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="p-6 rounded-2xl bg-slate-900/60 border border-slate-800 text-center space-y-4">
              <p className="text-xs text-slate-300">
                Abra seu WhatsApp no celular &gt; <strong>Aparelhos Conectados</strong> &gt; <strong>Conectar Aparelho</strong> e aponte para o QR Code abaixo:
              </p>

              <div className="w-64 h-64 mx-auto bg-white p-3 rounded-2xl shadow-xl flex flex-col items-center justify-center border">
                {statusData?.qrCode ? (
                  <>
                    <img
                      src={statusData.qrCode.startsWith('data:') ? statusData.qrCode : `data:image/png;base64,${statusData.qrCode}`}
                      alt="Escaneie o QR Code"
                      className="w-full h-full object-contain"
                    />
                    <p className="text-xs text-slate-500 mt-2 font-medium">
                      O código expira em <span className="font-bold text-emerald-600">{qrCountdown}s</span>
                    </p>
                  </>
                ) : (
                  <div className="text-slate-500 text-xs flex flex-col items-center">
                    <QrCode className="w-10 h-10 mb-2 opacity-40" />
                    <span>Clique em Gerar QR Code</span>
                  </div>
                )}
              </div>

              <button
                onClick={handleConnect}
                disabled={reconnecting}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-md shadow-blue-600/30 flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${reconnecting ? 'animate-spin' : ''}`} />
                <span>{reconnecting ? 'Gerando...' : 'Gerar / Atualizar QR Code'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Right Card: Test Message & Diagnostics */}
        <div className="glass-panel rounded-3xl p-6 border border-slate-800 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Smartphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Disparo de Teste</h3>
              <p className="text-xs text-slate-400">Envie uma mensagem instantânea para validar a saída</p>
            </div>
          </div>

          <form onSubmit={handleSendTest} className="space-y-4 text-xs">
            <div>
              <label className="block text-slate-300 font-medium mb-1">
                Número de Destino (com DDD)
              </label>
              <input
                type="text"
                required
                placeholder="Ex: 34 98426-5379 (código 55 inserido automaticamente)"
                value={testNumber}
                onChange={(e) => setTestNumber(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500 font-mono"
              />
              <p className="text-[10px] text-slate-500 mt-1">
                Pode digitar com ou sem DDD/55 (ex: 34 98426-5379 ou 34 9916-1289).
              </p>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1">
                Texto de Teste
              </label>
              <textarea
                rows={3}
                value={testMessage}
                onChange={(e) => setTestMessage(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            {testFeedback && (
              <div
                className={`p-3 rounded-xl text-xs flex items-center gap-2 border ${
                  testFeedback.includes('Erro')
                    ? 'bg-rose-500/10 text-rose-300 border-rose-500/20'
                    : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/20'
                }`}
              >
                <span>{testFeedback}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={testSending || !isConnected}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-600 hover:from-blue-500 hover:to-cyan-500 text-white font-semibold text-xs shadow-md shadow-blue-500/30 flex items-center justify-center gap-2 transition-all disabled:opacity-50 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{testSending ? 'Disparando...' : 'Enviar Mensagem de Teste'}</span>
            </button>
          </form>

          <div className="pt-4 border-t border-slate-800 space-y-2">
            <h4 className="text-xs font-semibold text-slate-200">Recomendações Operacionais</h4>
            <ul className="text-[11px] text-slate-400 space-y-1 list-disc list-inside">
              <li>Mantenha a VPS conectada à internet continuamente.</li>
              <li>A Evolution API mantém a sessão salva mesmo após reinicializações.</li>
              <li>Todas as mensagens recebidas são gravadas com auditoria e timestamp.</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
