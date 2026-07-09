import { useEffect } from 'react';
import { useAuth } from '@/state/auth-store';
import { AppRouter } from '@/routes/router';

export function App() {
  const bootstrap = useAuth((s) => s.bootstrap);
  useEffect(() => { bootstrap(); }, [bootstrap]);
  return <AppRouter />;
}
