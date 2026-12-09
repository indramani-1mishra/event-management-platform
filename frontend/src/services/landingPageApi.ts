import { apiClient } from '../lib/apiClient';
import type { ApiSuccessResponse } from '../types/api';
import type { LandingPageConfig, SaveLandingPagePayload } from '../types/landingPage';

interface LandingPageResponseData {
  landingPage: LandingPageConfig;
}

export async function getLandingPage(eventId: string): Promise<LandingPageConfig> {
  const response = await apiClient.get<ApiSuccessResponse<LandingPageResponseData>>(
    `/events/${eventId}/landing-page`
  );
  return response.data.data.landingPage;
}

export async function saveLandingPage(
  eventId: string,
  payload: SaveLandingPagePayload
): Promise<LandingPageConfig> {
  const response = await apiClient.put<ApiSuccessResponse<LandingPageResponseData>>(
    `/events/${eventId}/landing-page`,
    payload
  );
  return response.data.data.landingPage;
}
