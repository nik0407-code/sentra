import api from './api';

const incidentService = {
  // Always submit via multipart/form-data so text fields and optional Cloudinary attachments share one pipeline
  createIncident: async (payload) => {
    const attachments = Array.isArray(payload?.attachments)
      ? payload.attachments
      : [];

    const formData = new FormData();
    formData.append('title', payload?.title ?? '');
    formData.append('description', payload?.description ?? '');
    formData.append('category', payload?.category ?? '');
    formData.append('priority', payload?.priority || 'Medium');
    formData.append('location', payload?.location ?? '');
    formData.append('incidentDate', payload?.incidentDate ?? '');
    formData.append('isAnonymous', String(Boolean(payload?.isAnonymous)));

    attachments.forEach((file) => {
      if (file) {
        formData.append('attachments', file);
      }
    });

    const { data } = await api.post('/CreateIncidents', formData, {
      timeout: 120000,
    });
    return data;
  },

  getMyIncidents: async (params = {}) => {
    const { data } = await api.get('/incidents/my', { params });
    return data;
  },

  // Admin only: Student incidents (`incidents` collection)
  getStudentIncidents: async (params = {}) => {
    const { data } = await api.get('/incidents/student', { params });
    return data;
  },

  // Admin only: Staff incidents (`staffincidents` collection)
  getStaffIncidents: async (params = {}) => {
    const { data } = await api.get('/incidents/staff', { params });
    return data;
  },

  // Admin only: Combined Student + Staff incidents
  getAllIncidents: async (params = {}) => {
    const { data } = await api.get('/incidents', { params });
    return data;
  },

  getAssignedIncidents: async (params = {}) => {
    const { data } = await api.get('/incidents/assigned', { params });
    return data;
  },

  getIncidentById: async (id) => {
    const { data } = await api.get(`/Singleincidents/${id}`);
    return data;
  },

  fetchAttachmentBlob: async (incidentId, attachmentId, download = false) => {
    const { data } = await api.get(
      `/incidents/${incidentId}/attachments/${attachmentId}`,
      {
        params: download ? { download: 1 } : undefined,
        responseType: 'blob',
        timeout: 120000,
      }
    );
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
