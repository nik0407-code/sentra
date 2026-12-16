import api from './api';

const authService = {
  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data;
  },

  login: async (credentials) => {
    const { data } = await api.post('/auth/login', credentials);
    return data;
  },

  verifySession: async () => {
    const { data } = await api.get('/auth/session');
    return data;
  },

  getStudentDashboard: async () => {
    const { data } = await api.get('/student-dashboard');
    return data;
  },

  getStaffDashboard: async () => {
    const { data } = await api.get('/staff-dashboard');
    return data;
  },

  getAdminDashboard: async () => {
    const { data } = await api.get('/admin-dashboard');
    return data;
  },
};

export default authService;
