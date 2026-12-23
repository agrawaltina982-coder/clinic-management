import { api } from './client.js';

export const authApi = {
  login: (body) => api.post('/auth/login', body).then((r) => r.data),
  register: (body) => api.post('/auth/register', body).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  me: () => api.get('/auth/me').then((r) => r.data),
};

export const doctorApi = {
  list: (params) => api.get('/doctors', { params }).then((r) => r.data.data),
  get: (id) => api.get(`/doctors/${id}`).then((r) => r.data.data),
  create: (body) => api.post('/doctors', body).then((r) => r.data.data),
  update: (id, body) => api.patch(`/doctors/${id}`, body).then((r) => r.data.data),
  remove: (id) => api.delete(`/doctors/${id}`),
  slots: (id, date) => api.get(`/doctors/${id}/slots`, { params: { date } }).then((r) => r.data.data),
};

export const patientApi = {
  list: (params) => api.get('/patients', { params }).then((r) => r.data),
  me: () => api.get('/patients/me').then((r) => r.data.data),
  updateMe: (body) => api.patch('/patients/me', body).then((r) => r.data.data),
  get: (id) => api.get(`/patients/${id}`).then((r) => r.data.data),
};

export const appointmentApi = {
  list: (params) => api.get('/appointments', { params }).then((r) => r.data),
  get: (id) => api.get(`/appointments/${id}`).then((r) => r.data.data),
  book: (body) => api.post('/appointments', body).then((r) => r.data.data),
  setStatus: (id, status) => api.patch(`/appointments/${id}/status`, { status }).then((r) => r.data.data),
};

export const consultationApi = {
  get: (appointmentId) =>
    api.get(`/appointments/${appointmentId}/consultation`).then((r) => r.data.data),
  save: (appointmentId, body) =>
    api.put(`/appointments/${appointmentId}/consultation`, body).then((r) => r.data.data),
};

export const dashboardApi = {
  get: () => api.get('/admin/dashboard').then((r) => r.data.data),
};
