import { apiClient } from '../lib/apiClient';
import type { ApiSuccessResponse } from '../types/api';
import type {
  TicketCategoryItem,
  TicketCategoryPayload,
  UpdateTicketCategoryPayload,
} from '../types/ticket';

interface TicketsListData {
  tickets: TicketCategoryItem[];
}

interface SingleTicketData {
  ticket: TicketCategoryItem;
}

export async function listTicketCategories(eventId: string): Promise<TicketCategoryItem[]> {
  const response = await apiClient.get<ApiSuccessResponse<TicketsListData>>(
    `/events/${eventId}/tickets`
  );
  return response.data.data.tickets;
}

export async function createTicketCategory(
  eventId: string,
  payload: TicketCategoryPayload
): Promise<TicketCategoryItem> {
  const response = await apiClient.post<ApiSuccessResponse<SingleTicketData>>(
    `/events/${eventId}/tickets`,
    payload
  );
  return response.data.data.ticket;
}

export async function updateTicketCategory(
  eventId: string,
  ticketId: string,
  payload: UpdateTicketCategoryPayload
): Promise<TicketCategoryItem> {
  const response = await apiClient.patch<ApiSuccessResponse<SingleTicketData>>(
    `/events/${eventId}/tickets/${ticketId}`,
    payload
  );
  return response.data.data.ticket;
}

export async function deleteTicketCategory(eventId: string, ticketId: string): Promise<void> {
  await apiClient.delete(`/events/${eventId}/tickets/${ticketId}`);
}
