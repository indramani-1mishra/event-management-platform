import { apiClient } from '../lib/apiClient';
import type { ApiSuccessResponse } from '../types/api';
import type { RegisterParticipantPayload, RegistrationConfirmation } from '../types/registration';

interface RegistrationConfirmationData {
  confirmation: RegistrationConfirmation;
}

export function getConfirmationStorageKey(slug: string): string {
  return `emp_registration_confirmation_${slug}`;
}

export async function registerForEvent(
  slug: string,
  payload: RegisterParticipantPayload
): Promise<RegistrationConfirmation> {
  const response = await apiClient.post<ApiSuccessResponse<RegistrationConfirmationData>>(
    `/public/events/${encodeURIComponent(slug)}/register`,
    payload
  );
  return response.data.data.confirmation;
}
