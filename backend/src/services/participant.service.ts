import type { EventDocument } from '../models/Event.model';
import type { ParticipantFieldValue, RegistrationDocument } from '../models/Registration.model';
import {
  RegistrationRepository,
  type ParticipantFilterOptions,
} from '../repositories/registration.repository';
import { RegistrationFormRepository } from '../repositories/registrationForm.repository';
import { TicketCategoryRepository } from '../repositories/ticketCategory.repository';
import { AppError } from '../utils/AppError';
import { buildCsvContent } from '../utils/csvExport';
import type { ListParticipantsQuery } from '../validators/participant.validator';
import { RegistrationFormService } from './registrationForm.service';
import { toTicketCategoryDto, type TicketCategoryDto } from './ticketCategory.service';

export interface ParticipantItemDto {
  id: string;
  registrationId: string;
  eventId: string;
  ticketCategoryId: string;
  ticketCategoryName: string;
  participantName: string;
  participantEmail: string;
  participantPhone: string;
  participantDetails: Record<string, ParticipantFieldValue>;
  status: 'confirmed' | 'cancelled';
  createdAt: Date;
}

export interface EventParticipantsSummaryDto {
  totalRegistrations: number;
  maxRegistrations: number | null;
  ticketCategories: TicketCategoryDto[];
}

export interface EventParticipantsListResult {
  summary: EventParticipantsSummaryDto;
  participants: ParticipantItemDto[];
}

interface PopulatedTicketCategoryRef {
  _id?: { toString(): string };
  name?: string;
}

function mapParticipantDto(doc: RegistrationDocument): ParticipantItemDto {
  const populatedTicket = doc.ticketCategoryId as unknown as PopulatedTicketCategoryRef;
  const ticketCategoryId =
    populatedTicket && populatedTicket._id
      ? populatedTicket._id.toString()
      : doc.ticketCategoryId.toString();

  return {
    id: doc._id.toString(),
    registrationId: doc.registrationId,
    eventId: doc.eventId.toString(),
    ticketCategoryId,
    ticketCategoryName: populatedTicket?.name ?? 'Ticket',
    participantName: doc.participantName || 'Attendee',
    participantEmail: doc.participantEmail ?? '',
    participantPhone: doc.participantPhone ?? '',
    participantDetails: doc.participantDetails ?? {},
    status: doc.status,
    createdAt: doc.createdAt,
  };
}

function buildFilterOptions(query: ListParticipantsQuery): ParticipantFilterOptions {
  const filters: ParticipantFilterOptions = {};

  if (query.search) {
    filters.search = query.search;
  }

  if (query.ticketCategoryId) {
    filters.ticketCategoryId = query.ticketCategoryId;
  }

  if (query.startDate) {
    const start = new Date(query.startDate);
    if (!query.startDate.includes('T')) {
      start.setUTCHours(0, 0, 0, 0);
    }
    filters.startDate = start;
  }

  if (query.endDate) {
    const end = new Date(query.endDate);
    if (!query.endDate.includes('T')) {
      end.setUTCHours(23, 59, 59, 999);
    }
    filters.endDate = end;
  }

  return filters;
}

export class ParticipantService {
  private readonly formService: RegistrationFormService;

  constructor(
    private readonly registrationRepo: RegistrationRepository,
    private readonly ticketRepo: TicketCategoryRepository,
    formRepo: RegistrationFormRepository
  ) {
    this.formService = new RegistrationFormService(formRepo);
  }

  async listParticipants(
    event: EventDocument,
    organizationId: string,
    query: ListParticipantsQuery
  ): Promise<EventParticipantsListResult> {
    const eventId = event._id.toString();
    const filters = buildFilterOptions(query);

    const [participantDocs, ticketDocs] = await Promise.all([
      this.registrationRepo.findByEventFilteredForOrganization(eventId, organizationId, filters),
      this.ticketRepo.findAllByEventId(eventId),
    ]);

    const now = new Date();
    const ticketCategories = ticketDocs.map((t) => toTicketCategoryDto(t, now));

    return {
      summary: {
        totalRegistrations: event.registeredCount ?? 0,
        maxRegistrations: event.maxRegistrations ?? null,
        ticketCategories,
      },
      participants: participantDocs.map(mapParticipantDto),
    };
  }

  async getParticipantById(
    registrationDocId: string,
    eventId: string,
    organizationId: string
  ): Promise<ParticipantItemDto> {
    const doc = await this.registrationRepo.findSingleByEventForOrganization(
      registrationDocId,
      eventId,
      organizationId
    );
    if (!doc) {
      throw new AppError('Participant registration not found', 404);
    }

    return mapParticipantDto(doc);
  }

  async exportParticipantsCsv(
    event: EventDocument,
    organizationId: string,
    query: ListParticipantsQuery
  ): Promise<{ filename: string; csv: string }> {
    const eventId = event._id.toString();
    const filters = buildFilterOptions(query);

    const [participantDocs, formDto] = await Promise.all([
      this.registrationRepo.findByEventFilteredForOrganization(eventId, organizationId, filters),
      this.formService.getFormForEvent(eventId),
    ]);

    const participants = participantDocs.map(mapParticipantDto);

    const dynamicFieldMap = new Map<string, string>();
    for (const field of formDto.fields) {
      dynamicFieldMap.set(field.name, field.label);
    }
    for (const p of participants) {
      for (const key of Object.keys(p.participantDetails)) {
        if (!dynamicFieldMap.has(key)) {
          dynamicFieldMap.set(key, key);
        }
      }
    }

    const dynamicKeys = Array.from(dynamicFieldMap.keys());
    const headers = [
      'Registration ID',
      'Participant Name',
      'Email',
      'Phone',
      'Ticket Category',
      'Status',
      'Registered At',
      ...dynamicKeys.map((key) => dynamicFieldMap.get(key) ?? key),
    ];

    const rows = participants.map((p) => [
      p.registrationId,
      p.participantName,
      p.participantEmail,
      p.participantPhone,
      p.ticketCategoryName,
      p.status,
      p.createdAt.toISOString(),
      ...dynamicKeys.map((key) => p.participantDetails[key] ?? ''),
    ]);

    return {
      filename: `${event.slug}-participants.csv`,
      csv: buildCsvContent(headers, rows),
    };
  }
}
