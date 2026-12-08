import api from './api';

export const roleManagementService = {
  getUsers: (params = {}) => api.get('/roles/users', { params }),
  updateRole: (id, role) => api.put(`/roles/users/${id}`, { role }),
  getMonitoring: (params = {}) => api.get('/roles/monitoring', { params }),
  createMisuseReport: (data) => api.post('/roles/misuse-reports', data),
  updateMisuseReport: (id, status) => api.put(`/roles/misuse-reports/${id}`, { status }),
};
