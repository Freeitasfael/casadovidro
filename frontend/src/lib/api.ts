// Dados fictícios e botões de simulação. Nunca ligar com clientes reais.
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

export function getApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL;
  }
  if (typeof window !== 'undefined') {
    if (window.location.hostname.includes('onrender.com')) {
      return 'https://casadovidro-backend.onrender.com/api';
    }
  }
  return 'http://localhost:3001/api';
}

let isRedirecting = false;

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('vidrobot_token');
}

export function setAuthToken(token: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('vidrobot_token', token);
  }
}

export function removeAuthToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('vidrobot_token');
    localStorage.removeItem('vidrobot_admin');
  }
}

export async function apiRequest<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const baseUrl = getApiBase();
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    removeAuthToken();
    if (typeof window !== 'undefined' && !window.location.pathname.includes('/login') && !isRedirecting) {
      isRedirecting = true;
      window.location.href = '/login';
    }
  }

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json.error || `Erro HTTP: ${res.status}`);
  }

  return json;
}

// Mídia exige autenticação, então é baixada com o token e exibida como blob
export async function fetchMediaBlobUrl(messageId: string): Promise<string> {
  const res = await fetch(`${getApiBase()}/whatsapp/media/${encodeURIComponent(messageId)}`, {
    headers: { Authorization: `Bearer ${getAuthToken() || ''}` },
  });
  if (!res.ok) throw new Error('Mídia indisponível');
  return URL.createObjectURL(await res.blob());
}

