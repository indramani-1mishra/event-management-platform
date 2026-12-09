import type { NextFunction, Request, Response } from 'express';
import { EventRepository } from '../repositories/event.repository';
import { AppError } from '../utils/AppError';
import {
  assertResourceOwnership,
  getAuthenticatedOrganizationId,
  toObjectId,
} from '../utils/tenantScope';

const eventRepository = new EventRepository();

export function authorizeEventOwnership(paramName = 'id') {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const authenticatedOrgId = getAuthenticatedOrganizationId(req);
      const rawEventId = req.params[paramName];

      if (!rawEventId) {
        throw new AppError('Event ID parameter is required', 400);
      }

      toObjectId(rawEventId, 'event ID');

      const event = await eventRepository.findByIdUnsafe(rawEventId);
      if (!event) {
        throw new AppError('Event not found', 404);
      }

      assertResourceOwnership(event.organizationId, authenticatedOrgId, 'event');

      req.ownedEvent = event;
      next();
    } catch (error: unknown) {
      next(error);
    }
  };
}
