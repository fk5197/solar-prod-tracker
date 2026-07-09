import { api } from './client';
import { AttributeProgress, ProductionRecord } from './types';

export interface ProductionFilter {
  from?: string; to?: string;
  categoryId?: string; attributeId?: string;
  crewId?: string; activityId?: string;
}

export interface CreateProductionInput {
  date: string;
  categoryId: string;
  attributeId: string;
  qty: number;
  unit: string;
  notes?: string;
  activityId?: string;
  featureId?: string;
  crewId?: string;
  personnelId?: string;
  lat?: number; lng?: number;
}

export const productionApi = {
  list: (projectId: string, q: ProductionFilter = {}) =>
    api.get<ProductionRecord[]>(`/projects/${projectId}/production`, { params: q }).then((r) => r.data),
  create: (projectId: string, body: CreateProductionInput) =>
    api.post<ProductionRecord>(`/projects/${projectId}/production`, body).then((r) => r.data),
  progressByAttribute: (projectId: string) =>
    api.get<AttributeProgress[]>(`/projects/${projectId}/production/progress/by-attribute`).then((r) => r.data),
  progressByFeature: (projectId: string, attributeId: string) =>
    api.get<{ featureId: string; layer: string | null; name: string | null; qty: string }[]>(
      `/projects/${projectId}/production/progress/by-feature`,
      { params: { attributeId } },
    ).then((r) => r.data),
};
