'use client';

import React, { useState } from 'react';
import { KeyRound, LogOut } from 'lucide-react';
import { api, removeAuthToken } from '@/lib/api';
import { MIN_PASSWORD, useCurrentUser } from '@/lib/currentUser';

const inputClass =
  'w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:border-blue-500';

export default function MinhaContaPage() {
  const user = useCurrentUser();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDone(false);
    if (next !== confirm) return setError('A confirmação não é igual à nova senha');

    try {
      setSaving(true);
      await api.changePassword({ currentPassword: current, newPassword: next });
      if (user.mustChangePassword) {
        window.location.href = '/';
        return;
      }
      setCurrent('');
      setNext('');
      setConfirm('');
      setDone(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await api.logout().catch(() => {});
    removeAuthToken();
    window.location.href = '/login';
  };

  const field = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
    autoComplete: string
  ) => (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-slate-300 mb-1.5">
        {label}
      </label>
      <input
        id={id}
        type={show ? 'text' : 'password'}
        required
        minLength={id === 'atual' ? undefined : MIN_PASSWORD}
        maxLength={72}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputClass}
      />
    </div>
  );

  return (
    <div className="w-full max-w-md space-y-5">
      <div>
        <h2 className="text-xl font-bold text-white">
          {user.mustChangePassword ? 'Crie sua nova senha' : 'Minha conta'}
        </h2>
        <p className="text-sm text-slate-400 mt-1">
          {user.mustChangePassword
            ? `Olá, ${user.name}. Troque a senha provisória para entrar no painel.`
            : `${user.name} · ${user.email} · ${user.role === 'admin' ? 'Administrador' : 'Atendente'}`}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="glass-panel rounded-2xl border border-slate-800 p-5 space-y-4">
        <h3 className="text-sm font-semibold text-slate-200 flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-cyan-400" /> Trocar minha senha
        </h3>

        {field(
          'atual',
          user.mustChangePassword ? 'Senha provisória' : 'Senha atual',
          current,
          setCurrent,
          'current-password'
        )}
        {field('nova', `Nova senha (mínimo ${MIN_PASSWORD} caracteres)`, next, setNext, 'new-password')}
        {field('confirmar', 'Repita a nova senha', confirm, setConfirm, 'new-password')}

        <label className="flex items-center gap-2 text-xs text-slate-400 cursor-pointer">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
          Mostrar senhas
        </label>

        {error && (
          <p role="alert" className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
            {error}
          </p>
        )}
        {done && (
          <p role="status" className="text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2">
            Senha trocada. Os outros aparelhos conectados foram desconectados.
          </p>
        )}

        <button
          type="submit"
          disabled={saving}
          className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer"
        >
          {saving ? 'Salvando...' : 'Salvar nova senha'}
        </button>
      </form>

      {user.mustChangePassword && (
        <button
          onClick={handleLogout}
          className="flex items-center gap-2 mx-auto text-xs text-slate-400 hover:text-slate-200 cursor-pointer"
        >
          <LogOut className="w-4 h-4" /> Sair
        </button>
      )}
    </div>
  );
}
