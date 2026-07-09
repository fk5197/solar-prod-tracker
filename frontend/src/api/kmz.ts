import { api } from './client';
import { GeoJsonFeatureCollection, KmzFile } from './types';

export const kmzApi = {
  list: (projectId: string) =>
    api.get<KmzFile[]>(`/projects/${projectId}/kmz`).then((r) => r.data),
  features: (projectId: string) =>
    api.get<GeoJsonFeatureCollection>(`/projects/${projectId}/kmz/features`).then((r) => r.data),
  upload: (projectId: string, file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    return api
      .post<{ kmzFileId: string; featureCount: number }>(
        `/projects/${projectId}/kmz/upload`,
        fd,
        { headers: { 'Content-Type': 'multipart/form-data' } },
      )
      .then((r) => r.data);
  },
};
