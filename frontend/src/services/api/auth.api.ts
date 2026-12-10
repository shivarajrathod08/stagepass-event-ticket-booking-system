import type {
  AuthResponse,
  AuthUser,
  LoginPayload,
  RegisterPayload,
} from '../../types/auth.types';
import { apiRequest } from './client';

export const authApi = {
  login(payload: LoginPayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: payload,
    });
  },

  register(payload: RegisterPayload): Promise<AuthResponse> {
    return apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: payload,
    });
  },

  getProfile(): Promise<AuthUser> {
    return apiRequest<AuthUser>('/auth/me', {
      method: 'GET',
      requiresAuth: true,
    });
  },
};
