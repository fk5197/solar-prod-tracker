import { api } from './client';
import { Timesheet, TimesheetStatus } from './types';

export interface TimesheetLineInput {
  regularHrs: number;
  overtimeHrs?: number;
  doubleHrs?: number;
  notes?: string;
  activityId?: string;
  categoryId?: string;
  featureId?: string;
}

export interface TimesheetEntryInput {
  personnelId: string;
  lines: TimesheetLineInput[];
}

export interface CreateTimesheetInput {
  date: string;
  notes?: string;
  entries: TimesheetEntryInput[];
}

export interface ListTimesheetsFilter {
  from?: string; to?: string;
  status?: TimesheetStatus;
  submittedById?: string;
}

export const timesheetsApi = {
  list: (projectId: string, q: ListTimesheetsFilter = {}) =>
    api.get<Timesheet[]>(`/projects/${projectId}/timesheets`, { params: q }).then((r) => r.data),
  get: (projectId: string, id: string) =>
    api.get<Timesheet>(`/projects/${projectId}/timesheets/${id}`).then((r) => r.data),
  create: (projectId: string, body: CreateTimesheetInput) =>
    api.post<Timesheet>(`/projects/${projectId}/timesheets`, body).then((r) => r.data),
  submit: (projectId: string, id: string) =>
    api.post<Timesheet>(`/projects/${projectId}/timesheets/${id}/submit`).then((r) => r.data),
  approve: (projectId: string, id: string) =>
    api.post<Timesheet>(`/projects/${projectId}/timesheets/${id}/approve`).then((r) => r.data),
  reject: (projectId: string, id: string, reason: string) =>
    api.post<Timesheet>(`/projects/${projectId}/timesheets/${id}/reject`, { reason }).then((r) => r.data),
};
