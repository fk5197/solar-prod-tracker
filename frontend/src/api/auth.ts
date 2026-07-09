import { api, tokens } from './client';
import { LoginResponse, MeResponse } from './types';

export async function login(email: string, password: string): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/auth/login', { email, password });
  tokens.set(data.accessToken, data.refreshToken);
  return data;
}

export async function me(): Promise<MeResponse> {
  const { data } = await api.get<MeResponse>('/auth/me');
  return data;
}

export async function logout(): Promise<void> {
  try { await api.post('/auth/logout'); } catch { /* network errors are fine */ }
  tokens.clear();
}
