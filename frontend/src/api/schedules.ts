import { api } from './client';
import { Activity } from './types';

export const schedulesApi = {
  listActivities: (projectId: string) =>
    api.get<Activity[]>(`/projects/${projectId}/schedules/activities`).then((r) => r.data),
  import: (projectId: string, source: 'P6' | 'MSP' | 'Other', file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api
      .post<{ scheduleImportId: string; activityCount: number }>(
        `/projects/${projectId}/schedules/import?source=${source}`,
        fd,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      )
      .then((r) => r.data);
  },
};
