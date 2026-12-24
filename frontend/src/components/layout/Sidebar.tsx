'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  MessageSquare,
  FileSpreadsheet,
  CalendarDays,
  BrainCircuit,
  QrCode,
  Settings,
  Users,
  LogOut,
  X,
} from 'lucide-react';
import { api, removeAuthToken } from '@/lib/api';
import { useCurrentUser } from '@/lib/currentUser';

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Conversas & Chat', href: '/conversas', icon: MessageSquare },
  { name: 'Orçamentos', href: '/orcamentos', icon: FileSpreadsheet },
  { name: 'Agenda de Visitas', href: '/agenda', icon: CalendarDays },
  { name: 'Base de Conhecimento', href: '/base-conhecimento', icon: BrainCircuit },
  { name: 'WhatsApp Conexão', href: '/whatsapp', icon: QrCode },
  { name: 'Configurações', href: '/configuracoes', icon: Settings },
];

interface SidebarProps {
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function Sidebar({ mobileOpen = false, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const user = useCurrentUser();
  const items =
    user.role === 'admin'
      ? [...navigation, { name: 'Usuários', href: '/usuarios', icon: Users }]
      : navigation;

  const handleLogout = async () => {
    // Encerra a sessão no servidor; sem internet, sai mesmo assim
    await api.logout().catch(() => {});
    removeAuthToken();
    if (onCloseMobile) onCloseMobile();
    router.push('/login');
  };

  const renderNavContent = (isMobile = false) => (
    <>
      {/* Brand Header */}
      <div className="p-4 flex items-center justify-between border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white p-1 flex items-center justify-center shadow-lg shadow-blue-500/20 overflow-hidden border border-slate-700/80 shrink-0">
            <img src="/logo.png" alt="Casa do Vidro" className="w-full h-full object-contain" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-base tracking-tight text-white leading-tight truncate">
                Casa do Vidro
              </span>
            </div>
            <p className="text-[10px] text-cyan-400 font-medium truncate">Sistema de Atendimento</p>
          </div>
        </div>

        {isMobile && onCloseMobile && (
          <button
            onClick={onCloseMobile}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
        {items.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={isMobile && onCloseMobile ? onCloseMobile : undefined}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-200 group ${
                isActive
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              <Icon
                className={`w-5 h-5 transition-transform duration-200 group-hover:scale-110 ${
                  isActive ? 'text-white' : 'text-slate-400 group-hover:text-cyan-400'
                }`}
              />
              <span className="flex-1 truncate">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* Footer / Account / Logout */}
      <div className="p-4 border-t border-slate-800/80 space-y-3">
        <Link
          href="/minha-conta"
          onClick={isMobile && onCloseMobile ? onCloseMobile : undefined}
          title="Minha conta e senha"
          className="flex items-center gap-3 px-2 py-1.5 rounded-lg hover:bg-slate-800/60 transition-colors"
        >
          <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-xs font-semibold text-slate-300 shrink-0">
            {user.name.slice(0, 2).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-slate-200 truncate">{user.name}</p>
            <p className="text-[11px] text-slate-500 truncate">Minha conta e senha</p>
          </div>
        </Link>

        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium text-slate-400 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all duration-200 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Encerrar Sessão</span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* 1. Desktop Fixed Sidebar */}
      <aside className="hidden lg:flex w-64 glass-panel border-r border-slate-800 flex-col h-screen sticky top-0 z-30 select-none">
        {renderNavContent(false)}
      </aside>

      {/* 2. Mobile Drawer Overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 lg:hidden animate-in fade-in duration-200"
          onClick={onCloseMobile}
        />
      )}

      {/* 3. Mobile Slide-out Aside */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] glass-panel border-r border-slate-800 bg-[#090d16]/98 flex flex-col h-full select-none transition-transform duration-300 ease-in-out lg:hidden shadow-2xl ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {renderNavContent(true)}
      </aside>
    </>
  );
}
