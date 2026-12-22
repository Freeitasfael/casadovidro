'use client';

import React, { useEffect, useState } from 'react';
import { fetchMediaBlobUrl } from '@/lib/api';
import { Message } from '@/types';

// A URL original do WhatsApp aponta para um arquivo criptografado: a mídia vem sempre pelo backend
function useMediaUrl(messageId: string, enabled: boolean) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let created: string | null = null;
    fetchMediaBlobUrl(messageId)
      .then((blobUrl) => {
        created = blobUrl;
        if (active) setUrl(blobUrl);
        else URL.revokeObjectURL(blobUrl);
      })
      .catch(() => active && setFailed(true));
    return () => {
      active = false;
      if (created) URL.revokeObjectURL(created);
    };
  }, [messageId, enabled]);

  return { url, failed };
}

interface WhatsAppMediaMessageProps {
  message: Message;
  onPreviewImage: (url: string) => void;
}

export const WhatsAppMediaMessage: React.FC<WhatsAppMediaMessageProps> = ({ message, onPreviewImage }) => {
  const isMedia = ['IMAGE', 'AUDIO', 'VIDEO', 'DOCUMENT'].includes(message.type);
  const { url, failed } = useMediaUrl(message.externalId || message.id, isMedia);

  if (!isMedia) return null;
  if (failed) return <p className="italic opacity-70 my-1">Mídia indisponível</p>;
  if (!url) return <p className="italic opacity-70 my-1">Carregando mídia...</p>;

  if (message.type === 'IMAGE') {
    return (
      <img
        src={url}
        alt="Foto recebida"
        onClick={() => onPreviewImage(url)}
        className="max-h-72 w-auto object-cover rounded-xl my-1 cursor-pointer hover:opacity-95"
      />
    );
  }
  if (message.type === 'AUDIO') {
    return <audio controls src={url} className="max-w-xs h-10 my-1" />;
  }
  if (message.type === 'VIDEO') {
    return <video controls src={url} className="max-h-72 rounded-xl my-1" />;
  }
  return (
    <a href={url} download={message.fileName || 'documento'} className="underline font-semibold my-1 inline-block">
      Baixar {message.fileName || 'documento'}
    </a>
  );
};
