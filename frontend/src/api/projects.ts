import { api } from './client';
import { Project, WorkCategory } from './types';

export const projectsApi = {
  list: () => api.get<Project[]>('/projects').then((r) => r.data),
  get: (id: string) => api.get<Project>(`/projects/${id}`).then((r) => r.data),
  categories: (projectId: string) =>
    api.get<WorkCategory[]>(`/projects/${projectId}/categories`).then((r) => r.data),
};
