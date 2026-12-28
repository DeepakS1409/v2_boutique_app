import { apiGet, apiPost, apiPut } from '@/services/apiClient';
import { ApiResponse } from '@/types/api';
import {
  AuthResponseData,
  AuthUser,
  LoginMobilePayload,
  RegisterMobilePayload,
} from '@/types/auth';

const MOBILE_FALLBACK_DOMAIN = 'mobile.v2boutique.app';

export function isSyntheticMobileEmail(email?: string | null): boolean {
  if (!email) return false;
  return email.toLowerCase().endsWith(`@${MOBILE_FALLBACK_DOMAIN}`);
}

export async function loginMobile(
  payload: LoginMobilePayload
): Promise<AuthResponseData> {
  const response = await apiPost<ApiResponse<AuthResponseData>>(
    '/auth/login-mobile',
    {
      mobile_number: payload.mobile_number.trim(),
      password: payload.password,
    }
  );
  return response.data;
}

export async function registerMobile(
  payload: RegisterMobilePayload
): Promise<AuthResponseData> {
  const digits = payload.mobile_number.replace(/\D/g, '').slice(-10);
  const trimmedEmail = payload.email?.trim();
  const effectiveEmail =
    trimmedEmail && trimmedEmail.length > 0
      ? trimmedEmail
      : `${digits}@${MOBILE_FALLBACK_DOMAIN}`;

  const response = await apiPost<ApiResponse<AuthResponseData>>(
    '/auth/register-mobile',
    {
      name: payload.name.trim(),
      mobile_number: digits,
      email: effectiveEmail,
      password: payload.password,
      password_confirmation: payload.password_confirmation,
    }
  );

  return response.data;
}

export async function fetchAuthenticatedUser(
  token: string,
  signal?: AbortSignal
): Promise<AuthUser> {
  const response = await apiGet<ApiResponse<AuthUser>>('/auth/me', {
    token,
    signal,
  });
  return response.data;
}

export async function logoutAuthenticatedUser(token: string): Promise<void> {
  await apiPost('/auth/logout', undefined, { token });
}

export interface UpdateProfilePayload {
  name: string;
  email: string;
  mobile_number?: string | null;
}

export async function updateCustomerProfile(
  token: string,
  payload: UpdateProfilePayload
): Promise<AuthUser> {
  const response = await apiPut<ApiResponse<AuthUser>>(
    '/account/profile',
    {
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      mobile_number: payload.mobile_number?.trim() || null,
    },
    { token }
  );
  return response.data;
}
