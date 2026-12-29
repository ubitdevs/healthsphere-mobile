import { api } from './client';

export const authApi = {
  login: (email: string, password: string) => api.post('/auth/login', { email, password }),
  register: (data: any) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  logout: (refreshToken: string) => api.post('/auth/logout', { refreshToken }),
  forgotPassword: (email: string) => api.post('/auth/forgot-password', { email }),
};

export const patientsApi = {
  get: (id: string) => api.get(`/patients/${id}`),
  update: (id: string, data: any) => api.patch(`/patients/${id}`, data),
  timeline: (id: string) => api.get(`/patients/${id}/timeline`),
  records: (id: string) => api.get(`/patients/${id}/records`),
  createRecord: (id: string, data: any) => api.post(`/patients/${id}/records`, data),
  deleteRecord: (recordId: string) => api.delete(`/records/${recordId}`),
  labs: (id: string) => api.get(`/patients/${id}/lab-results`),
  createLab: (id: string, data: any) => api.post(`/patients/${id}/lab-results`, data),
  deleteLab: (labId: string) => api.delete(`/lab-results/${labId}`),
  vitals: (id: string) => api.get(`/patients/${id}/vitals`),
  logVitals: (id: string, data: any) => api.post(`/patients/${id}/vitals`, data),
  deleteVital: (vitalId: string) => api.delete(`/vitals/${vitalId}`),
  insights: (id: string) => api.get(`/patients/${id}/insights`),
  generateInsights: (id: string) => api.post(`/patients/${id}/insights/generate`),
  consents: (id: string) => api.get(`/patients/${id}/consents`),
  updateConsent: (id: string, facilityId: string, granted: boolean) =>
    api.patch(`/patients/${id}/consents`, { facilityId, granted }),
  documents: (id: string) => api.get(`/patients/${id}/documents`),
  runOcr: (docId: string) => api.post(`/documents/${docId}/ocr`),
  deleteDocument: (docId: string) => api.delete(`/documents/${docId}`),
  reports: (id: string) => api.get(`/patients/${id}/reports`),
  generateReport: (id: string, type: string) =>
    api.post(`/patients/${id}/reports`, {}, { params: { type }, timeout: 25000 }),
  deleteReport: (reportId: string) => api.delete(`/reports/${reportId}`),
  symptoms: (id: string) => api.get(`/patients/${id}/symptoms`),
  logSymptoms: (id: string, data: any) => api.post(`/patients/${id}/symptoms`, data),
  deleteSymptom: (symId: string) => api.delete(`/symptoms/${symId}`),
  symptomAnalysis: (id: string) => api.get(`/patients/${id}/symptoms/analysis`),
  reminders: (id: string) => api.get(`/patients/${id}/medication-reminders`),
  createReminder: (id: string, data: any) => api.post(`/patients/${id}/medication-reminders`, data),
  deleteReminder: (remId: string) => api.delete(`/medication-reminders/${remId}`),
  checkInteractions: (medications: string[]) =>
    api.post('/medications/check-interactions', { medications }),
};

export const cliniciansApi = {
  list: (params?: any) => api.get('/clinicians', { params }),
  match: (data: any) => api.post('/clinicians/match', data),
  slots: (id: string, date?: string) => api.get(`/clinicians/${id}/slots`, { params: date ? { date } : undefined }),
  updateMe: (data: any) => api.patch('/clinicians/me', data),
  addReview: (id: string, data: { rating: number; comment?: string; appointmentId?: string }) =>
    api.post(`/clinicians/${id}/reviews`, data),
  patients: (id: string) => api.get(`/clinicians/${id}/patients`),
  kpis: (id: string) => api.get(`/clinicians/${id}/analytics/kpis`),
  analytics: (id: string) => api.get(`/clinicians/${id}/analytics`),
  earnings: (id: string) => api.get(`/clinicians/${id}/earnings`),
  notes: (patientId: string) => api.get(`/patients/${patientId}/notes`),
  addNote: (patientId: string, noteText: string) =>
    api.post(`/patients/${patientId}/notes`, { noteText }),
};

export const appointmentsApi = {
  list: () => api.get('/appointments', { params: { limit: 100 } }),
  create: (data: any) => api.post('/appointments', data),
  autoBook: (data: any) => api.post('/appointments/auto-book', data, { timeout: 25000 }),
  update: (id: string, data: any) => api.patch(`/appointments/${id}`, data),
};

export const facilitiesApi = {
  list: () => api.get('/facilities', { params: { limit: 100 } }),
  create: (data: any) => api.post('/facilities', data),
  setStatus: (id: string, isActive: boolean) => api.patch(`/facilities/${id}/status`, { isActive }),
};

export const contactApi = {
  submit: (data: { name: string; email: string; organization: string; message: string }) =>
    api.post('/contact', data),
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
  updateSettings: (data: any) => api.patch('/admin/platform-settings', data),
  commissions: () => api.get('/admin/commissions'),
  settleCommission: (id: string, settlementNote?: string) =>
    api.patch(`/admin/commissions/${id}/settle`, { settlementNote }),
  setUserStatus: (id: string, isActive: boolean) =>
    api.patch(`/admin/users/${id}/status`, { isActive }),
  setClinicianCommission: (id: string, commissionRateOverride: number | null) =>
    api.patch(`/admin/clinicians/${id}/commission`, { commissionRateOverride }),
  updateContactStatus: (id: string, status: string) =>
    api.patch(`/admin/contact-messages/${id}`, { status }),
  resource: (name: string) => api.get(`/admin/resources/${name}`, { params: { limit: 50 } }),
};