// API shortcuts
export const api = {
  // Auth
  login: (data: { email: string; password: string }) =>
    apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(data) }),
  me: () => apiRequest('/auth/me'),
  logout: () => apiRequest('/auth/logout', { method: 'POST' }),
  changePassword: (data: { currentPassword: string; newPassword: string }) =>
    apiRequest('/auth/password', { method: 'PUT', body: JSON.stringify(data) }),

  // Usuários (somente administradores)
  getUsers: () => apiRequest('/users'),
  createUser: (data: { name: string; email: string; role: string; password: string }) =>
    apiRequest('/users', { method: 'POST', body: JSON.stringify(data) }),
  updateUser: (id: string, data: { name?: string; email?: string; role?: string; active?: boolean }) =>
    apiRequest(`/users/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  resetUserPassword: (id: string, password: string) =>
    apiRequest(`/users/${id}/password`, { method: 'PUT', body: JSON.stringify({ password }) }),

  // Dashboard
  getStats: () => apiRequest('/dashboard/stats'),

  // Conversations
  getConversations: (params?: { state?: string; search?: string; limit?: number }) => {
    const q = new URLSearchParams();
    if (params?.state) q.set('state', params.state);
    if (params?.search) q.set('search', params.search);
    if (params?.limit) q.set('limit', String(params.limit));
    return apiRequest(`/conversations?${q.toString()}`);
  },
  getConversation: (id: string) => apiRequest(`/conversations/${id}`),
  sendMessage: (id: string, content: string) =>
    apiRequest(`/conversations/${id}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    }),
  toggleAi: (id: string, aiEnabled: boolean) =>
    apiRequest(`/conversations/${id}/toggle-ai`, {
      method: 'PUT',
      body: JSON.stringify({ aiEnabled }),
    }),
  updateState: (id: string, state: string) =>
    apiRequest(`/conversations/${id}/state`, {
      method: 'PUT',
      body: JSON.stringify({ state }),
    }),
  updateConversationClient: (id: string, data: any) =>
    apiRequest(`/conversations/${id}/client`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  seedDemoConversation: () =>
    apiRequest('/conversations/seed-demo', {
      method: 'POST',
    }),
  simulateAllLeads: () =>
    apiRequest('/conversations/simulate-ai', {
      method: 'POST',
    }),
  simulateAiStep: (id: string, clientMessage?: string) =>
    apiRequest(`/conversations/${id}/simulate-step`, {
      method: 'POST',
      body: JSON.stringify({ clientMessage }),
    }),
  chatWithAi: (id: string, message: string, role: 'client' | 'admin' = 'client') =>
    apiRequest(`/conversations/${id}/chat-with-ai`, {
      method: 'POST',
      body: JSON.stringify({ message, role }),
    }),

  // Quotes
  getQuotes: (params?: { status?: string }) => {
    const q = new URLSearchParams();
    if (params?.status) q.set('status', params.status);
    return apiRequest(`/quotes?${q.toString()}`);
  },
  getQuote: (id: string) => apiRequest(`/quotes/${id}`),
  updateQuote: (id: string, data: any) =>
    apiRequest(`/quotes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Calendar
  getAppointments: (params?: { start?: string; end?: string }) => {
    const q = new URLSearchParams();
    if (params?.start) q.set('start', params.start);
    if (params?.end) q.set('end', params.end);
    return apiRequest(`/calendar/appointments?${q.toString()}`);
  },
  createAppointment: (data: any) =>
    apiRequest('/calendar/appointments', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  updateAppointment: (id: string, data: any) =>
    apiRequest(`/calendar/appointments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // WhatsApp
  getWhatsAppStatus: () => apiRequest('/whatsapp/status'),
  connectWhatsApp: () => apiRequest('/whatsapp/connect', { method: 'POST' }),
  disconnectWhatsApp: () => apiRequest('/whatsapp/disconnect', { method: 'POST' }),
  simulateConnectWhatsApp: (number: string) =>
    apiRequest('/whatsapp/simulate-connect', {
      method: 'POST',
      body: JSON.stringify({ number }),
    }),
  restartWhatsApp: () => apiRequest('/whatsapp/restart', { method: 'POST' }),
  sendTestMessage: (to: string, message: string) =>
    apiRequest('/whatsapp/test-message', {
      method: 'POST',
      body: JSON.stringify({ to, message }),
    }),

  // Knowledge Base
  getKnowledge: () => apiRequest('/knowledge'),
  addManualKnowledge: (data: { title: string; content: string }) =>
    apiRequest('/knowledge/manual', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  uploadKnowledgeFile: (formData: FormData) =>
    apiRequest('/knowledge/upload', {
      method: 'POST',
      body: formData,
    }),
  updateKnowledge: (id: string, data: any) =>
    apiRequest(`/knowledge/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  deleteKnowledge: (id: string) =>
    apiRequest(`/knowledge/${id}`, {
      method: 'DELETE',
    }),

  // Settings
  getSettings: () => apiRequest('/settings'),
  updateSettings: (data: any) =>
    apiRequest('/settings', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  updateAiSettings: (data: any) =>
    apiRequest('/settings/ai', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  updateWhatsAppSettings: (data: any) =>
    apiRequest('/settings/whatsapp', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  updateCalendarSettings: (data: any) =>
    apiRequest('/settings/calendar', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),
  updateNotificationSettings: (data: any) =>
    apiRequest('/settings/notifications', {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  // Google Calendar Integration
  getCalendarStatus: () => apiRequest('/calendar/status'),
  getCalendarAuthUrl: () => apiRequest('/calendar/auth-url'),
  submitCalendarCallback: (code: string) =>
    apiRequest('/calendar/callback', {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),
  disconnectCalendar: () =>
    apiRequest('/calendar/disconnect', {
      method: 'POST',
    }),
  syncAllCalendarAppointments: () =>
    apiRequest('/calendar/sync-all', {
      method: 'POST',
    }),

  // Notifications
  getNotifications: (unreadOnly?: boolean) =>
    apiRequest(`/notifications${unreadOnly ? '?unreadOnly=true' : ''}`),
  getUnreadCount: () => apiRequest('/notifications/unread-count'),
  markNotificationRead: (id: string) =>
    apiRequest(`/notifications/${id}/read`, { method: 'PUT' }),
  markAllNotificationsRead: () =>
    apiRequest('/notifications/mark-all-read', { method: 'PUT' }),
};
