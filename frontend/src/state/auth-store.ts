import { create } from 'zustand';
import { MeResponse, Membership, PublicUser } from '@/api/types';
import * as authApi from '@/api/auth';
import { setupApi } from '@/api/setup';
import { tokens } from '@/api/client';

interface AuthState {
  user: PublicUser | null;
  memberships: Membership[];
  loading: boolean;
  needsSetup: boolean;
  // The project the user is currently working in. Persisted in localStorage.
  currentProjectId: string | null;

  bootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  setCurrentProject: (id: string | null) => void;
}

const CURRENT_PROJECT_KEY = 'spt.currentProject';

function hydrate(data: MeResponse) {
  return {
    user: data.user,
    memberships: data.memberships,
  };
}

export const useAuth = create<AuthState>((set, get) => ({
  user: null,
  memberships: [],
  loading: true,
  needsSetup: false,
  currentProjectId: localStorage.getItem(CURRENT_PROJECT_KEY),

  async bootstrap() {
    // First-time setup check happens BEFORE auth — if no admin exists,
    // we route to /setup regardless of token state.
    try {
      const status = await setupApi.status();
      if (status.needsSetup) {
        set({ needsSetup: true, loading: false });
        return;
      }
    } catch {
      // Backend unreachable — fall through and let the user see /login error.
    }
    if (!tokens.access) { set({ loading: false }); return; }
    try {
      const me = await authApi.me();
      set({ ...hydrate(me), loading: false });
    } catch {
      tokens.clear();
      set({ user: null, memberships: [], loading: false });
    }
  },

  async login(email, password) {
    await authApi.login(email, password);
    const me = await authApi.me();
    set({ ...hydrate(me), loading: false, needsSetup: false });
    if (!get().currentProjectId && me.memberships[0]) {
      get().setCurrentProject(me.memberships[0].projectId);
    }
  },

  async logout() {
    await authApi.logout();
    localStorage.removeItem(CURRENT_PROJECT_KEY);
    set({ user: null, memberships: [], currentProjectId: null });
  },

  setCurrentProject(id) {
    if (id) localStorage.setItem(CURRENT_PROJECT_KEY, id);
    else localStorage.removeItem(CURRENT_PROJECT_KEY);
    set({ currentProjectId: id });
  },
}));

export function useCurrentMembership(): Membership | undefined {
  const { memberships, currentProjectId } = useAuth();
  return memberships.find((m) => m.projectId === currentProjectId);
}
