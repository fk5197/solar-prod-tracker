import { api } from './client';

export const setupApi = {
  status: () => api.get<{ needsSetup: boolean }>('/setup/status').then((r) => r.data),
  create: (body: { email: string; password: string; firstName: string; lastName: string }) =>
    api.post('/setup', body).then((r) => r.data),
};
