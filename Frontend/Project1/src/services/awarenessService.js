import api from './api';

const awarenessService = {
  getAllAwareness: async () => {
    const { data } = await api.get('/AllAwareness');
    return data;
  },

  createAwareness: async (formData) => {
    const { data } = await api.post('/CreateAwareness', formData, {
      timeout: 120000,
    });
    return data;
  },

  updateAwareness: async (id, formData) => {
    const { data } = await api.patch(`/UpdateAwareness/${id}`, formData, {
      timeout: 120000,
    });
    return data;
  },

  deleteAwareness: async (id) => {
    const { data } = await api.delete(`/DeleteAwareness/${id}`);
    return data;
  },
};

export default awarenessService;
