import { SetMetadata } from '@nestjs/common';

export type ProjectRoleCode = 'ADMIN' | 'PM' | 'SUPERVISOR' | 'FIELD' | 'VIEWER';

export const PROJECT_ROLES_KEY = 'projectRoles';

// Mark a route with the per-project roles allowed to access it.
// Global admins bypass this check entirely.
export const ProjectRoles = (...roles: ProjectRoleCode[]) =>
  SetMetadata(PROJECT_ROLES_KEY, roles);
