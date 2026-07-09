import { api } from './client';
import { HoursByActivity, Productivity, ProjectSummary } from './types';

export const reportsApi = {
  summary: (projectId: string) =>
    api.get<ProjectSummary>(`/projects/${projectId}/reports/summary`).then((r) => r.data),
  hoursByActivity: (projectId: string, from?: string, to?: string) =>
    api.get<HoursByActivity[]>(`/projects/${projectId}/reports/hours-by-activity`, {
      params: { from, to },
    }).then((r) => r.data),
  productivity: (projectId: string) =>
    api.get<Productivity[]>(`/projects/${projectId}/reports/productivity`).then((r) => r.data),
};
