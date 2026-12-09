import type {
  EventDocument,
  EventLocationType,
  EventStatus,
  IEventContactInformation,
  IEventOrganizerDetails,
  IEventVenue,
} from '../models/Event.model';
import { EventRepository, type UpdateEventData } from '../repositories/event.repository';
import { AppError } from '../utils/AppError';
import { generateUniqueSlug } from '../utils/slugify';
import type {
  CreateEventInput,
  ListEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator';

export interface EventResponseDto {
  id: string;
  organizationId: string;
  name: string;
  slug: string;
  description: string;
  category: string;
  eventDate: Date;
  startTime: string;
  endTime: string;
  locationType: EventLocationType;
  venue: IEventVenue;
  organizerDetails: IEventOrganizerDetails;
  contactInformation: IEventContactInformation;
  banner: string;
  logo: string;
  status: EventStatus;
  isRegistrationClosed: boolean;
  maxRegistrations: number | null;
  registeredCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export function toEventResponse(event: EventDocument): EventResponseDto {
  return {
    id: event._id.toString(),
    organizationId: event.organizationId.toString(),
    name: event.name,
    slug: event.slug,
    description: event.description,
    category: event.category,
    eventDate: event.eventDate,
    startTime: event.startTime,
    endTime: event.endTime,
    locationType: event.locationType,
    venue: event.venue ?? {},
    organizerDetails: event.organizerDetails,
    contactInformation: event.contactInformation,
    banner: event.banner ?? '',
    logo: event.logo ?? '',
    status: event.status,
    isRegistrationClosed: event.isRegistrationClosed,
    maxRegistrations: event.maxRegistrations ?? null,
    registeredCount: event.registeredCount ?? 0,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
  };
}

export class EventService {
  constructor(private readonly eventRepo: EventRepository) {}

  async createEvent(organizationId: string, input: CreateEventInput): Promise<EventResponseDto> {
    const slugSource = input.slug?.trim() || input.name;
    const uniqueSlug = await generateUniqueSlug(slugSource, (candidate) =>
      this.eventRepo.slugExists(candidate)
    );

    const created = await this.eventRepo.createForOrganization(organizationId, {
      name: input.name,
      slug: uniqueSlug,
      description: input.description,
      category: input.category,
      eventDate: input.eventDate,
      startTime: input.startTime,
      endTime: input.endTime,
      locationType: input.locationType,
      venue: input.venue ?? {},
      organizerDetails: input.organizerDetails,
      contactInformation: input.contactInformation,
      banner: input.banner ?? '',
      logo: input.logo ?? '',
      status: input.status ?? 'draft',
      isRegistrationClosed: input.isRegistrationClosed ?? false,
      maxRegistrations: input.maxRegistrations ?? null,
    });

    return toEventResponse(created);
  }

  async listEvents(organizationId: string, query: ListEventsQuery): Promise<EventResponseDto[]> {
    const events = await this.eventRepo.findAllByOrganization(organizationId, {
      status: query.status,
      search: query.search,
    });
    return events.map(toEventResponse);
  }

  async getEventById(eventId: string, organizationId: string): Promise<EventResponseDto> {
    const event = await this.eventRepo.findByIdForOrganization(eventId, organizationId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }
    return toEventResponse(event);
  }

  async updateEvent(
    eventId: string,
    organizationId: string,
    existingEvent: EventDocument,
    input: UpdateEventInput
  ): Promise<EventResponseDto> {
    const nextStartTime = input.startTime ?? existingEvent.startTime;
    const nextEndTime = input.endTime ?? existingEvent.endTime;

    if (nextEndTime <= nextStartTime) {
      throw new AppError('End time must be after start time', 400, [
        { field: 'endTime', message: 'End time must be after start time' },
      ]);
    }

    const updatePayload: UpdateEventData = {
      ...input,
    };

    if (input.slug) {
      updatePayload.slug = await generateUniqueSlug(input.slug, (candidate) =>
        this.eventRepo.slugExists(candidate, eventId)
      );
    }

    const updated = await this.eventRepo.updateByIdForOrganization(
      eventId,
      organizationId,
      updatePayload
    );

    if (!updated) {
      throw new AppError('Event not found', 404);
    }

    return toEventResponse(updated);
  }

  async deleteEvent(eventId: string, organizationId: string): Promise<void> {
    const deleted = await this.eventRepo.deleteByIdForOrganization(eventId, organizationId);
    if (!deleted) {
      throw new AppError('Event not found', 404);
    }
  }
}
