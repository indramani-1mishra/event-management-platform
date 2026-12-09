import { EventRepository } from '../repositories/event.repository';
import { LandingPageRepository } from '../repositories/landingPage.repository';
import { OrganizationRepository } from '../repositories/organization.repository';
import { RegistrationFormRepository } from '../repositories/registrationForm.repository';
import { TicketCategoryRepository } from '../repositories/ticketCategory.repository';
import { AppError } from '../utils/AppError';
import { toEventResponse, type EventResponseDto } from './event.service';
import { LandingPageService, type LandingPageDto } from './landingPage.service';
import { RegistrationFormService, type RegistrationFormDto } from './registrationForm.service';
import { toTicketCategoryDto, type TicketCategoryDto } from './ticketCategory.service';

export interface PublicRegistrationAvailability {
  canRegister: boolean;
  isRegistrationClosed: boolean;
  isEventFull: boolean;
  hasAvailableTickets: boolean;
  reason: string | null;
}

export interface PublicEventDetailsDto {
  event: EventResponseDto;
  organization: {
    name: string;
    logo: string;
  };
  landingPage: LandingPageDto;
  form: RegistrationFormDto;
  tickets: TicketCategoryDto[];
  registrationAvailability: PublicRegistrationAvailability;
}

export class PublicEventService {
  private readonly landingPageService: LandingPageService;
  private readonly formService: RegistrationFormService;

  constructor(
    private readonly eventRepo: EventRepository,
    private readonly organizationRepo: OrganizationRepository,
    landingPageRepo: LandingPageRepository,
    formRepo: RegistrationFormRepository,
    private readonly ticketRepo: TicketCategoryRepository
  ) {
    this.landingPageService = new LandingPageService(landingPageRepo);
    this.formService = new RegistrationFormService(formRepo);
  }

  async getPublishedEventBySlug(slug: string): Promise<PublicEventDetailsDto> {
    const normalizedSlug = slug.toLowerCase().trim();
    const event = await this.eventRepo.findBySlug(normalizedSlug);

    if (!event || event.status !== 'published') {
      throw new AppError('Published event not found', 404);
    }

    const organization = await this.organizationRepo.findById(event.organizationId.toString());
    if (!organization || !organization.isActive) {
      throw new AppError('Published event not found', 404);
    }

    const eventId = event._id.toString();
    const now = new Date();

    const [landingPage, form, activeTickets] = await Promise.all([
      this.landingPageService.getLandingPage(event),
      this.formService.getFormForEvent(eventId),
      this.ticketRepo.findActiveByEventId(eventId),
    ]);

    const tickets = activeTickets.map((ticket) => toTicketCategoryDto(ticket, now));
    const isEventFull =
      typeof event.maxRegistrations === 'number' && event.registeredCount >= event.maxRegistrations;
    const hasAvailableTickets = tickets.some((ticket) => ticket.isAvailable);
    const canRegister = !event.isRegistrationClosed && !isEventFull && hasAvailableTickets;

    let reason: string | null = null;
    if (event.isRegistrationClosed) {
      reason = 'Registrations for this event have been closed by the organizer.';
    } else if (isEventFull) {
      reason = 'This event has reached its maximum registration capacity.';
    } else if (!hasAvailableTickets) {
      reason =
        tickets.length === 0
          ? 'No ticket categories are currently open for this event.'
          : 'All ticket categories are currently sold out or outside their registration window.';
    }

    return {
      event: toEventResponse(event),
      organization: {
        name: organization.name,
        logo: organization.logo ?? '',
      },
      landingPage,
      form,
      tickets,
      registrationAvailability: {
        canRegister,
        isRegistrationClosed: event.isRegistrationClosed,
        isEventFull,
        hasAvailableTickets,
        reason,
      },
    };
  }
}
