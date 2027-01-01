import 'server-only';
import { backendFetch } from '@/shared/api/backend';
import { clientIp } from '@/shared/api/client-ip';
import type {
  ConfirmRegistrationRequest,
  DemoSessionResponse,
  ForgotPasswordRequest,
  LoginRequest,
  RefreshRequest,
  RegisterRequest,
  ResetPasswordRequest,
  TokenResponse,
} from './types';

const AUTH_PATH = '/api/v1/auth';

export async function register(request: RegisterRequest): Promise<void> {
  return backendFetch<void>(`${AUTH_PATH}/register`, {
    method: 'POST',
    body: request,
    clientIp: await clientIp(),
  });
}

export async function confirmRegistration(
  request: ConfirmRegistrationRequest,
): Promise<TokenResponse> {
  return backendFetch<TokenResponse>(`${AUTH_PATH}/register/confirm`, {
    method: 'POST',
    body: request,
    clientIp: await clientIp(),
  });
}

export async function login(request: LoginRequest): Promise<TokenResponse> {
  return backendFetch<TokenResponse>(`${AUTH_PATH}/login`, {
    method: 'POST',
    body: request,
    clientIp: await clientIp(),
  });
}

export async function forgotPassword(request: ForgotPasswordRequest): Promise<void> {
  return backendFetch<void>(`${AUTH_PATH}/password/forgot`, {
    method: 'POST',
    body: request,
    clientIp: await clientIp(),
  });
}

export async function resetPassword(request: ResetPasswordRequest): Promise<void> {
  return backendFetch<void>(`${AUTH_PATH}/password/reset`, {
    method: 'POST',
    body: request,
    clientIp: await clientIp(),
  });
}

export async function startDemo(): Promise<DemoSessionResponse> {
  return backendFetch<DemoSessionResponse>(`${AUTH_PATH}/demo`, {
    method: 'POST',
    clientIp: await clientIp(),
  });
}

export function refresh(refreshToken: string): Promise<TokenResponse> {
  const body: RefreshRequest = { refreshToken };
  return backendFetch<TokenResponse>(`${AUTH_PATH}/refresh`, { method: 'POST', body });
}

export function logout(refreshToken: string): Promise<void> {
  const body: RefreshRequest = { refreshToken };
  return backendFetch<void>(`${AUTH_PATH}/logout`, { method: 'POST', body });
}
