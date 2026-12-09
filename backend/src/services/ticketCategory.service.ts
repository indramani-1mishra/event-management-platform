import type { TicketCategoryDocument } from '../models/TicketCategory.model';
import { EventRepository } from '../repositories/event.repository';
import { TicketCategoryRepository } from '../repositories/ticketCategory.repository';
import { AppError } from '../utils/AppError';
import type {
  CreateTicketCategoryInput,
  UpdateTicketCategoryInput,
} from '../validators/ticket.validator';

export interface TicketCategoryDto {
  id: string;
  eventId: string;
  name: string;
  description: string;
  quantity: number;
  registeredCount: number;
  remainingSeats: number;
  isSoldOut: boolean;
  isWindowOpen: boolean;
  isAvailable: boolean;
  registrationStart: Date;
  registrationEnd: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export function toTicketCategoryDto(
  ticket: TicketCategoryDocument,
  now: Date = new Date()
): TicketCategoryDto {
  const remainingSeats = Math.max(0, ticket.quantity - ticket.registeredCount);
  const isSoldOut = remainingSeats === 0;
  const nowMs = now.getTime();
  const isWindowOpen =
    nowMs >= ticket.registrationStart.getTime() && nowMs < ticket.registrationEnd.getTime();

  return {
    id: ticket._id.toString(),
    eventId: ticket.eventId.toString(),
    name: ticket.name,
    description: ticket.description ?? '',
    quantity: ticket.quantity,
    registeredCount: ticket.registeredCount,
    remainingSeats,
    isSoldOut,
    isWindowOpen,
    isAvailable: ticket.isActive && !isSoldOut && isWindowOpen,
    registrationStart: ticket.registrationStart,
    registrationEnd: ticket.registrationEnd,
    isActive: ticket.isActive,
    createdAt: ticket.createdAt,
    updatedAt: ticket.updatedAt,
  };
}

function isMongoDuplicateError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === 11000
  );
}

export class TicketCategoryService {
  constructor(
    private readonly ticketRepo: TicketCategoryRepository,
    private readonly eventRepo: EventRepository
  ) {}

  async listByEvent(eventId: string): Promise<TicketCategoryDto[]> {
    const categories = await this.ticketRepo.findAllByEventId(eventId);
    const now = new Date();
    return categories.map((cat) => toTicketCategoryDto(cat, now));
  }

  async createForEvent(
    eventId: string,
    input: CreateTicketCategoryInput
  ): Promise<TicketCategoryDto> {
    const event = await this.eventRepo.findByIdUnsafe(eventId);
    if (!event) {
      throw new AppError('Event not found', 404);
    }

    try {
      const created = await this.ticketRepo.create({
        eventId: event._id,
        name: input.name,
        description: input.description ?? '',
        quantity: input.quantity,
        registrationStart: input.registrationStart,
        registrationEnd: input.registrationEnd,
        isActive: input.isActive ?? true,
      });

      return toTicketCategoryDto(created);
    } catch (error: unknown) {
      if (isMongoDuplicateError(error)) {
        throw new AppError('A ticket category with this name already exists for this event', 409);
      }
      throw error;
    }
  }

  async updateForEvent(
    eventId: string,
    ticketId: string,
    input: UpdateTicketCategoryInput
  ): Promise<TicketCategoryDto> {
    const existing = await this.ticketRepo.findByIdAndEventId(ticketId, eventId);
    if (!existing) {
      throw new AppError('Ticket category not found for this event', 404);
    }

    if (input.quantity !== undefined && input.quantity < existing.registeredCount) {
      throw new AppError(
        `Ticket quantity cannot be less than already registered count (${existing.registeredCount})`,
        400
      );
    }

    const nextStart = input.registrationStart ?? existing.registrationStart;
    const nextEnd = input.registrationEnd ?? existing.registrationEnd;

    if (nextEnd.getTime() <= nextStart.getTime()) {
      throw new AppError('Registration end date must be after registration start date', 400);
    }

    try {
      const updated = await this.ticketRepo.updateByIdAndEventId(ticketId, eventId, input);
      if (!updated) {
        throw new AppError('Ticket category not found', 404);
      }
      return toTicketCategoryDto(updated);
    } catch (error: unknown) {
      if (isMongoDuplicateError(error)) {
        throw new AppError('A ticket category with this name already exists for this event', 409);
      }
      throw error;
    }
  }

  async deleteForEvent(eventId: string, ticketId: string): Promise<void> {
    const existing = await this.ticketRepo.findByIdAndEventId(ticketId, eventId);
    if (!existing) {
      throw new AppError('Ticket category not found for this event', 404);
    }

    if (existing.registeredCount > 0) {
      throw new AppError(
        'Cannot delete a ticket category that already has registrations. Deactivate it instead.',
        400
      );
    }

    await this.ticketRepo.deleteByIdAndEventId(ticketId, eventId);
  }

  /**
   * Concurrency-safe seat reservation across both TicketCategory.quantity
   * and Event.maxRegistrations using atomic MongoDB $inc + $expr guards.
   */
  async allocateSeatAtomically(
    eventId: string,
    ticketId: string,
    now: Date = new Date()
  ): Promise<TicketCategoryDto> {
    const reservedTicket = await this.ticketRepo.reserveSeatAtomically(ticketId, eventId, now);

    if (!reservedTicket) {
      const existing = await this.ticketRepo.findByIdAndEventId(ticketId, eventId);
      if (!existing) {
        throw new AppError('Selected ticket category does not belong to this event', 404);
      }
      if (!existing.isActive) {
        throw new AppError('This ticket category is currently inactive', 400);
      }
      const nowMs = now.getTime();
      if (nowMs < existing.registrationStart.getTime()) {
        throw new AppError('Registration for this ticket category has not started yet', 400);
      }
      if (nowMs >= existing.registrationEnd.getTime()) {
        throw new AppError('Registration for this ticket category has ended', 400);
      }
      throw new AppError('This ticket category is sold out', 409);
    }

    const reservedEvent = await this.eventRepo.reserveCapacityAtomically(eventId);
    if (!reservedEvent) {
      await this.ticketRepo.releaseSeatAtomically(ticketId, eventId);

      const event = await this.eventRepo.findByIdUnsafe(eventId);
      if (!event || event.status !== 'published') {
        throw new AppError('Event is not open for registration', 400);
      }
      if (event.isRegistrationClosed) {
        throw new AppError('Registrations for this event have been closed', 400);
      }
      throw new AppError('Maximum registration limit reached for this event', 409);
    }

    return toTicketCategoryDto(reservedTicket, now);
  }

  async releaseAllocatedSeat(eventId: string, ticketId: string): Promise<void> {
    await Promise.all([
      this.ticketRepo.releaseSeatAtomically(ticketId, eventId),
      this.eventRepo.releaseCapacityAtomically(eventId),
    ]);
  }
}
