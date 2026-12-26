import 'server-only';
import { backendFetch } from '@/shared/api/backend';
import type {
  DemoSessionResponse,
  LoginRequest,
  RefreshRequest,
  RegisterRequest,
  TokenResponse,
  UserResponse,
} from './types';

const AUTH_PATH = '/api/v1/auth';

export function register(request: RegisterRequest): Promise<UserResponse> {
  return backendFetch<UserResponse>(`${AUTH_PATH}/register`, { method: 'POST', body: request });
}

export function login(request: LoginRequest): Promise<TokenResponse> {
  return backendFetch<TokenResponse>(`${AUTH_PATH}/login`, { method: 'POST', body: request });
}

export function startDemo(): Promise<DemoSessionResponse> {
  return backendFetch<DemoSessionResponse>(`${AUTH_PATH}/demo`, { method: 'POST' });
}

export function refresh(refreshToken: string): Promise<TokenResponse> {
  const body: RefreshRequest = { refreshToken };
  return backendFetch<TokenResponse>(`${AUTH_PATH}/refresh`, { method: 'POST', body });
}

export function logout(refreshToken: string): Promise<void> {
  const body: RefreshRequest = { refreshToken };
  return backendFetch<void>(`${AUTH_PATH}/logout`, { method: 'POST', body });
}
