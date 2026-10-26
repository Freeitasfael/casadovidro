import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Casa do Vidro - Sistema Inteligente de Atendimento WhatsApp & Gestão',
  description: 'Automatização completa de triagem, orçamentos, projetos em PDF e agendamento de visitas técnicas pelo WhatsApp para Casa do Vidro.',
  icons: {
    icon: '/logo.png',
    apple: '/logo.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR" className="dark h-full">
      <body className="min-h-full bg-[#090d16] text-slate-100 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
