'use client';

import React from 'react';

interface WhatsAppMediaModalProps {
  mediaUrl: string | null;
  onClose: () => void;
}

export const WhatsAppMediaModal: React.FC<WhatsAppMediaModalProps> = ({ mediaUrl, onClose }) => {
  if (!mediaUrl) return null;
  
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      {/* Botão Fechar no canto superior direito */}
      <button 
        onClick={onClose}
        className="absolute top-[calc(1rem+env(safe-area-inset-top))] right-4 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 p-2.5 rounded-full transition-colors cursor-pointer"
        aria-label="Fechar visualização"
      >
        ✕
      </button>
      <div className="max-w-4xl max-h-[90vh] flex flex-col items-center">
        <img 
          src={mediaUrl} 
          alt="Visualização" 
          className="max-h-[80vh] w-auto object-contain rounded-xl shadow-2xl"
        />
        <div className="mt-3 flex gap-3">
          <a 
            href={mediaUrl} 
            download="whatsapp-media" 
            className="px-4 py-3 bg-white/20 hover:bg-white/30 text-white rounded-lg text-xs font-semibold backdrop-blur-md cursor-pointer transition-colors"
          >
            Baixar Arquivo
          </a>
        </div>
      </div>
    </div>
  );
};
