import axios, { AxiosError, AxiosRequestConfig } from 'axios';

// Accepts either a full URL (VITE_API_BASE_URL, dev mode) or just a hostname
// (VITE_API_BASE_HOST, injected by Render's fromService → host). The hostname
// path means cloud deploys need ZERO manual env-var configuration.
const envUrl  = import.meta.env.VITE_API_BASE_URL as string | undefined;
const envHost = import.meta.env.VITE_API_BASE_HOST as string | undefined;
const baseRoot = envUrl
  ?? (envHost ? `https://${envHost}` : 'http://localhost:4000');
const BASE_URL = baseRoot + '/api';

const ACCESS_KEY = 'spt.access';
const REFRESH_KEY = 'spt.refresh';

export const tokens = {
  get access() { return localStorage.getItem(ACCESS_KEY); },
  get refresh() { return localStorage.getItem(REFRESH_KEY); },
  set(access: string, refresh: string) {
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },
  clear() {
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

export const api = axios.create({ baseURL: BASE_URL });

api.interceptors.request.use((cfg) => {
  const t = tokens.access;
  if (t && cfg.headers) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

// In-flight refresh promise so concurrent 401s only trigger one refresh.
let refreshing: Promise<string> | null = null;

async function refreshTokens(): Promise<string> {
  const rt = tokens.refresh;
  if (!rt) throw new Error('No refresh token');
  const { data } = await axios.post(`${BASE_URL}/auth/refresh`, { refreshToken: rt });
  tokens.set(data.accessToken, data.refreshToken);
  return data.accessToken;
}

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as (AxiosRequestConfig & { _retry?: boolean }) | undefined;
    const status = error.response?.status;

    // Don't try to refresh the refresh call itself.
    if (
      status === 401 &&
      original &&
      !original._retry &&
      !original.url?.includes('/auth/refresh') &&
      !original.url?.includes('/auth/login')
    ) {
      original._retry = true;
      try {
        const newToken = await (refreshing ??= refreshTokens());
        refreshing = null;
        if (original.headers) {
          (original.headers as Record<string, string>).Authorization = `Bearer ${newToken}`;
        }
        return api.request(original);
      } catch (e) {
        refreshing = null;
        tokens.clear();
        // Soft redirect — the router's ProtectedRoute will kick the user back to /login.
        if (window.location.pathname !== '/login') window.location.assign('/login');
        throw e;
      }
    }
    throw error;
  },
);
