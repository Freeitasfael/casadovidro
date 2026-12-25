'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Bell, Check, Wifi, WifiOff, Menu } from 'lucide-react';
import { api } from '@/lib/api';
import { NotificationItem } from '@/types';

interface HeaderProps {
  onOpenMobileMenu?: () => void;
}

export function Header({ onOpenMobileMenu }: HeaderProps) {
  const [whatsappConnected, setWhatsappConnected] = useState<boolean | null>(null);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [loading, setLoading] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  // Fecha as notificações ao tocar fora ou apertar Esc
  useEffect(() => {
    if (!showNotifications) return;
    const onPointer = (e: PointerEvent) => {
      if (!popoverRef.current?.contains(e.target as Node)) setShowNotifications(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowNotifications(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [showNotifications]);

  const fetchStatus = async () => {
    try {
      const res = await api.getWhatsAppStatus();
      setWhatsappConnected(res.data?.status === 'connected');
    } catch {
      setWhatsappConnected(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const [countRes, listRes] = await Promise.all([
        api.getUnreadCount(),
        api.getNotifications(false),
      ]);
      setUnreadCount(countRes.data?.count || 0);
      setNotifications(listRes.data || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchStatus();
    fetchNotifications();
    const interval = setInterval(() => {
      fetchStatus();
      fetchNotifications();
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      setLoading(true);
      await api.markAllNotificationsRead();
      setUnreadCount(0);
      await fetchNotifications();
    } finally {
      setLoading(false);
    }
  };

  return (
    <header className="shrink-0 relative z-20 border-b border-slate-800 bg-[#0c1220] safe-top">
      <div className="h-14 sm:h-16 px-2 sm:px-6 flex items-center justify-between gap-2">
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Mobile Hamburger Menu Button */}
        {onOpenMobileMenu && (
          <button
            onClick={onOpenMobileMenu}
            className="lg:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
            aria-label="Abrir menu lateral"
          >
            <Menu className="w-5 h-5" />
          </button>
        )}

        <h1 className="text-sm sm:text-base font-semibold text-slate-100 flex items-center gap-1.5 sm:gap-2 truncate">
          <span>Casa do Vidro</span>
          <span className="hidden sm:inline text-xs font-normal text-slate-400">
            | Painel de Atendimento
          </span>
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* WhatsApp Live Status Pill */}
        <Link
          href="/whatsapp"
          className={`flex items-center gap-1.5 sm:gap-2 px-3 h-10 lg:h-8 rounded-full text-xs font-medium border transition-colors ${
            whatsappConnected === true
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
              : 'bg-rose-500/10 text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
          }`}
          title={whatsappConnected ? 'WhatsApp Conectado' : 'WhatsApp Desconectado'}
        >
          <span className="relative flex h-2 w-2 shrink-0">
            {whatsappConnected && (
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            )}
            <span
              className={`relative inline-flex rounded-full h-2 w-2 ${
                whatsappConnected ? 'bg-emerald-500' : 'bg-rose-500'
              }`}
            ></span>
          </span>
          {whatsappConnected ? (
            <span className="flex items-center gap-1">
              <Wifi className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">WhatsApp Online</span>
            </span>
          ) : (
            <span className="flex items-center gap-1">
              <WifiOff className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline">WhatsApp Desconectado</span>
            </span>
          )}
        </Link>

        {/* Notifications Popover */}
        <div className="relative" ref={popoverRef}>
          <button
            aria-expanded={showNotifications}
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 rounded-xl bg-slate-800/60 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-700/60 transition-all relative cursor-pointer"
            title="Notificações"
            aria-label="Notificações"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-blue-500 text-white text-[11px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-bounce">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-80 sm:w-88 bg-[#0c1220] rounded-2xl border border-slate-700 shadow-2xl p-4 z-50 animate-in fade-in zoom-in-95 duration-150 max-w-[calc(100vw-1rem)]">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <span className="font-semibold text-sm text-slate-200">Notificações</span>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    disabled={loading}
                    className="text-xs text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer"
                  >
                    <Check className="w-3 h-3" /> Marcar todas
                  </button>
                )}
              </div>

              <div className="max-h-[60dvh] sm:max-h-72 overflow-y-auto overscroll-contain divide-y divide-slate-800/60 py-1">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-500">
                    Nenhuma notificação no momento.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif.id}
                      className={`py-2.5 px-1 transition-colors ${
                        !notif.readAt ? 'bg-blue-500/5' : ''
                      }`}
                    >
                      <p className="text-xs font-semibold text-slate-200">{notif.title}</p>
                      <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{notif.content}</p>
                      <span className="text-[11px] text-slate-500 mt-1 block">
                        {new Date(notif.createdAt).toLocaleTimeString('pt-BR', {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </header>
  );
}
