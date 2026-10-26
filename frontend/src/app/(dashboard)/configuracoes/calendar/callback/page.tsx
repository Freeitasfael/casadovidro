'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processando autorização com o Google...');

  useEffect(() => {
    const code = searchParams.get('code');
    const error = searchParams.get('error');

    if (error) {
      setStatus('error');
      setMessage(`Autorização cancelada ou recusada pelo Google: ${error}`);
      return;
    }

    if (!code) {
      setStatus('error');
      setMessage('Código de autorização não encontrado na resposta do Google.');
      return;
    }

    const processOAuth = async () => {
      try {
        const res = await api.submitCalendarCallback(code);
        setStatus('success');
        setMessage(res?.message || 'Google Calendar conectado com sucesso!');
        setTimeout(() => {
          router.push('/configuracoes?tab=agenda');
        }, 2000);
      } catch (err: any) {
        setStatus('error');
        setMessage(err.message || 'Falha ao concluir autenticação com o Google.');
      }
    };

    processOAuth();
  }, [searchParams, router]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="glass-panel max-w-md w-full p-8 rounded-3xl border border-slate-800 text-center space-y-4">
        {status === 'loading' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-blue-500/10 border border-blue-500/30 flex items-center justify-center mx-auto text-blue-400 animate-spin">
              <Loader2 className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-white">Conectando ao Google Calendar</h3>
            <p className="text-xs text-slate-400">{message}</p>
          </>
        )}

        {status === 'success' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-white">Conectado com Sucesso!</h3>
            <p className="text-xs text-slate-300">{message}</p>
            <p className="text-[11px] text-slate-500">Redirecionando de volta para as configurações...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="w-14 h-14 rounded-2xl bg-rose-500/10 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
              <AlertCircle className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold text-white">Falha na Conexão</h3>
            <p className="text-xs text-rose-300">{message}</p>
            <button
              onClick={() => router.push('/configuracoes?tab=agenda')}
              className="mt-4 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer transition-all"
            >
              Voltar para Configurações
            </button>
          </>
        )}
      </div>
    </div>
  );
}

export default function GoogleCalendarCallbackPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-slate-400">Carregando...</div>}>
      <CallbackContent />
    </Suspense>
  );
}
