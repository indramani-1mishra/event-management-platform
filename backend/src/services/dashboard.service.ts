import type { RegistrationDocument } from '../models/Registration.model';
import { EventRepository } from '../repositories/event.repository';
import { RegistrationRepository } from '../repositories/registration.repository';
import { toEventResponse, type EventResponseDto } from './event.service';

export interface DashboardStatsDto {
  totalEvents: number;
  activeEvents: number;
  totalRegistrations: number;
  upcomingEventsCount: number;
  pastEventsCount: number;
}

export interface RecentRegistrationDto {
  id: string;
  registrationId: string;
  participantName: string;
  participantEmail: string;
  eventId: string;
  eventName: string;
  eventSlug: string;
  ticketCategoryName: string;
  status: 'confirmed' | 'cancelled';
  createdAt: Date;
}

export interface OrganizationDashboardDto {
  stats: DashboardStatsDto;
  upcomingEvents: EventResponseDto[];
  pastEvents: EventResponseDto[];
  recentRegistrations: RecentRegistrationDto[];
}

interface PopulatedEventRef {
  _id?: { toString(): string };
  name?: string;
  slug?: string;
}

interface PopulatedTicketRef {
  name?: string;
}

function mapRecentRegistration(doc: RegistrationDocument): RecentRegistrationDto {
  const populatedEvent = doc.eventId as unknown as PopulatedEventRef;
  const populatedTicket = doc.ticketCategoryId as unknown as PopulatedTicketRef;

  const eventId =
    populatedEvent && populatedEvent._id ? populatedEvent._id.toString() : doc.eventId.toString();

  return {
    id: doc._id.toString(),
    registrationId: doc.registrationId,
    participantName: doc.participantName || 'Attendee',
    participantEmail: doc.participantEmail ?? '',
    eventId,
    eventName: populatedEvent?.name ?? 'Event',
    eventSlug: populatedEvent?.slug ?? '',
    ticketCategoryName: populatedTicket?.name ?? 'Ticket',
    status: doc.status,
    createdAt: doc.createdAt,
  };
}

export class DashboardService {
  constructor(
    private readonly eventRepo: EventRepository,
    private readonly registrationRepo: RegistrationRepository
  ) {}

  async getOrganizationDashboard(organizationId: string): Promise<OrganizationDashboardDto> {
    const [events, totalRegistrations, recentDocs] = await Promise.all([
      this.eventRepo.findAllByOrganization(organizationId),
      this.registrationRepo.countConfirmedByOrganization(organizationId),
      this.registrationRepo.findRecentByOrganization(organizationId, 10),
    ]);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayMs = startOfToday.getTime();

    const mappedEvents = events.map(toEventResponse);

    const upcomingEvents = mappedEvents
      .filter(
        (event) => event.status !== 'cancelled' && new Date(event.eventDate).getTime() >= todayMs
      )
      .sort((a, b) => new Date(a.eventDate).getTime() - new Date(b.eventDate).getTime());

    const pastEvents = mappedEvents
      .filter((event) => new Date(event.eventDate).getTime() < todayMs)
      .sort((a, b) => new Date(b.eventDate).getTime() - new Date(a.eventDate).getTime());

    const activeEvents = mappedEvents.filter((event) => event.status === 'published').length;

    return {
      stats: {
        totalEvents: mappedEvents.length,
        activeEvents,
        totalRegistrations,
        upcomingEventsCount: upcomingEvents.length,
        pastEventsCount: pastEvents.length,
      },
      upcomingEvents,
      pastEvents,
      recentRegistrations: recentDocs.map(mapRecentRegistration),
    };
  }
}
