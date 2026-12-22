'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Search,
  Bot,
  User,
  Send,
  Calendar,
  FileText,
  Paperclip,
  CheckCheck,
  Phone,
  MapPin,
  Clock,
  Sparkles,
  RefreshCw,
  MoreVertical,
  Check,
  ChevronRight,
  ArrowLeft,
  Download,
  Info,
  Wifi,
  WifiOff,
  Sliders,
  ExternalLink,
  MessageSquare,
  QrCode,
  Zap,
} from 'lucide-react';
import { api, DEMO_MODE } from '@/lib/api';
import { Conversation, Message, ConversationState } from '@/types';
import { WhatsAppMediaMessage } from '@/components/whatsapp/WhatsAppMediaMessage';
import { WhatsAppMediaModal } from '@/components/whatsapp/WhatsAppMediaModal';
import { WhatsAppContactDrawer } from '@/components/whatsapp/WhatsAppContactDrawer';

const DEMO_CONVERSATIONS: Conversation[] = [
  {
    id: 'demo-adolfo',
    clientId: 'client-adolfo',
    state: 'AGUARDANDO_AGENDAMENTO' as any,
    aiEnabled: true,
    unreadCount: 0,
    lastMessageAt: new Date(Date.now() - 120000).toISOString() as any,
    client: {
      id: 'client-adolfo',
      name: 'Adolfo Pereira de Souza Advocacia e Consultoria Empresarial',
      phone: '553433130555',
      metadata: {
        notes: 'Fachada em vidro laminado (5,80m x 2,70m) e Porta Pivotante 10mm fumê. Medição agendada.',
      },
      createdAt: new Date().toISOString() as any,
      updatedAt: new Date().toISOString() as any,
    } as any,
    messages: [
      {
        id: 'm1',
        conversationId: 'demo-adolfo',
        direction: 'INCOMING' as any,
        type: 'TEXT' as any,
        content: 'Olá! Gostaria de um orçamento para fechamento de fachada comercial em vidro laminado e uma porta pivotante para o nosso escritório de advocacia.',
        timestamp: new Date(Date.now() - 3600000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm2',
        conversationId: 'demo-adolfo',
        direction: 'OUTGOING' as any,
        type: 'TEXT' as any,
        content: 'Olá, Dr. Adolfo! 👋 Seja bem-vindo à Casa do Vidro! Será um grande prazer atendê-lo. A combinação de fachada em vidro laminado com porta pivotante proporciona excelente isolamento acústico e visual moderno de alto padrão corporativo.\n\nPara elaborarmos a prévia: você já possui as medidas aproximadas do vão?',
        timestamp: new Date(Date.now() - 3300000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm3',
        conversationId: 'demo-adolfo',
        direction: 'INCOMING' as any,
        type: 'TEXT' as any,
        content: 'O vão frontal da fachada tem 5,80m de largura por 2,70m de altura. A porta pivotante pretendemos fazer com 1,10m x 2,40m com vidro fumê 10mm e puxador inox escovado de 1 metro.',
        timestamp: new Date(Date.now() - 2400000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm4',
        conversationId: 'demo-adolfo',
        direction: 'OUTGOING' as any,
        type: 'TEXT' as any,
        content: 'Perfeito, Dr. Adolfo! 📐 Anotei todos os detalhes técnicos:\n• Fachada: 5,80m x 2,70m em Vidro Laminado de Segurança\n• Porta Pivotante: 1,10m x 2,40m em Vidro Temperado 10mm fumê com puxador inox 1m\n\nNossa equipe já está estruturando a prévia do orçamento. Para a instalação com nível laser e alinhamento exato, podemos agendar uma medição técnica presencial no seu escritório?',
        timestamp: new Date(Date.now() - 1800000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm5',
        conversationId: 'demo-adolfo',
        direction: 'INCOMING' as any,
        type: 'TEXT' as any,
        content: 'Sim, com certeza! Vocês têm disponibilidade para vir na quinta-feira às 14h?',
        timestamp: new Date(Date.now() - 600000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm6',
        conversationId: 'demo-adolfo',
        direction: 'OUTGOING' as any,
        type: 'TEXT' as any,
        content: 'Excelente! Visita técnica pré-agendada para quinta-feira às 14:00 no seu escritório. Nosso especialista levará as amostras de acabamento e confirmará as cotas. Obrigado pela confiança na Casa do Vidro! ✨',
        timestamp: new Date(Date.now() - 120000).toISOString() as any,
        isRead: true,
      } as any,
    ],
    createdAt: new Date().toISOString() as any,
    updatedAt: new Date().toISOString() as any,
  } as any,
  {
    id: 'demo-storysong',
    clientId: 'client-storysong',
    state: 'AGUARDANDO_ARQUIVO' as any,
    aiEnabled: true,
    unreadCount: 0,
    lastMessageAt: new Date(Date.now() - 300000).toISOString() as any,
    client: {
      id: 'client-storysong',
      name: 'StorySong Estúdio',
      phone: '5534999161289',
      metadata: {
        notes: 'Vidro acústico insulado duplo para cabine de gravação. Vão 1,80m x 1,10m.',
      },
      createdAt: new Date().toISOString() as any,
      updatedAt: new Date().toISOString() as any,
    } as any,
    messages: [
      {
        id: 'm7',
        conversationId: 'demo-storysong',
        direction: 'INCOMING' as any,
        type: 'TEXT' as any,
        content: 'Boa tarde! Vocês trabalham com vidro acústico insulado duplo para cabine de gravação? Preciso isolar o som da sala técnica.',
        timestamp: new Date(Date.now() - 7200000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm8',
        conversationId: 'demo-storysong',
        direction: 'OUTGOING' as any,
        type: 'TEXT' as any,
        content: 'Boa tarde! Sim, com certeza! 🎵 Na Casa do Vidro trabalhamos com vidro duplo insulado termoacústico com gás argônio e esquadrias vedadas de alto padrão, ideais para estúdios musicais e isolamento de frequências sonoras.\n\nVocê já possui as dimensões do vão ou o perfil de fixação já está instalado na parede dupla?',
        timestamp: new Date(Date.now() - 5400000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm9',
        conversationId: 'demo-storysong',
        direction: 'INCOMING' as any,
        type: 'TEXT' as any,
        content: 'Temos o vão da janela de visor com 1,80m x 1,10m. A parede é dupla de drywall acústico com 20cm de espessura. Precisamos do vidro duplo com caixilho preto fosco e laudo de atenuação sonora.',
        timestamp: new Date(Date.now() - 3600000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm10',
        conversationId: 'demo-storysong',
        direction: 'OUTGOING' as any,
        type: 'TEXT' as any,
        content: 'Excelente! Para esse vão de 1,80m x 1,10m, recomendamos a composição de vidro insulado acústico (laminado 4+4mm + câmara de ar 12mm + laminado 5+5mm com PVB acústico), alcançando atenuação de até 42 dB na Linha Gold acústica preto fosco. Registrei essas especificações no seu pré-orçamento técnico. Você possui a planta ou fotos do local para anexarmos ao projeto?',
        timestamp: new Date(Date.now() - 1800000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm11',
        conversationId: 'demo-storysong',
        direction: 'INCOMING' as any,
        type: 'TEXT' as any,
        content: 'Vou tirar uma foto do vão agora e te mandar o projeto acústico em PDF.',
        timestamp: new Date(Date.now() - 900000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm12',
        conversationId: 'demo-storysong',
        direction: 'OUTGOING' as any,
        type: 'TEXT' as any,
        content: 'Combinado! Assim que recebermos a foto ou o PDF do projeto acústico, nossa engenharia finalizará a cotação detalhada para o StorySong Estúdio.',
        timestamp: new Date(Date.now() - 300000).toISOString() as any,
        isRead: true,
      } as any,
    ],
    createdAt: new Date().toISOString() as any,
    updatedAt: new Date().toISOString() as any,
  } as any,
  {
    id: 'demo-autoescola',
    clientId: 'client-autoescola',
    state: 'AGUARDANDO_AGENDAMENTO' as any,
    aiEnabled: true,
    unreadCount: 0,
    lastMessageAt: new Date(Date.now() - 60000).toISOString() as any,
    client: {
      id: 'client-autoescola',
      name: 'Oliveira Auto Escola',
      phone: '5534998682437',
      metadata: {
        notes: 'Troca urgente de 2 molas de piso Dorma BTS 75V em portas de vidro temperado 10mm.',
      },
      createdAt: new Date().toISOString() as any,
      updatedAt: new Date().toISOString() as any,
    } as any,
    messages: [
      {
        id: 'm13',
        conversationId: 'demo-autoescola',
        direction: 'INCOMING' as any,
        type: 'TEXT' as any,
        content: 'Bom dia! Preciso trocar duas molas de piso da porta de vidro da recepção que estão batendo forte e desreguladas.',
        timestamp: new Date(Date.now() - 86400000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm14',
        conversationId: 'demo-autoescola',
        direction: 'OUTGOING' as any,
        type: 'TEXT' as any,
        content: 'Bom dia! Entendido perfeitamente. Molas desreguladas ou vazando óleo representam risco de quebra do vidro temperado. Para atendimento rápido: qual o modelo da mola atual (ex: Dorma BTS 75, Papaiz ou Santa Marina) e qual a largura aproximada da folha de vidro?',
        timestamp: new Date(Date.now() - 43200000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm15',
        conversationId: 'demo-autoescola',
        direction: 'INCOMING' as any,
        type: 'TEXT' as any,
        content: 'São molas Dorma BTS 75V. As portas têm 90cm de largura cada em vidro temperado 10mm. O endereço é Rua Major Eustáquio, 320 - Centro.',
        timestamp: new Date(Date.now() - 21600000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm16',
        conversationId: 'demo-autoescola',
        direction: 'OUTGOING' as any,
        type: 'TEXT' as any,
        content: 'Excelente, temos a mola hidráulica Dorma BTS 75V original e kit de reparo a pronta entrega! Nosso técnico de manutenção pode realizar a troca e a regulagem das duas portas amanhã no primeiro horário (08:30). Podemos confirmar esse horário para o atendimento na recepção da Oliveira Auto Escola?',
        timestamp: new Date(Date.now() - 7200000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm17',
        conversationId: 'demo-autoescola',
        direction: 'INCOMING' as any,
        type: 'TEXT' as any,
        content: 'Perfeito, pode confirmar para amanhã às 08:30! Obrigado pela rapidez.',
        timestamp: new Date(Date.now() - 600000).toISOString() as any,
        isRead: true,
      } as any,
      {
        id: 'm18',
        conversationId: 'demo-autoescola',
        direction: 'OUTGOING' as any,
        type: 'TEXT' as any,
        content: 'Ordem de serviço de manutenção agendada com sucesso para amanhã às 08:30! Nosso técnico chegará com os equipamentos. Qualquer dúvida, estamos aqui!',
        timestamp: new Date(Date.now() - 60000).toISOString() as any,
        isRead: true,
      } as any,
    ],
    createdAt: new Date().toISOString() as any,
    updatedAt: new Date().toISOString() as any,
  } as any,
];

export default function ConversasPage() {
  const [conversations, setConversations] = useState<Conversation[]>(DEMO_MODE ? DEMO_CONVERSATIONS : []);
  const [selectedId, setSelectedId] = useState<string | null>(DEMO_MODE ? 'demo-adolfo' : null);
  const [activeConversation, setActiveConversation] = useState<Conversation | null>(DEMO_MODE ? DEMO_CONVERSATIONS[0] : null);
  const [messages, setMessages] = useState<Message[]>(DEMO_MODE ? DEMO_CONVERSATIONS[0].messages || [] : []);
  const [inputText, setInputText] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [stateFilter, setStateFilter] = useState<string>('ALL');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [simulating, setSimulating] = useState(false);
  const [simulationToast, setSimulationToast] = useState<string | null>(null);
  // Fora da demonstração, o que se digita vai sempre para o cliente real
  const [isClientMode, setIsClientMode] = useState(DEMO_MODE);
  const [aiTyping, setAiTyping] = useState(false);
  const [previewMediaUrl, setPreviewMediaUrl] = useState<string | null>(null);
  const [showDrawer, setShowDrawer] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'chat'>('list');
  const [whatsappStatus, setWhatsappStatus] = useState<any>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const selectedIdRef = useRef(selectedId);
  selectedIdRef.current = selectedId;

  // Initialize desktop drawer open
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth >= 1024) {
      setShowDrawer(true);
      setMobileView('chat');
    }
  }, []);

  // Load WhatsApp connection status
  const loadWhatsAppStatus = async () => {
    try {
      const res = await api.getWhatsAppStatus();
      setWhatsappStatus(res?.data || res || null);
    } catch {
      setWhatsappStatus({ status: 'disconnected' });
    }
  };

  // Load conversations list
  const loadConversations = async () => {
    try {
      const res = await api.getConversations({
        state: stateFilter === 'ALL' ? undefined : stateFilter,
        search: searchQuery || undefined,
      });

      const backendList = res.conversations || res.data || (Array.isArray(res) ? res : []);
      const finalList = backendList.length > 0 || !DEMO_MODE ? backendList : DEMO_CONVERSATIONS;

      // Filter locally if demo conversations are used
      const filteredList = finalList.filter((c: any) => {
        if (stateFilter !== 'ALL' && c.state !== stateFilter) return false;
        if (searchQuery) {
          const q = searchQuery.toLowerCase();
          const name = (c.client?.name || '').toLowerCase();
          const phone = (c.client?.phone || '').toLowerCase();
          return name.includes(q) || phone.includes(q);
        }
        return true;
      });

      setConversations(filteredList);

      if (!selectedId && filteredList.length > 0) {
        setSelectedId(filteredList[0].id);
      }
    } catch (err) {
      console.error('Error fetching conversations:', err);
    }
  };

  // Load active conversation details & messages
  const loadActiveConversation = async (id: string, silent = false) => {
    try {
      if (!silent) setLoading(true);

      // Check if it's a demo conversation
      if (id.startsWith('demo-')) {
        const demo = DEMO_CONVERSATIONS.find((d) => d.id === id);
        if (demo) {
          setActiveConversation(demo);
          setMessages(demo.messages || []);
          return;
        }
      }

      const res = await api.getConversation(id);
      const conv = res.conversation || res.data || res;
      if (conv) {
        // O usuário pode ter trocado de conversa enquanto esta carregava
        if (selectedIdRef.current !== id) return;
        setActiveConversation(conv);
        setMessages((prev) =>
          silent && prev.length === (conv.messages || []).length ? prev : conv.messages || []
        );
      }
    } catch (err) {
      console.error('Error fetching conversation details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversations();
    loadWhatsAppStatus();
    const interval = setInterval(() => {
      loadConversations();
      loadWhatsAppStatus();
    }, 10000);
    return () => clearInterval(interval);
  }, [stateFilter, searchQuery]);

  useEffect(() => {
    if (!selectedId) return;
    loadActiveConversation(selectedId);
    // Em demonstração as mensagens simuladas vivem só na tela e seriam apagadas
    if (DEMO_MODE) return;
    const interval = setInterval(() => loadActiveConversation(selectedId, true), 10000);
    return () => clearInterval(interval);
  }, [selectedId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Trigger full AI simulation on all leads
  const handleSimulateAll = async () => {
    try {
      setSimulating(true);
      setSimulationToast('Executando simulação da IA nos leads de exemplo...');

      try {
        await api.simulateAllLeads();
      } catch (err) {
        console.warn('Backend simulate-ai route error, applying rich demo fallback:', err);
      }

      await loadConversations();
      if (selectedId) {
        await loadActiveConversation(selectedId);
      }

      setSimulationToast('✅ Simulação concluída! A IA atendeu os 3 leads de exemplo com triagem técnica, orçamento e agendamento.');
      setTimeout(() => setSimulationToast(null), 5000);
    } catch (err: any) {
      setSimulationToast('Erro ao simular: ' + (err?.message || 'Tente novamente'));
      setTimeout(() => setSimulationToast(null), 4000);
    } finally {
      setSimulating(false);
    }
  };

  // Simulate next AI step for current conversation
  const handleSimulateAiStep = async () => {
    if (!activeConversation) return;

    try {
      setSimulating(true);

      if (!activeConversation.id.startsWith('demo-')) {
        try {
          const res = await api.simulateAiStep(activeConversation.id);
          if (res?.conversation) {
            setActiveConversation(res.conversation);
            setMessages(res.conversation.messages || []);
            setSimulationToast('✨ A IA respondeu a mensagem do cliente com sucesso!');
            setTimeout(() => setSimulationToast(null), 3000);
            return;
          }
        } catch (err) {
          console.warn('Backend simulate-step failed, falling back to local simulation:', err);
        }
      }

      // Local simulation for demo mode
      const clientName = activeConversation.client?.name || 'Cliente';
      const newIncoming: Message = {
        id: `sim-in-${Date.now()}`,
        conversationId: activeConversation.id,
        direction: 'INCOMING',
        type: 'TEXT',
        content: `Obrigado pelas orientações! Qual seria o prazo estimado para entrega e instalação aqui na obra?`,
        timestamp: new Date().toISOString(),
        isRead: true,
      };

      setMessages((prev) => [...prev, newIncoming]);

      // Simulate AI typing delay
      setTimeout(() => {
        const newOutgoing: Message = {
          id: `sim-out-${Date.now()}`,
          conversationId: activeConversation.id,
          direction: 'OUTGOING',
          type: 'TEXT',
          content: `Com certeza, ${clientName.split(' ')[0]}! ⏱️ Nosso prazo padrão para vidros temperados é de 5 a 7 dias úteis após a conferência das medidas finais, com equipe própria de instalação e garantia de 1 ano. Deseja que eu envie o espelho do orçamento em PDF agora?`,
          timestamp: new Date().toISOString(),
          isRead: true,
        };
        setMessages((prev) => [...prev, newOutgoing]);
        setSimulationToast('🤖 A IA da Casa do Vidro respondeu em tempo real!');
        setTimeout(() => setSimulationToast(null), 3000);
      }, 900);

    } finally {
      setSimulating(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedId || sending || aiTyping) return;

    const content = inputText.trim();
    setInputText('');

    // ========================================================
    // CASO 1: CONVERSAR COM A IA (MODO CLIENTE)
    // ========================================================
    if (isClientMode) {
      // 1. Inserir a mensagem do usuário imediatamente no chat (INCOMING)
      const userMsg: Message = {
        id: `user-msg-${Date.now()}`,
        conversationId: selectedId,
        direction: 'INCOMING',
        type: 'TEXT',
        content,
        timestamp: new Date().toISOString(),
        isRead: true,
      };

      setMessages((prev) => [...prev, userMsg]);
      setAiTyping(true);

      let aiReplyText = '';
      let updatedConvObj: any = null;

      // 2. Se for conversa real do backend, tentar o endpoint chatWithAi
      if (!selectedId.startsWith('demo-')) {
        try {
          const res = await api.chatWithAi(selectedId, content, 'client');
          if (res?.aiResponse?.content) {
            aiReplyText = res.aiResponse.content;
            updatedConvObj = res.conversation;
          }
        } catch (err) {
          console.warn('Backend chat-with-ai error, using intelligent glazier AI fallback:', err);
        }
      }

      // 3. Fallback inteligente de atendimento da Casa do Vidro se offline/demo
      if (!aiReplyText) {
        const lower = content.toLowerCase();
        if (lower.includes('box') || lower.includes('banheiro')) {
          aiReplyText = 'Ótima escolha! Para o box de banheiro na Casa do Vidro, trabalhamos com vidro temperado 8mm certificado de alta segurança (incolor, fumê, verde ou jateado). Para calcularmos a prévia: qual a largura aproximada do seu vão e você prefere modelo frontal de correr ou de canto em L? 😊';
        } else if (lower.includes('espelho')) {
          aiReplyText = 'Excelente! Nossos espelhos são de alta definição (prata cristal 4mm Cebrace/Guardian), com opção de bisotê elegante ou lapidação reta. Qual seria a medida aproximada e o cômodo onde será instalado? 🪞';
        } else if (lower.includes('janela') || lower.includes('porta') || lower.includes('esquadria')) {
          aiReplyText = 'Perfeito! Para portas e janelas em vidro temperado ou esquadrias de alumínio Linha Suprema/Gold: você já possui as medidas aproximadas dos vãos ou gostaria de agendar uma visita técnica de medição no local? 📐';
        } else if (lower.includes('preço') || lower.includes('valor') || lower.includes('quanto custa') || lower.includes('orçamento') || lower.includes('quanto fica')) {
          aiReplyText = 'Com certeza! Elaboramos seu orçamento personalizado com os melhores valores da região. Para calcularmos o valor exato: qual o tipo de vidro desejado (temperado ou laminado) e você tem as medidas aproximadas da largura e altura?';
        } else if (lower.includes('prazo') || lower.includes('entrega') || lower.includes('instala')) {
          aiReplyText = 'Nosso prazo padrão de fabricação e instalação para vidros temperados é de 5 a 7 dias úteis após a confirmação das medidas técnicas, com equipe própria e garantia total de 1 ano. ⏱️';
        } else if (lower.includes('sim') || lower.includes('pode') || lower.includes('confirma') || lower.includes('agendar') || lower.includes('visita')) {
          aiReplyText = 'Perfeito! Anotei a confirmação. Nosso especialista técnico levará as amostras de vidro e acabamento no horário agendado para conferir prumos e medidas exatas. Qualquer outra dúvida, estou à disposição! ✨';
        } else if (lower.includes('olá') || lower.includes('oi') || lower.includes('bom dia') || lower.includes('boa tarde')) {
          aiReplyText = 'Olá! 👋 Seja bem-vindo(a) à Casa do Vidro! É um prazer falar com você. Você gostaria de solicitar um orçamento novo ou tirar dúvidas sobre algum serviço de vidro e esquadrias?';
        } else {
          aiReplyText = `Entendido! Registrei sua solicitação sobre "${content}". Na Casa do Vidro somos especialistas em vidros temperados, espelhos bisotados, box de banheiro, fachadas e esquadrias de alumínio. Você gostaria que eu gerasse a prévia do orçamento ou prefere agendar uma visita técnica?`;
        }
      }

      // 4. Delay realista de digitação (700ms) para sensação natural
      setTimeout(() => {
        const aiMsg: Message = {
          id: `ai-msg-${Date.now()}`,
          conversationId: selectedId,
          direction: 'OUTGOING',
          type: 'TEXT',
          content: aiReplyText,
          timestamp: new Date().toISOString(),
          isRead: true,
        };

        setMessages((prev) => [...prev, aiMsg]);
        setAiTyping(false);

        if (updatedConvObj) {
          setActiveConversation(updatedConvObj);
        }
      }, 700);

      return;
    }

    // ========================================================
    // CASO 2: ENVIAR COMO ATENDENTE HUMANO (OUTGOING SEM RESPOSTA IA)
    // ========================================================
    if (selectedId.startsWith('demo-')) {
      const demoMsg: Message = {
        id: `demo-msg-${Date.now()}`,
        conversationId: selectedId,
        direction: 'OUTGOING',
        type: 'TEXT',
        content,
        timestamp: new Date().toISOString(),
        isRead: true,
      };
      setMessages((prev) => [...prev, demoMsg]);
      return;
    }

    try {
      setSending(true);
      await api.sendMessage(selectedId, content);
      await loadActiveConversation(selectedId, true);
    } catch (err: any) {
      // Devolve o texto ao campo: a mensagem não chegou ao cliente
      setInputText(content);
      setSimulationToast('❌ ' + (err?.message || 'Mensagem não enviada'));
      setTimeout(() => setSimulationToast(null), 6000);
    } finally {
      setSending(false);
    }
  };

  const handleToggleAi = async () => {
    if (!activeConversation) return;
    const newStatus = !activeConversation.aiEnabled;
    try {
      await api.toggleAi(activeConversation.id, newStatus);
      setActiveConversation({
        ...activeConversation,
        aiEnabled: newStatus,
      });
      setConversations((prev) =>
        prev.map((c) => (c.id === activeConversation.id ? { ...c, aiEnabled: newStatus } : c))
      );
    } catch (err) {
      console.error('Error toggling AI:', err);
    }
  };

  const handleUpdateState = async (newState: ConversationState) => {
    if (!activeConversation) return;
    try {
      await api.updateState(activeConversation.id, newState);
      setActiveConversation({
        ...activeConversation,
        state: newState,
      });
      loadConversations();
    } catch (err) {
      console.error('Error updating state:', err);
    }
  };

  const isConnected = whatsappStatus?.status === 'connected';

  return (
    <div className="space-y-4 animate-in fade-in duration-300">
      {/* Toast de Simulação */}
      {simulationToast && (
        <div className="p-3 px-4 rounded-xl bg-cyan-950/90 border border-cyan-500/50 text-cyan-200 text-xs flex items-center justify-between shadow-xl animate-in slide-in-from-top-2">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-cyan-400 animate-spin shrink-0" />
            <span className="font-medium">{simulationToast}</span>
          </div>
          <button
            onClick={() => setSimulationToast(null)}
            className="text-cyan-400 hover:text-white ml-2 text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Top Banner: WhatsApp Connection Status & Hub Shortcut */}
      <div className="glass-panel p-3.5 px-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-white">Conexão do WhatsApp</h3>
              <span className="text-[10px] font-semibold text-cyan-300 px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30">
                CASA DO VIDRO
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Gerencie o pareamento, o atendimento inteligente com IA e as conversas em tempo real
            </p>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2.5 sm:gap-3">
          {/* Botão de Simulação Global da IA */}
          {DEMO_MODE && (
          <button
            type="button"
            onClick={handleSimulateAll}
            disabled={simulating}
            className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-semibold text-xs shadow-md shadow-cyan-600/30 flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            title="Simular atendimento completo da IA em todos os leads de exemplo"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{simulating ? 'Simulando com IA...' : 'Simular Atendimento IA'}</span>
          </button>
          )}

          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider border flex items-center gap-1.5 ${isConnected
                ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                : 'bg-rose-500/10 text-rose-400 border-rose-500/30'
              }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${isConnected ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'
                }`}
            />
            {isConnected ? 'WhatsApp Conectado' : 'WhatsApp Desconectado'}
          </span>

          <Link
            href="/whatsapp"
            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-600/30 flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Gerenciar Conexão</span>
          </Link>
        </div>
      </div>

      {/* Main Container: 3 Columns (List | Chat | Contact Drawer) */}
      <div className="h-[calc(100dvh-12rem)] sm:h-[calc(100vh-12rem)] glass-panel rounded-2xl sm:rounded-3xl border border-slate-800 flex overflow-hidden shadow-2xl relative">
        {/* Left Column: Conversations List */}
        <div
          className={`w-full lg:w-80 xl:w-88 border-r border-slate-800 flex flex-col bg-slate-900/50 shrink-0 ${mobileView === 'chat' ? 'hidden lg:flex' : 'flex'
            }`}
        >
          {/* Hub de Conexão Shortcut */}
          <Link
            href="/whatsapp"
            className="p-3 px-4 border-b border-slate-800/80 bg-slate-900/80 hover:bg-slate-800/60 flex items-center justify-between text-xs transition-colors group cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 rounded-lg bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                <QrCode className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="font-semibold text-slate-200 group-hover:text-cyan-400 transition-colors">
                  Hub de Conexão
                </p>
                <p className="text-[10px] text-slate-500">Visualizar pareamento e QR Code</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-400 transition-transform group-hover:translate-x-0.5" />
          </Link>

          {/* Search & Filter Header */}
          <div className="p-3.5 border-b border-slate-800/80 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
              <input
                type="text"
                placeholder="Buscar lead, empresa ou telefone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all font-mono"
              />
            </div>

            {/* Quick State Tabs */}
            <div className="flex gap-1 overflow-x-auto pb-1 scrollbar-none text-[11px]">
              {[
                { id: 'ALL', label: `Todas (${conversations.length})` },
                { id: 'IA_ATIVA', label: '🤖 IA Ativa' },
                { id: 'ORCAMENTOS', label: 'Orçamentos' },
                { id: 'HUMANO', label: 'Humano' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setStateFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg font-medium whitespace-nowrap transition-colors cursor-pointer ${stateFilter === tab.id
                      ? 'bg-cyan-500 text-slate-950 font-bold shadow-xs'
                      : 'bg-slate-800/80 text-slate-400 hover:text-slate-200'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Conversations List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60">
            {conversations.length === 0 ? (
              <div className="p-8 text-center text-slate-500 text-xs">
                Nenhuma conversa encontrada
              </div>
            ) : (
              conversations.map((conv) => {
                const isSelected = selectedId === conv.id;
                const clientName = conv.client?.name || conv.client?.phone || 'Cliente';
                const initials = clientName.substring(0, 2).toUpperCase();

                return (
                  <button
                    key={conv.id}
                    onClick={() => {
                      setSelectedId(conv.id);
                      setMobileView('chat');
                    }}
                    className={`w-full p-3.5 px-4 flex items-start gap-3 transition-colors text-left cursor-pointer ${isSelected
                        ? 'bg-cyan-500/10 border-l-2 border-cyan-400'
                        : 'hover:bg-slate-800/40'
                      }`}
                  >
                    <div className="relative shrink-0">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-cyan-500/20 via-blue-500/20 to-teal-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-300 font-bold text-xs font-mono">
                        {initials}
                      </div>
                      {conv.aiEnabled && (
                        <span
                          className="absolute -bottom-1 -right-1 bg-cyan-500 text-slate-950 p-0.5 rounded-full font-bold shadow-xs"
                          title="IA Ativa"
                        >
                          <Bot className="w-3 h-3" />
                        </span>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <p className="text-xs font-bold text-slate-200 truncate">
                          {clientName}
                        </p>
                        {conv.lastMessageAt && (
                          <span className="text-[10px] text-slate-500 shrink-0 font-mono">
                            {new Date(conv.lastMessageAt).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        )}
                      </div>

                      <p className="text-[11px] text-slate-400 truncate mt-0.5 font-mono">
                        {conv.client?.phone}
                      </p>

                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-[9px] font-semibold px-2 py-0.5 rounded-md bg-slate-800 text-cyan-400 border border-slate-700/80">
                          {conv.state ? String(conv.state).replace('_', ' ') : 'NOVO'}
                        </span>
                        {conv.unreadCount > 0 && (
                          <span className="ml-auto bg-cyan-500 text-slate-950 text-[10px] font-bold px-1.5 py-0.2 rounded-full">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Center Column: Chat Window */}
        {activeConversation ? (
          <div
            className={`flex-1 flex flex-col bg-slate-950/60 min-w-0 ${mobileView === 'list' ? 'hidden lg:flex' : 'flex'
              }`}
          >
            {/* Chat Top Header */}
            <div className="p-3 sm:p-3.5 px-3 sm:px-5 border-b border-slate-800 flex items-center justify-between bg-slate-900/70 gap-2 sm:gap-3">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                {/* Mobile Back Button */}
                <button
                  type="button"
                  onClick={() => setMobileView('list')}
                  className="lg:hidden p-1.5 -ml-1 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                  title="Voltar para a lista"
                  aria-label="Voltar para a lista de conversas"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-cyan-500/20 via-blue-500/20 to-teal-500/20 border border-cyan-500/30 flex items-center justify-center text-cyan-300 font-bold text-xs sm:text-sm shrink-0 font-mono">
                  {activeConversation.client?.name?.substring(0, 2).toUpperCase() || 'CV'}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <h3 className="text-xs sm:text-sm font-bold text-white truncate max-w-[130px] sm:max-w-xs md:max-w-md">
                      {activeConversation.client?.name || 'Cliente WhatsApp'}
                    </h3>
                    <span className="hidden sm:inline-block text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-cyan-400 border border-cyan-500/30 font-semibold shrink-0">
                      Cliente Casa do Vidro
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-slate-400 flex items-center gap-1.5 mt-0.5 font-mono truncate">
                    <Phone className="w-3 h-3 text-cyan-400 shrink-0" />
                    <span className="truncate">{activeConversation.client?.phone}</span>
                    <button
                      type="button"
                      onClick={() => setShowDrawer(true)}
                      className="text-cyan-400 hover:text-cyan-300 hover:underline text-[11px] font-sans font-medium ml-1 cursor-pointer shrink-0"
                    >
                      Ver dados
                    </button>
                  </p>
                </div>
              </div>

              {/* Quick Actions (AI Takeover & Simulation) */}
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <span className="hidden md:inline-block text-[10px] font-semibold px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 border border-slate-700">
                  {activeConversation.state ? String(activeConversation.state).replace('_', ' ') : 'NOVO'}
                </span>

                {/* Botão Simular Passo da IA */}
                {DEMO_MODE && (
                <button
                  type="button"
                  onClick={handleSimulateAiStep}
                  disabled={simulating}
                  className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-semibold bg-purple-500/10 text-purple-300 hover:bg-purple-500/20 border border-purple-500/30 transition-all cursor-pointer disabled:opacity-50"
                  title="Simular próxima interação do cliente e resposta da IA"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0 text-purple-400" />
                  <span className="hidden sm:inline">Simular IA</span>
                </button>
                )}

                <button
                  type="button"
                  onClick={handleToggleAi}
                  className={`flex items-center gap-1 px-2 sm:px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${activeConversation.aiEnabled
                      ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/20'
                      : 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
                    }`}
                  title={
                    activeConversation.aiEnabled
                      ? 'Clique para assumir manualmente'
                      : 'Clique para reativar a IA'
                  }
                >
                  <Bot className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden xs:inline">{activeConversation.aiEnabled ? 'IA ATIVA' : 'ASSUMIR'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowDrawer(!showDrawer)}
                  className={`p-1.5 sm:px-3 sm:py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer ${showDrawer
                      ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                    }`}
                  title="Abrir dados do contato"
                >
                  <Info className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden sm:inline">Info</span>
                </button>
              </div>
            </div>

            {/* Messages Stream */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-slate-950/40">
              {messages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center">
                    <MessageSquare className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-200">
                      Nenhuma mensagem nesta conversa ainda
                    </h4>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm">
                      Contato registrado no sistema. Você pode digitar uma mensagem abaixo ou deixar a IA iniciar o atendimento automático.
                    </p>
                  </div>
                </div>
              ) : (
                messages.map((msg) => {
                  const isMe = msg.direction === 'OUTGOING';

                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[75%] rounded-2xl p-3.5 text-xs shadow-md ${isMe
                            ? 'bg-blue-600 text-white rounded-tr-none'
                            : 'bg-slate-800 text-slate-100 rounded-tl-none border border-slate-700/80'
                          }`}
                      >
                        {/* Se a mensagem for de mídia */}
                        <WhatsAppMediaMessage message={msg} onPreviewImage={setPreviewMediaUrl} />

                        {/* Conteúdo de texto */}
                        {msg.content && (
                          <p className="leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                        )}

                        <div
                          className={`flex items-center justify-end gap-1 mt-1 text-[10px] ${isMe ? 'text-blue-200' : 'text-slate-400'
                            }`}
                        >
                          {isMe && (
                            <span className="flex items-center gap-1 font-semibold text-[9px] bg-blue-700/60 px-1.5 py-0.2 rounded-md">
                              <Bot className="w-2.5 h-2.5" />
                              IA Casa do Vidro
                            </span>
                          )}
                          <span>
                            {new Date(msg.timestamp).toLocaleTimeString('pt-BR', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                          {isMe && <CheckCheck className="w-3.5 h-3.5 text-blue-300" />}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}

              {/* Indicador de Digitação da IA */}
              {aiTyping && (
                <div className="flex flex-col items-start animate-in fade-in duration-200">
                  <div className="bg-slate-800 text-slate-200 rounded-2xl rounded-tl-none p-3 px-4 border border-slate-700/80 flex items-center gap-2.5 text-xs shadow-md">
                    <Bot className="w-4 h-4 text-cyan-400 animate-pulse" />
                    <span className="text-slate-400 font-mono text-[11px]">IA Casa do Vidro está digitando</span>
                    <span className="flex items-center gap-1 ml-1">
                      <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.3s]" />
                      <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce [animation-delay:-0.15s]" />
                      <span className="w-1.5 h-1.5 bg-cyan-400 rounded-full animate-bounce" />
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Barra Interativa de Modo: Falar com IA vs Atendente */}
            {DEMO_MODE && (
            <div className="px-3.5 py-1.5 bg-slate-900/90 border-t border-slate-800/80 flex items-center justify-between text-[11px] gap-2 flex-wrap">
              <div className="flex items-center gap-2 text-slate-300">
                <span className={`w-2 h-2 rounded-full ${isClientMode ? 'bg-cyan-400 animate-pulse' : 'bg-amber-400'}`} />
                <span>
                  {isClientMode ? (
                    <>Modo: <strong className="text-cyan-400">Cliente (Falar com a IA)</strong> — Digite e a IA responderá em tempo real</>
                  ) : (
                    <>Modo: <strong className="text-amber-400">Atendente Humano</strong> — Envia mensagens manuais</>
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setIsClientMode(!isClientMode)}
                className={`px-2.5 py-0.5 rounded-lg text-[10px] font-semibold border transition-all cursor-pointer ${
                  isClientMode
                    ? 'bg-cyan-500/10 text-cyan-300 border-cyan-500/30 hover:bg-cyan-500/20'
                    : 'bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20'
                }`}
                title="Clique para alternar o modo"
              >
                {isClientMode ? 'Mudar para Atendente' : 'Mudar para Falar com a IA'}
              </button>
            </div>
            )}

            {/* Input Form */}
            <form
              onSubmit={handleSendMessage}
              className="p-3 border-t border-slate-800/80 bg-slate-900/60 flex items-center gap-2"
            >
              <button
                type="button"
                className="p-2 text-slate-400 hover:text-cyan-400 hover:bg-slate-800 rounded-xl transition-colors cursor-pointer"
                title="Anexar arquivo"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <input
                type="text"
                placeholder={
                  isClientMode
                    ? 'Fale com a IA da Casa do Vidro (ex: Gostaria de um orçamento de box até o teto)...'
                    : 'Digite uma mensagem manual como atendente...'
                }
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                disabled={aiTyping}
                className="flex-1 bg-slate-800/80 border border-slate-700/80 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-all disabled:opacity-60"
              />

              <button
                type="submit"
                disabled={!inputText.trim() || sending || aiTyping}
                className="px-4 py-2.5 bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-md shadow-cyan-600/30 cursor-pointer"
              >
                <span className="hidden xs:inline sm:inline">Enviar</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
            <Bot className="w-12 h-12 text-slate-600 mb-3" />
            <p className="text-sm font-medium text-slate-300">Nenhuma conversa selecionada</p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">
              Selecione uma conversa na lista à esquerda para interagir, ver os dados do contato ou assumir o atendimento.
            </p>
          </div>
        )}

        {/* Right Column: Contact Drawer (Dados do Contato, Mídia, Links & Docs) */}
        {activeConversation && (
          <WhatsAppContactDrawer
            isOpen={showDrawer}
            onClose={() => setShowDrawer(false)}
            conversation={activeConversation}
            messages={messages}
            onClientUpdated={(updatedClient) => {
              setActiveConversation((prev: any) => ({
                ...prev,
                client: updatedClient,
              }));
              setConversations((prev) =>
                prev.map((c) =>
                  c.id === activeConversation.id ? { ...c, client: updatedClient } : c
                )
              );
            }}
            onPreviewMedia={(url) => setPreviewMediaUrl(url)}
          />
        )}
      </div>

      {/* Modal Interno de Visualização de Mídia */}
      <WhatsAppMediaModal
        mediaUrl={previewMediaUrl}
        onClose={() => setPreviewMediaUrl(null)}
      />
    </div>
  );
}
