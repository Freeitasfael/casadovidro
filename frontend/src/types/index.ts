export type ConversationState =
  | 'NOVO'
  | 'EM_TRIAGEM'
  | 'AGUARDANDO_INFORMACOES'
  | 'AGUARDANDO_ARQUIVO'
  | 'AGUARDANDO_AGENDAMENTO'
  | 'VISITA_AGENDADA'
  | 'AGUARDANDO_ORCAMENTO'
  | 'TRANSFERIDO_HUMANO'
  | 'FINALIZADO';

export type QuoteStatus =
  | 'EM_TRIAGEM'
  | 'AGUARDANDO_INFORMACOES'
  | 'AGUARDANDO_VISITA'
  | 'VISITA_AGENDADA'
  | 'AGUARDANDO_ORCAMENTO'
  | 'ENCAMINHADO'
  | 'FINALIZADO';

export interface Client {
  id: string;
  phone: string;
  name?: string | null;
  address?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  metadata?: Record<string, any>;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  direction: 'INCOMING' | 'OUTGOING';
  type: 'TEXT' | 'IMAGE' | 'DOCUMENT' | 'AUDIO' | 'VIDEO' | 'STICKER' | 'LOCATION' | 'CONTACT' | 'SYSTEM';
  content?: string | null;
  mediaUrl?: string | null;
  mediaType?: string | null;
  fileName?: string | null;
  isRead: boolean;
  externalId?: string | null;
  timestamp: string;
}

export interface Conversation {
  id: string;
  clientId: string;
  client: Client;
  state: ConversationState;
  aiEnabled: boolean;
  assignedTo?: string | null;
  lastMessageAt?: string | null;
  unreadCount: number;
  collectedData: Record<string, any>;
  messages?: Message[];
  quoteRequests?: QuoteRequest[];
  createdAt: string;
  updatedAt: string;
}

export interface QuoteRequest {
  id: string;
  conversationId: string;
  clientId: string;
  client?: Client;
  serviceType?: string | null;
  status: QuoteStatus;
  isNewQuote: boolean;
  hasProject?: boolean | null;
  hasFrameSchedule?: boolean | null;
  hasMeasurements?: boolean | null;
  needsVisit?: boolean | null;
  collectedInfo: Record<string, any>;
  notes?: string | null;
  assignedTo?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface Appointment {
  id: string;
  quoteId?: string | null;
  clientId: string;
  client?: Client;
  calendarEventId?: string | null;
  scheduledAt: string;
  durationMinutes: number;
  address: string;
  status: 'scheduled' | 'confirmed' | 'completed' | 'cancelled' | 'rescheduled';
  eventDetails?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationItem {
  id: string;
  type: string;
  channel: string;
  status: string;
  title: string;
  content: string;
  metadata?: Record<string, any>;
  readAt?: string | null;
  createdAt: string;
}

export interface KnowledgeDoc {
  id: string;
  title: string;
  type: 'pdf' | 'docx' | 'txt' | 'manual';
  content?: string | null;
  filePath?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CompanySettings {
  id: string;
  companyName: string;
  phone: string;
  address: string;
  logoUrl?: string | null;
  primaryColor: string;
  timezone: string;
  workingHours: Record<string, { open: string; close: string; active: boolean }>;
  aiProvider: string;
  aiModel: string;
  aiSystemPrompt?: string | null;
  aiTemperature: number;
  hasAiKey?: boolean;
  hasEvolutionKey?: boolean;
  hasGoogleSecret?: boolean;
  evolutionApiUrl?: string | null;
  whatsappInstance?: string | null;
  googleClientId?: string | null;
  googleCalendarId?: string | null;
  calendarConnected: boolean;
  visitDuration: number;
  visitInterval: number;
  autoConfirmVisits: boolean;
  ownerWhatsapp?: string | null;
  notifyNewQuote: boolean;
  notifyOldQuote: boolean;
  notifyFileReceived: boolean;
  notifyVisitBooked: boolean;
  notifyVisitChanged: boolean;
  notifyAiNeedsHelp: boolean;
  notifyDisconnect: boolean;
  allowGroups?: boolean;
  testModeOnly?: boolean;
  allowedTestNumbers?: string | null;
}

export interface PanelUser {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'user';
  mustChangePassword: boolean;
  active?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
}
