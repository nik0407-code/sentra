import api from './api';

const userService = {
  // Note: restricted to Admin in backend/routes/routes.js
  getProfile: async () => {
    const { data } = await api.get('/profile');
    return data;
  },

  // Supports { email } or { currentPassword, newPassword }
  updateProfile: async (id, payload) => {
    const { data } = await api.patch(`/profile/${id}`, payload);
    return data;
  },

  // Admin only
  getAllStaff: async () => {
    const { data } = await api.get('/staff');
    return data;
  },
};

export default userService;
