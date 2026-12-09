import type { NextFunction, Request, Response } from 'express';
import { EventRepository } from '../repositories/event.repository';
import { EventService, toEventResponse } from '../services/event.service';
import { sendSuccess } from '../utils/apiResponse';
import { AppError } from '../utils/AppError';
import { getAuthenticatedOrganizationId } from '../utils/tenantScope';
import type {
  CreateEventInput,
  ListEventsQuery,
  UpdateEventInput,
} from '../validators/event.validator';

const eventService = new EventService(new EventRepository());

export async function createEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const organizationId = getAuthenticatedOrganizationId(req);
    const input = req.body as CreateEventInput;
    const event = await eventService.createEvent(organizationId, input);

    sendSuccess(res, 201, 'Event created successfully', { event });
  } catch (error: unknown) {
    next(error);
  }
}

export async function listEvents(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const organizationId = getAuthenticatedOrganizationId(req);
    const query = req.query as ListEventsQuery;
    const events = await eventService.listEvents(organizationId, query);

    sendSuccess(res, 200, 'Events fetched successfully', { events });
  } catch (error: unknown) {
    next(error);
  }
}

export function getEventById(req: Request, res: Response, next: NextFunction): void {
  try {
    if (!req.ownedEvent) {
      throw new AppError('Event not found', 404);
    }

    sendSuccess(res, 200, 'Event fetched successfully', {
      event: toEventResponse(req.ownedEvent),
    });
  } catch (error: unknown) {
    next(error);
  }
}

export async function updateEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const organizationId = getAuthenticatedOrganizationId(req);
    if (!req.ownedEvent) {
      throw new AppError('Event not found', 404);
    }

    const input = req.body as UpdateEventInput;
    const event = await eventService.updateEvent(
      req.params.id,
      organizationId,
      req.ownedEvent,
      input
    );

    sendSuccess(res, 200, 'Event updated successfully', { event });
  } catch (error: unknown) {
    next(error);
  }
}

export async function deleteEvent(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const organizationId = getAuthenticatedOrganizationId(req);
    await eventService.deleteEvent(req.params.id, organizationId);

    sendSuccess(res, 200, 'Event deleted successfully', null);
  } catch (error: unknown) {
    next(error);
  }
}
