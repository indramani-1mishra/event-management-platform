import { apiClient } from '../lib/apiClient';
import type { ApiSuccessResponse } from '../types/api';
import type { FormFieldConfig, RegistrationFormConfig } from '../types/registrationForm';

interface RegistrationFormResponseData {
  form: RegistrationFormConfig;
}

export async function getRegistrationForm(eventId: string): Promise<RegistrationFormConfig> {
  const response = await apiClient.get<ApiSuccessResponse<RegistrationFormResponseData>>(
    `/events/${eventId}/form`
  );
  return response.data.data.form;
}

export async function saveRegistrationForm(
  eventId: string,
  fields: FormFieldConfig[]
): Promise<RegistrationFormConfig> {
  const response = await apiClient.put<ApiSuccessResponse<RegistrationFormResponseData>>(
    `/events/${eventId}/form`,
    { fields }
  );
  return response.data.data.form;
}
