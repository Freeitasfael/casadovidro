'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { Sidebar } from '@/components/layout/Sidebar';
import { Header } from '@/components/layout/Header';
import { BottomNav } from '@/components/layout/BottomNav';
import { api, getAuthToken } from '@/lib/api';
import { CurrentUserContext } from '@/lib/currentUser';
import { PanelUser } from '@/types';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<PanelUser | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      router.replace('/login');
      return;
    }
    api
      .me()
      .then((res) => {
        setError(null);
        setUser(res.admin);
      })
      .catch((err) => setError(err.message));
  }, [router]);

  // Senha provisória: só a tela de troca fica disponível
  const mustChange = !!user?.mustChangePassword && pathname !== '/minha-conta';
  useEffect(() => {
    if (mustChange) router.replace('/minha-conta');
  }, [mustChange, router]);

  if (!user || mustChange) {
    if (error) {
      return (
        <div className="min-h-screen bg-[#090d16] flex flex-col items-center justify-center gap-4 p-4 text-center text-sm text-slate-300">
          <p>Não foi possível conectar ao servidor. Ele pode estar iniciando.</p>
          <button
            onClick={() => window.location.reload()}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium cursor-pointer"
          >
            Tentar de novo
          </button>
        </div>
      );
    }
    return (
      <div className="min-h-screen bg-[#090d16] flex items-center justify-center text-slate-400">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (user.mustChangePassword) {
    return (
      <CurrentUserContext.Provider value={user}>
        <main className="min-h-screen bg-[#090d16] flex items-center justify-center p-4">{children}</main>
      </CurrentUserContext.Provider>
    );
  }

  return (
    <CurrentUserContext.Provider value={user}>
    <div className="flex min-h-screen bg-[#090d16]">
      {/* Desktop Sidebar & Mobile Drawer Overlay */}
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header onOpenMobileMenu={() => setMobileMenuOpen(true)} />
        <main className="flex-1 p-3 sm:p-5 md:p-6 lg:p-8 pb-20 lg:pb-8 overflow-y-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <BottomNav onOpenMenu={() => setMobileMenuOpen(true)} />
    </div>
    </CurrentUserContext.Provider>
  );
}
