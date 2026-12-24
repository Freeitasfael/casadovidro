'use client';

import React, { useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Pencil, UserCheck, UserPlus, UserX, X } from 'lucide-react';
import { api } from '@/lib/api';
import { MIN_PASSWORD, generatePassword, useCurrentUser } from '@/lib/currentUser';
import { PanelUser } from '@/types';

type Dialog =
  | { kind: 'create' }
  | { kind: 'edit'; user: PanelUser }
  | { kind: 'password'; user: PanelUser }
  | { kind: 'deactivate'; user: PanelUser }
  | { kind: 'credentials'; name: string; email: string; password: string };

const inputClass =
  'w-full px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:border-blue-500 disabled:opacity-60';
const actionClass =
  'flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-slate-300 bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 cursor-pointer';

const TITLES: Record<Dialog['kind'], string> = {
  create: 'Novo usuário',
  edit: 'Editar usuário',
  password: 'Redefinir senha',
  deactivate: 'Desativar acesso',
  credentials: 'Dados de acesso',
};

export default function UsuariosPage() {
  const me = useCurrentUser();
  const [users, setUsers] = useState<PanelUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState<string | null>(null);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [form, setForm] = useState({ name: '', email: '', role: 'user', password: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = async () => {
    try {
      const res = await api.getUsers();
      setUsers(res.users);
      setPageError(null);
    } catch (err: any) {
      setPageError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (me.role === 'admin') load();
  }, [me.role]);

  const open = (next: Dialog) => {
    setError(null);
    setCopied(false);
    if (next.kind === 'create') setForm({ name: '', email: '', role: 'user', password: generatePassword() });
    if (next.kind === 'edit') {
      setForm({ name: next.user.name, email: next.user.email, role: next.user.role, password: '' });
    }
    if (next.kind === 'password') setForm((f) => ({ ...f, password: generatePassword() }));
    setDialog(next);
  };

  const run = async (action: () => Promise<Dialog | null>) => {
    try {
      setSaving(true);
      setError(null);
      const next = await action();
      await load();
      setCopied(false);
      setDialog(next);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dialog) return;
    if (dialog.kind === 'create') {
      run(async () => {
        const { user } = await api.createUser(form);
        return { kind: 'credentials', name: user.name, email: user.email, password: form.password };
      });
    } else if (dialog.kind === 'edit') {
      const { name, email, role } = form;
      run(async () => {
        await api.updateUser(dialog.user.id, { name, email, role });
        // Atualiza o nome exibido no menu
        if (dialog.user.id === me.id) window.location.reload();
        return null;
      });
    } else if (dialog.kind === 'password') {
      run(async () => {
        await api.resetUserPassword(dialog.user.id, form.password);
        return {
          kind: 'credentials',
          name: dialog.user.name,
          email: dialog.user.email,
          password: form.password,
        };
      });
    } else if (dialog.kind === 'deactivate') {
      run(async () => {
        await api.updateUser(dialog.user.id, { active: false });
        return null;
      });
    }
  };

  const reactivate = async (user: PanelUser) => {
    try {
      await api.updateUser(user.id, { active: true });
      await load();
    } catch (err: any) {
      setPageError(err.message);
    }
  };

  if (me.role !== 'admin') {
    return <p className="text-sm text-slate-400">Somente administradores podem gerenciar usuários.</p>;
  }

  const passwordField = (
    <div>
      <label htmlFor="senha" className="block text-xs font-medium text-slate-300 mb-1.5">
        Senha provisória
      </label>
      <div className="flex gap-2">
        <input
          id="senha"
          required
          minLength={MIN_PASSWORD}
          maxLength={72}
          autoComplete="off"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          className={`${inputClass} font-mono`}
        />
        <button
          type="button"
          onClick={() => setForm({ ...form, password: generatePassword() })}
          className={actionClass}
        >
          Gerar outra
        </button>
      </div>
      <p className="text-[11px] text-slate-500 mt-1.5">A pessoa cria a própria senha no próximo acesso.</p>
    </div>
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-white">Usuários</h2>
          <p className="text-sm text-slate-400 mt-1">Quem pode entrar no painel.</p>
        </div>
        <button
          onClick={() => open({ kind: 'create' })}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
        >
          <UserPlus className="w-4 h-4" /> Novo usuário
        </button>
      </div>

      {pageError && (
        <p role="alert" className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
          {pageError}
        </p>
      )}

      <div className="glass-panel rounded-2xl border border-slate-800 divide-y divide-slate-800/80">
        {loading && <p className="p-5 text-sm text-slate-400">Carregando...</p>}
        {users.map((user) => (
          <div key={user.id} data-user={user.email} className="p-4 flex flex-wrap items-center gap-3">
            <div className={`flex-1 min-w-[200px] ${user.active ? '' : 'opacity-50'}`}>
              <p className="text-sm font-semibold text-slate-100 break-words">
                {user.name}
                {user.id === me.id && <span className="text-xs font-normal text-slate-500"> (você)</span>}
              </p>
              <p className="text-xs text-slate-400 break-all">{user.email}</p>
              <p className="text-[11px] text-slate-500 mt-1">
                {user.role === 'admin' ? 'Administrador' : 'Atendente'}
                {' · '}
                {!user.active
                  ? 'Acesso desativado'
                  : user.lastLoginAt
                    ? `Último acesso em ${new Date(user.lastLoginAt).toLocaleString('pt-BR', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}`
                    : 'Nunca entrou'}
                {user.active && user.mustChangePassword && ' · Senha provisória'}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => open({ kind: 'edit', user })} className={actionClass}>
                <Pencil className="w-3.5 h-3.5" /> Editar
              </button>
              {user.id !== me.id && user.active && (
                <>
                  <button onClick={() => open({ kind: 'password', user })} className={actionClass}>
                    <KeyRound className="w-3.5 h-3.5" /> Redefinir senha
                  </button>
                  <button onClick={() => open({ kind: 'deactivate', user })} className={actionClass}>
                    <UserX className="w-3.5 h-3.5" /> Desativar
                  </button>
                </>
              )}
              {!user.active && (
                <button onClick={() => reactivate(user)} className={actionClass}>
                  <UserCheck className="w-3.5 h-3.5" /> Reativar
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {dialog && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <form
            role="dialog"
            aria-modal="true"
            aria-label={TITLES[dialog.kind]}
            onSubmit={handleSubmit}
            className="w-full max-w-md max-h-full overflow-y-auto bg-[#0f172a] rounded-2xl border border-slate-700 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">{TITLES[dialog.kind]}</h3>
              <button
                type="button"
                onClick={() => setDialog(null)}
                aria-label="Fechar"
                className="p-1.5 rounded-lg text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {(dialog.kind === 'create' || dialog.kind === 'edit') && (
              <>
                <div>
                  <label htmlFor="nome" className="block text-xs font-medium text-slate-300 mb-1.5">Nome</label>
                  <input
                    id="nome"
                    required
                    minLength={2}
                    maxLength={100}
                    autoComplete="off"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="email" className="block text-xs font-medium text-slate-300 mb-1.5">E-mail</label>
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="off"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="perfil" className="block text-xs font-medium text-slate-300 mb-1.5">Perfil</label>
                  <select
                    id="perfil"
                    value={form.role}
                    disabled={dialog.kind === 'edit' && dialog.user.id === me.id}
                    onChange={(e) => setForm({ ...form, role: e.target.value })}
                    className={inputClass}
                  >
                    <option value="user">Atendente: usa o painel</option>
                    <option value="admin">Administrador: também gerencia usuários</option>
                  </select>
                </div>
              </>
            )}

            {dialog.kind === 'password' && (
              <p className="text-sm text-slate-300">
                {dialog.user.name} sairá do painel em todos os aparelhos e precisará da senha abaixo para entrar.
              </p>
            )}
            {(dialog.kind === 'create' || dialog.kind === 'password') && passwordField}

            {dialog.kind === 'deactivate' && (
              <p className="text-sm text-slate-300">
                {dialog.user.name} sairá do painel agora e não conseguirá mais entrar. Você pode reativar depois.
              </p>
            )}

            {dialog.kind === 'credentials' && (
              <>
                <p className="text-sm text-slate-300">
                  Envie estes dados para {dialog.name}. A senha não aparece de novo depois que você fechar.
                </p>
                <div className="rounded-xl bg-slate-900 border border-slate-700 p-3 text-sm text-slate-100 space-y-1 break-all">
                  <p>E-mail: {dialog.email}</p>
                  <p>
                    Senha provisória: <span className="font-mono">{dialog.password}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await navigator.clipboard.writeText(
                      `Painel Casa do Vidro: ${window.location.origin}\nE-mail: ${dialog.email}\nSenha provisória: ${dialog.password}`
                    );
                    setCopied(true);
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
                >
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                  {copied ? 'Copiado' : 'Copiar dados de acesso'}
                </button>
              </>
            )}

            {error && (
              <p role="alert" className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-xl px-3 py-2">
                {error}
              </p>
            )}

            {dialog.kind !== 'credentials' && (
              <button
                type="submit"
                disabled={saving}
                className={`w-full py-2.5 rounded-xl disabled:opacity-50 text-white text-sm font-semibold cursor-pointer ${
                  dialog.kind === 'deactivate' ? 'bg-rose-600 hover:bg-rose-500' : 'bg-blue-600 hover:bg-blue-500'
                }`}
              >
                {saving
                  ? 'Salvando...'
                  : { create: 'Criar usuário', edit: 'Salvar', password: 'Redefinir senha', deactivate: 'Desativar acesso' }[
                      dialog.kind
                    ]}
              </button>
            )}
          </form>
        </div>
      )}
    </div>
  );
}
