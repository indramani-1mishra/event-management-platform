import axios from 'axios';
import { apiClient } from '../lib/apiClient';
import type { ApiSuccessResponse } from '../types/api';
import type {
  AuthOrganizationData,
  LoginPayload,
  OrganizationProfile,
  RegisterPayload,
  UpdateProfilePayload,
} from '../types/auth';

interface ApiErrorShape {
  message?: string;
  errors?: Array<{ field: string; message: string }>;
}

export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError<ApiErrorShape>(error)) {
    const firstFieldError = error.response?.data?.errors?.[0]?.message;
    if (firstFieldError) {
      return firstFieldError;
    }
    const serverMessage = error.response?.data?.message;
    if (serverMessage) {
      return serverMessage;
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return fallback;
}

export async function registerOrganization(payload: RegisterPayload): Promise<OrganizationProfile> {
  const response = await apiClient.post<ApiSuccessResponse<AuthOrganizationData>>(
    '/auth/register',
    payload
  );
  return response.data.data.organization;
}

export async function loginOrganization(payload: LoginPayload): Promise<OrganizationProfile> {
  const response = await apiClient.post<ApiSuccessResponse<AuthOrganizationData>>(
    '/auth/login',
    payload
  );
  return response.data.data.organization;
}

export async function logoutOrganization(): Promise<void> {
  await apiClient.post('/auth/logout');
}

export async function getCurrentOrganization(): Promise<OrganizationProfile> {
  const response = await apiClient.get<ApiSuccessResponse<AuthOrganizationData>>('/auth/me');
  return response.data.data.organization;
}

export async function updateOrganizationProfile(
  payload: UpdateProfilePayload
): Promise<OrganizationProfile> {
  const response = await apiClient.patch<ApiSuccessResponse<AuthOrganizationData>>(
    '/organizations/profile',
    payload
  );
  return response.data.data.organization;
}
