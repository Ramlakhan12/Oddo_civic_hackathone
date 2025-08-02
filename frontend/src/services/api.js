import axios from 'axios';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add request interceptor to attach auth token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Issues API
export const issuesApi = {
  getAll: (filters) => api.get('/issues', { params: filters }),
  getById: (id) => api.get(`/issues/${id}`),
  create: (data) => api.post('/issues', data),
  update: (id, data) => api.put(`/issues/${id}`, data),
  delete: (id) => api.delete(`/issues/${id}`),
  flag: (id) => api.post(`/issues/${id}/flag`),
};

// Auth API
export const authApi = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
};

// Admin API
export const adminApi = {
  getStats: () => api.get('/admin/stats'),
  getFlags: () => api.get('/admin/flags'),
  resolveFlag: (id, action) => api.post(`/admin/flags/${id}`, { action }),
};

export default api;