import { apiClient } from '../lib/apiClient';
import type { ApiSuccessResponse } from '../types/api';
import type { EventParticipantsResponse, ParticipantFilterParams } from '../types/participant';

function sanitizeParams(filters?: ParticipantFilterParams): ParticipantFilterParams {
  if (!filters) {
    return {};
  }

  return {
    search: filters.search?.trim() || undefined,
    ticketCategoryId: filters.ticketCategoryId || undefined,
    startDate: filters.startDate || undefined,
    endDate: filters.endDate || undefined,
  };
}

export async function listEventParticipants(
  eventId: string,
  filters?: ParticipantFilterParams
): Promise<EventParticipantsResponse> {
  const response = await apiClient.get<ApiSuccessResponse<EventParticipantsResponse>>(
    `/events/${eventId}/participants`,
    { params: sanitizeParams(filters) }
  );
  return response.data.data;
}

export async function downloadParticipantsCsv(
  eventId: string,
  slug: string,
  filters?: ParticipantFilterParams
): Promise<void> {
  const response = await apiClient.get<Blob>(`/events/${eventId}/participants/export`, {
    params: sanitizeParams(filters),
    responseType: 'blob',
  });

  const blobUrl = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = `${slug}-participants.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(blobUrl);
}
