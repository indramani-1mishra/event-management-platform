import type { DynamicFormValues } from './registrationForm';
import type { TicketCategoryItem } from './ticket';

export interface ParticipantItem {
  id: string;
  registrationId: string;
  eventId: string;
  ticketCategoryId: string;
  ticketCategoryName: string;
  participantName: string;
  participantEmail: string;
  participantPhone: string;
  participantDetails: DynamicFormValues;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
}

export interface EventParticipantsSummary {
  totalRegistrations: number;
  maxRegistrations: number | null;
  ticketCategories: TicketCategoryItem[];
}

export interface EventParticipantsResponse {
  summary: EventParticipantsSummary;
  participants: ParticipantItem[];
}

export interface ParticipantFilterParams {
  search?: string;
  ticketCategoryId?: string;
  startDate?: string;
  endDate?: string;
}
