import { useAuth } from '@/state/auth-store';
import { Navigate } from 'react-router-dom';

// Pages that require a selected project use this to get the id without checking
// for null at every call site. Returns null + a redirect element if missing.
export function useCurrentProjectId(): { projectId: string | null; gate: JSX.Element | null } {
  const projectId = useAuth((s) => s.currentProjectId);
  const gate = projectId ? null : <Navigate to="/projects" replace />;
  return { projectId, gate };
}
