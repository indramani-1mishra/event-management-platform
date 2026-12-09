import type { DynamicFormValues } from './registrationForm';

export interface RegisterParticipantPayload {
  ticketCategoryId: string;
  participantDetails: DynamicFormValues;
}

export interface RegistrationConfirmation {
  id: string;
  registrationId: string;
  eventId: string;
  eventSlug: string;
  eventName: string;
  eventDate: string;
  startTime: string;
  endTime: string;
  locationLabel: string;
  ticketCategoryId: string;
  ticketCategoryName: string;
  participantName: string;
  participantEmail?: string;
  participantPhone: string;
  participantDetails: DynamicFormValues;
  status: 'confirmed' | 'cancelled';
  emailSent: boolean;
  registeredAt: string;
}
