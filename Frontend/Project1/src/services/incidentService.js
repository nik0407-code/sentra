import api from './api';

const incidentService = {
  // Payload: { title, description, category, location, incidentDate, isAnonymous }
  createIncident: async (payload) => {
    const { data } = await api.post('/CreateIncidents', {
      ...payload,
      isAnonymous: Boolean(payload?.isAnonymous),
    });
    return data;
  },

  getMyIncidents: async () => {
    const { data } = await api.get('/incidents/my');
    return data;
  },

  getAllIncidents: async () => {
    const { data } = await api.get('/incidents');
    return data;
  },

  getAssignedIncidents: async () => {
    const { data } = await api.get('/incidents/assigned');
    return data;
  },

  getIncidentById: async (id) => {
    const { data } = await api.get(`/Singleincidents/${id}`);
    return data;
  },

  assignIncident: async (id, staffId) => {
    const { data } = await api.patch(`/incidents/${id}/assign`, { staffId });
    return data;
  },

  updateIncidentStatus: async (id, payload) => {
    const { data } = await api.patch(`/incidents/${id}/status`, payload);
    return data;
  },
};

export default incidentService;
