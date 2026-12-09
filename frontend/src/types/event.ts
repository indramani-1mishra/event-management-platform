export type EventLocationType = 'online' | 'offline';
export type EventStatus = 'draft' | 'published' | 'cancelled';

export interface EventVenue {
  name?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  meetingLink?: string;
}

export interface EventOrganizerDetails {
  name: string;
  email?: string;
  phone?: string;
  website?: string;
}

export interface EventContactInformation {
  email: string;
  phone?: string;
}

export interface EventItem {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  locationType: EventLocationType;
  venue: EventVenue;
  organizerDetails: EventOrganizerDetails;
  contactInformation: EventContactInformation;
  banner: string;
  logo: string;
  status: EventStatus;
  isRegistrationClosed: boolean;
  maxRegistrations: number | null;
  registeredCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface EventMutationPayload {
  name: string;
  slug?: string;
  description: string;
  category: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  locationType: EventLocationType;
  venue?: EventVenue;
  organizerDetails: EventOrganizerDetails;
  contactInformation: EventContactInformation;
  banner?: string;
  logo?: string;
  status?: EventStatus;
  isRegistrationClosed?: boolean;
  maxRegistrations?: number | null;
}

export type UpdateEventPayload = Partial<EventMutationPayload>;
