import { api } from './client';
import { Crew, Personnel } from './types';

export const personnelApi = {
  listCrews: (projectId: string) =>
    api.get<Crew[]>(`/projects/${projectId}/crews`).then((r) => r.data),
  listPersonnel: (projectId: string) =>
    api.get<Personnel[]>(`/projects/${projectId}/personnel`).then((r) => r.data),
};
