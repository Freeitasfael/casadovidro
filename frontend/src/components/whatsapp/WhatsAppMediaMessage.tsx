'use client';

import React from 'react';

interface WhatsAppMediaMessageProps {
  message: {
    id?: string | null;
    evolution_message_id?: string | null;
    externalId?: string | null;
    message_type?: string | null;
    type?: string | null;
    content?: string | null;
    mediaUrl?: string | null;
  };
  onPreviewImage: (url: string) => void;
}

export const WhatsAppMediaMessage: React.FC<WhatsAppMediaMessageProps> = ({ message, onPreviewImage }) => {
  const messageId = message.evolution_message_id || message.externalId || message.id;
  const mediaUrl = message.mediaUrl?.startsWith('http') || message.mediaUrl?.startsWith('/api')
    ? message.mediaUrl
    : `/api/whatsapp/media/${messageId}`;

  const msgType = (message.message_type || message.type || '').toLowerCase();
  const isImage = msgType === 'image' || message.content === '[Imagem]' || (message.content && message.content.toLowerCase().includes('.jpg'));
  const isAudio = msgType === 'audio' || message.content === '[Áudio]';

  // Legenda de verdade; "[Imagem]" e nomes de arquivo são só marcadores
  const caption =
    message.content && !/^\[.*\]$/.test(message.content) && !/\.jpe?g$/i.test(message.content)
      ? message.content
      : null;

  if (isImage) {
    return (
      <>
      <div 
        onClick={() => onPreviewImage(mediaUrl)} 
        className="cursor-pointer group relative rounded-xl overflow-hidden hover:opacity-95 my-1"
      >
        <img 
          src={mediaUrl} 
          alt="Foto recebida" 
          className="max-h-72 max-w-full w-auto object-cover rounded-xl"
          loading="lazy" 
        />
        <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
          <span className="text-white text-xs bg-black/60 px-2 py-1 rounded-full font-medium">Ampliar</span>
        </div>
      </div>
      {caption && <p className="whitespace-pre-wrap leading-relaxed">{caption}</p>}
      </>
    );
  }

  if (isAudio) {
    return (
      <audio controls className="w-64 max-w-full h-10 my-1">
        <source src={mediaUrl} type="audio/mp4" />
        <source src={mediaUrl} type="audio/ogg" />
      </audio>
    );
  }

  return <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>;
};
