import { apiClient } from '../lib/apiClient';
import type { ApiSuccessResponse } from '../types/api';
import type {
  EventItem,
  EventMutationPayload,
  EventStatus,
  UpdateEventPayload,
} from '../types/event';

interface EventsListData {
  events: EventItem[];
}

interface SingleEventData {
  event: EventItem;
}

interface UploadImageData {
  url: string;
  filename: string;
  mimetype: string;
  size: number;
}

export function resolveMediaUrl(value?: string): string {
  if (!value) {
    return '';
  }
  if (/^https?:\/\//.test(value)) {
    return value;
  }

  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
  const serverOrigin = apiBase.replace(/\/api\/?$/, '');
  return `${serverOrigin}${value.startsWith('/') ? value : `/${value}`}`;
}

export async function listEvents(filters?: {
  status?: EventStatus;
  search?: string;
}): Promise<EventItem[]> {
  const response = await apiClient.get<ApiSuccessResponse<EventsListData>>('/events', {
    params: filters,
  });
  return response.data.data.events;
}

export async function getEventById(eventId: string): Promise<EventItem> {
  const response = await apiClient.get<ApiSuccessResponse<SingleEventData>>(`/events/${eventId}`);
  return response.data.data.event;
}

export async function createEvent(payload: EventMutationPayload): Promise<EventItem> {
  const response = await apiClient.post<ApiSuccessResponse<SingleEventData>>('/events', payload);
  return response.data.data.event;
}

export async function updateEvent(
  eventId: string,
  payload: UpdateEventPayload
): Promise<EventItem> {
  const response = await apiClient.patch<ApiSuccessResponse<SingleEventData>>(
    `/events/${eventId}`,
    payload
  );
  return response.data.data.event;
}

export async function deleteEvent(eventId: string): Promise<void> {
  await apiClient.delete(`/events/${eventId}`);
}

export async function uploadImageFile(file: File): Promise<string> {
  const formData = new FormData();
  formData.append('image', file);

  const response = await apiClient.post<ApiSuccessResponse<UploadImageData>>(
    '/uploads/image',
    formData,
    {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    }
  );

  return response.data.data.url;
}
