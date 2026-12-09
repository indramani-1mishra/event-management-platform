import { apiClient } from '../lib/apiClient';
import type { ApiSuccessResponse } from '../types/api';
import type { PublicEventDetails } from '../types/publicEvent';

export async function getPublicEventBySlug(slug: string): Promise<PublicEventDetails> {
  const response = await apiClient.get<ApiSuccessResponse<PublicEventDetails>>(
    `/public/events/${encodeURIComponent(slug)}`
  );
  return response.data.data;
}
