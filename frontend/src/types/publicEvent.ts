import type { EventItem } from './event';
import type { LandingPageConfig } from './landingPage';
import type { RegistrationFormConfig } from './registrationForm';
import type { TicketCategoryItem } from './ticket';

export interface PublicRegistrationAvailability {
  canRegister: boolean;
  isRegistrationClosed: boolean;
  isEventFull: boolean;
  hasAvailableTickets: boolean;
  reason: string | null;
}

export interface PublicEventDetails {
  event: EventItem;
  organization: {
    name: string;
    logo: string;
  };
  landingPage: LandingPageConfig;
  form: RegistrationFormConfig;
  tickets: TicketCategoryItem[];
  registrationAvailability: PublicRegistrationAvailability;
}
