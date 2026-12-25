'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  MessageSquare,
  FileSpreadsheet,
  CalendarDays,
  Menu,
} from 'lucide-react';

interface BottomNavProps {
  onOpenMenu: () => void;
}

export function BottomNav({ onOpenMenu }: BottomNavProps) {
  const pathname = usePathname();

  const navItems = [
    { name: 'Dashboard', href: '/', icon: LayoutDashboard },
    { name: 'Conversas', href: '/conversas', icon: MessageSquare },
    { name: 'Orçamentos', href: '/orcamentos', icon: FileSpreadsheet },
    { name: 'Agenda', href: '/agenda', icon: CalendarDays },
  ];

  // Páginas que só existem dentro do menu "Mais"
  const inMenu = !navItems.some((item) => item.href === pathname);

  return (
    <nav
      aria-label="Navegação principal"
      className="lg:hidden shrink-0 z-30 border-t border-slate-800 bg-[#0c1220] px-1 flex items-stretch select-none safe-bottom"
    >
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={isActive ? 'page' : undefined}
            className={`flex-1 min-w-0 h-16 flex flex-col items-center justify-center rounded-xl transition-colors ${
              isActive
                ? 'text-cyan-400'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <div
              className={`p-1 rounded-lg transition-colors ${
                isActive ? 'bg-cyan-500/10' : ''
              }`}
            >
              <Icon className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-medium mt-0.5 tracking-tight">
              {item.name}
            </span>
          </Link>
        );
      })}

      {/* Button to open full drawer with Configurações, WhatsApp, Base de Conhecimento, etc. */}
      <button
        onClick={onOpenMenu}
        type="button"
        className={`flex-1 min-w-0 h-16 flex flex-col items-center justify-center rounded-xl transition-colors cursor-pointer ${
          inMenu ? 'text-cyan-400' : 'text-slate-400 hover:text-slate-200'
        }`}
        aria-label="Abrir Menu Completo"
      >
        <div className={`p-1 rounded-lg ${inMenu ? 'bg-cyan-500/10' : ''}`}>
          <Menu className="w-5 h-5" />
        </div>
        <span className="text-[11px] font-medium mt-0.5 tracking-tight">
          Mais
        </span>
      </button>
    </nav>
  );
}
