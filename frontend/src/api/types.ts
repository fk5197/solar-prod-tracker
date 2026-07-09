// Shared response types. Kept loose where the backend returns Prisma rows verbatim.

export interface PublicUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isGlobalAdmin: boolean;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: PublicUser;
}

export interface Membership {
  projectId: string;
  projectName: string;
  projectCode: string;
  roleCode: string;
  roleName: string;
}

export interface MeResponse {
  user: PublicUser;
  memberships: Membership[];
}

export interface Project {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  timezone: string;
  startDate?: string | null;
  endDate?: string | null;
  isArchived: boolean;
}

export interface WorkCategory {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
  attributes: AttributeDefinition[];
}

export interface AttributeDefinition {
  id: string;
  categoryId: string;
  code: string;
  name: string;
  defaultUnit: string;
  budgetedQty: string | number | null;
  sortOrder: number;
}

export interface Crew {
  id: string;
  name: string;
  supervisorId: string | null;
  isActive: boolean;
  supervisor?: PublicUser | null;
  _count?: { personnel: number };
}

export interface Personnel {
  id: string;
  firstName: string;
  lastName: string;
  crewId: string | null;
  userId: string | null;
  externalId: string | null;
  trade: string | null;
  isActive: boolean;
  crew?: Crew | null;
  user?: { id: string; email: string } | null;
}

export interface KmzFile {
  id: string;
  filename: string;
  featureCount: number;
  createdAt: string;
  uploadedBy: { id: string; email: string };
}

export interface GeoJsonFeature {
  type: 'Feature';
  geometry: { type: string; coordinates: unknown } | null;
  properties: {
    id: string;
    layer: string | null;
    name: string | null;
    [k: string]: unknown;
  };
}

export interface GeoJsonFeatureCollection {
  type: 'FeatureCollection';
  features: GeoJsonFeature[];
}

export interface Activity {
  id: string;
  externalId: string;
  wbs: string | null;
  name: string;
  startDate: string | null;
  finishDate: string | null;
  budgetedQty: string | number | null;
  unit: string | null;
}

export interface ProductionRecord {
  id: string;
  date: string;
  qty: string | number;
  unit: string;
  notes: string | null;
  attribute: { id: string; name: string; defaultUnit: string };
  category: { id: string; name: string };
  crew?: Crew | null;
  personnel?: Personnel | null;
  activityId: string | null;
  featureId: string | null;
}

export interface AttributeProgress {
  category: { id: string; code: string; name: string };
  attribute: { id: string; code: string; name: string; unit: string };
  budgetedQty: number | null;
  actualQty: number;
  pctComplete: number | null;
}

export type TimesheetStatus = 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED';

export interface TimesheetLine {
  id: string;
  regularHrs: string | number;
  overtimeHrs: string | number;
  doubleHrs: string | number;
  notes: string | null;
  activityId: string | null;
  categoryId: string | null;
  featureId: string | null;
}

export interface TimesheetEntry {
  id: string;
  personnelId: string;
  personnel?: Personnel;
  lines: TimesheetLine[];
}

export interface Timesheet {
  id: string;
  projectId: string;
  date: string;
  status: TimesheetStatus;
  notes: string | null;
  submittedAt: string | null;
  approvedAt: string | null;
  rejectionReason: string | null;
  submittedBy: { id: string; email: string };
  approvedBy: { id: string; email: string } | null;
  entries: TimesheetEntry[];
}

export interface ProjectSummary {
  counts: {
    crews: number;
    personnel: number;
    kmz: number;
    features: number;
    activities: number;
  };
  last7DaysProductionRecords: number;
  pendingTimesheetApprovals: number;
}

export interface HoursByActivity {
  activityId: string | null;
  externalId: string | null;
  name: string | null;
  regularHrs: string | number;
  overtimeHrs: string | number;
  doubleHrs: string | number;
  totalHrs: string | number;
}

export interface Productivity {
  attributeId: string;
  attributeName: string;
  unit: string;
  actualQty: string | number;
  totalHrs: string | number;
  qtyPerHour: string | number | null;
}
