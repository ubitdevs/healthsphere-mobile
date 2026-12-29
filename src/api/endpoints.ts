import { api } from './client';

export const authApi = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }),
  register: (data: {
    email: string;
    password: string;
    role: string;
    fullName: string;
    dob?: string;
    gender?: string;
    city?: string;
  }) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  logout: (refreshToken: string) => api.post('/auth/logout', { refreshToken }),
};

export const patientsApi = {
  get: (id: string) => api.get(`/patients/${id}`),
  timeline: (id: string) => api.get(`/patients/${id}/timeline`),
  labs: (id: string) => api.get(`/patients/${id}/lab-results`),
  vitals: (id: string) => api.get(`/patients/${id}/vitals`),
  logVitals: (id: string, data: any) => api.post(`/patients/${id}/vitals`, data),
  insights: (id: string) => api.get(`/patients/${id}/insights`),
  generateInsights: (id: string) => api.post(`/patients/${id}/insights/generate`),
  consents: (id: string) => api.get(`/patients/${id}/consents`),
  updateConsent: (id: string, facilityId: string, granted: boolean) =>
    api.patch(`/patients/${id}/consents`, { facilityId, granted }),
  reports: (id: string) => api.get(`/patients/${id}/reports`),
  symptoms: (id: string) => api.get(`/patients/${id}/symptoms`),
  logSymptoms: (id: string, data: any) => api.post(`/patients/${id}/symptoms`, data),
  reminders: (id: string) => api.get(`/patients/${id}/medication-reminders`),
  checkInteractions: (medications: string[]) =>
    api.post('/medications/check-interactions', { medications }),
};

export const cliniciansApi = {
  list: (params?: any) => api.get('/clinicians', { params }),
  match: (data: any) => api.post('/clinicians/match', data),
  slots: (id: string, date?: string) => api.get(`/clinicians/${id}/slots`, { params: date ? { date } : undefined }),
  patients: (id: string) => api.get(`/clinicians/${id}/patients`),
  kpis: (id: string) => api.get(`/clinicians/${id}/analytics/kpis`),
  earnings: (id: string) => api.get(`/clinicians/${id}/earnings`),
  notes: (patientId: string) => api.get(`/patients/${patientId}/notes`),
  addNote: (patientId: string, noteText: string) =>
    api.post(`/patients/${patientId}/notes`, { noteText }),
};

export const appointmentsApi = {
  list: () => api.get('/appointments', { params: { limit: 100 } }),
  create: (data: any) => api.post('/appointments', data),
  update: (id: string, data: any) => api.patch(`/appointments/${id}`, data),
};

export const aiApi = {
  sessions: () => api.get('/ai/sessions'),
  messages: (sessionId: string) => api.get(`/ai/sessions/${sessionId}/messages`),
  chat: (data: { message: string; sessionId?: string }) => api.post('/ai/chat', data, { timeout: 45000 }),
};

export const notificationsApi = {
  list: () => api.get('/notifications'),
  unreadCount: () => api.get('/notifications/unread-count'),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const adminApi = {
  metrics: () => api.get('/admin/metrics'),
  settings: () => api.get('/admin/platform-settings'),
  commissions: () => api.get('/admin/commissions'),
  settleCommission: (id: string, settlementNote?: string) =>
    api.patch(`/admin/commissions/${id}/settle`, { settlementNote }),
  resource: (name: string) => api.get(`/admin/resources/${name}`),
};
