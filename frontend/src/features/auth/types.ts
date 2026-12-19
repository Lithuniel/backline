/**
 * Hand-written types of the authentication API (backend /api/v1/auth).
 */

export type RegisterRequest = {
  email: string;
  password: string;
  displayName: string;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type RefreshRequest = {
  refreshToken: string;
};

export type TokenResponse = {
  tokenType: 'Bearer';
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
};

export type UserResponse = {
  id: string;
  email: string;
  displayName: string;
};
