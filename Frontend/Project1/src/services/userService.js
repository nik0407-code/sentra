import api from './api';

const userService = {
  // Fetches authenticated user's profile (Student, Staff, Admin)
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

  // Admin only — creates a staff member ({ name, email, password })
  createStaff: async (payload) => {
    const { data } = await api.post('/staff', payload);
    return data;
  },

  // Admin only — deletes an eligible staff member without assigned incidents
  deleteStaff: async (id) => {
    const { data } = await api.delete(`/staff/${id}`);
    return data;
  },
};

export default userService;
