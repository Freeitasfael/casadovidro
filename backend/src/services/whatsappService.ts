// backend/src/services/whatsappService.ts
// Implementação fiel da Arquitetura Documentada - Seções 3 e 7

import axios from 'axios';

export const createOrConnectInstance = async (instanceName: string) => {
  const evolutionUrl = process.env.EVOLUTION_API_URL || 'http://localhost:8080';
  const apikey = process.env.EVOLUTION_API_KEY || 'B6D711FCDE4D4FD5936544120E713976';

  // 1. Verifica se já está conectada
  try {
    const statusRes = await axios.get(`${evolutionUrl}/instance/connectionState/${instanceName}`, {
      headers: { apikey },
      timeout: 5000,
    });
    if (statusRes.data?.instance?.state === 'open' || statusRes.data?.state === 'open') {
      return { connected: true, state: 'open' };
    }
  } catch (err: any) {
    // Se a instância não existir, cria:
    try {
      await axios.post(
        `${evolutionUrl}/instance/create`,
        {
          instanceName,
          qrcode: true,
          integration: 'WHATSAPP-BAILEYS',
        },
        { headers: { apikey }, timeout: 10000 }
      );
    } catch (createErr: any) {
      // Ignora se já estiver criada ou em inicialização
    }
  }

  // 2. Solicita o QR Code para conexão
  const connectRes = await axios.get(`${evolutionUrl}/instance/connect/${instanceName}`, {
    headers: { apikey },
    timeout: 10000,
  });

  return {
    connected: false,
    state: 'connecting',
    qrCode: connectRes.data?.base64 || connectRes.data?.code, // Base64 da imagem PNG do QR
    pairingCode: connectRes.data?.pairingCode,
  };
};

export const sendTextMessage = async (instanceName: string, phone: string, text: string) => {
  const evolutionUrl = process.env.EVOLUTION_API_URL || 'http://localhost:8080';
  const apikey = process.env.EVOLUTION_API_KEY || 'B6D711FCDE4D4FD5936544120E713976';
  const res = await axios.post(
    `${evolutionUrl}/message/sendText/${instanceName}`,
    {
      number: phone,
      text: text.trim(),
      linkPreview: true,
    },
    { headers: { apikey }, timeout: 15000 }
  );
  return res.data;
};
