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

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 glass-panel border-t border-slate-800/90 bg-[#090d16]/95 backdrop-blur-xl px-2 flex items-center justify-around select-none">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = pathname === item.href;

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex flex-col items-center justify-center py-1 px-3 rounded-xl transition-all ${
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
            <span className="text-[10px] font-medium mt-0.5 tracking-tight">
              {item.name}
            </span>
          </Link>
        );
      })}

      {/* Button to open full drawer with Configurações, WhatsApp, Base de Conhecimento, etc. */}
      <button
        onClick={onOpenMenu}
        type="button"
        className="flex flex-col items-center justify-center py-1 px-3 rounded-xl text-slate-400 hover:text-slate-200 transition-all cursor-pointer"
        aria-label="Abrir Menu Completo"
      >
        <div className="p-1 rounded-lg hover:bg-slate-800/60">
          <Menu className="w-5 h-5" />
        </div>
        <span className="text-[10px] font-medium mt-0.5 tracking-tight">
          Mais
        </span>
      </button>
    </nav>
  );
}
