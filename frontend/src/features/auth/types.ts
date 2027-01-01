export type RegisterRequest = {
  email: string;
  password: string;
  displayName: string;
};

export type LoginRequest = {
  email: string;
  password: string;
};

export type ForgotPasswordRequest = {
  email: string;
};

export type ResetPasswordRequest = {
  token: string;
  newPassword: string;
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

export type DemoSessionResponse = Omit<TokenResponse, 'refreshToken'>;

export type UserResponse = {
  id: string;
  email: string;
  displayName: string;
};
