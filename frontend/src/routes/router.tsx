import { Routes, Route, Navigate } from 'react-router-dom';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { AppShell } from '@/components/AppShell';
import { LoginPage } from '@/pages/LoginPage';
import { SetupPage } from '@/pages/SetupPage';
import { ProjectsPage } from '@/pages/ProjectsPage';
import { useAuth } from '@/state/auth-store';
import { DashboardPage } from '@/pages/DashboardPage';
import { MapPage } from '@/pages/MapPage';
import { ProductionPage } from '@/pages/ProductionPage';
import { TimesheetsPage } from '@/pages/TimesheetsPage';
import { TimesheetDetailPage } from '@/pages/TimesheetDetailPage';
import { ReportsPage } from '@/pages/ReportsPage';

export function AppRouter() {
  const needsSetup = useAuth((s) => s.needsSetup);
  // If the backend reports no admin exists, force every route through /setup.
  if (needsSetup) {
    return (
      <Routes>
        <Route path="/setup" element={<SetupPage />} />
        <Route path="*" element={<Navigate to="/setup" replace />} />
      </Routes>
    );
  }
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/setup" element={<Navigate to="/login" replace />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppShell />}>
          <Route path="/" element={<Navigate to="/projects" replace />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/production" element={<ProductionPage />} />
          <Route path="/timesheets" element={<TimesheetsPage />} />
          <Route path="/timesheets/:id" element={<TimesheetDetailPage />} />
          <Route path="/reports" element={<ReportsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
