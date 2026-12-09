import type { NextFunction, Request, Response } from 'express';
import { RegistrationRepository } from '../repositories/registration.repository';
import { RegistrationFormRepository } from '../repositories/registrationForm.repository';
import { TicketCategoryRepository } from '../repositories/ticketCategory.repository';
import { ParticipantService } from '../services/participant.service';
import { sendSuccess } from '../utils/apiResponse';
import { AppError } from '../utils/AppError';
import { getAuthenticatedOrganizationId } from '../utils/tenantScope';
import type { ListParticipantsQuery } from '../validators/participant.validator';

const participantService = new ParticipantService(
  new RegistrationRepository(),
  new TicketCategoryRepository(),
  new RegistrationFormRepository()
);

export async function listEventParticipants(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const organizationId = getAuthenticatedOrganizationId(req);
    if (!req.ownedEvent) {
      throw new AppError('Event not found', 404);
    }

    const query = req.query as ListParticipantsQuery;
    const result = await participantService.listParticipants(req.ownedEvent, organizationId, query);

    sendSuccess(res, 200, 'Participants fetched successfully', result);
  } catch (error: unknown) {
    next(error);
  }
}

export async function getEventParticipantDetails(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const organizationId = getAuthenticatedOrganizationId(req);
    if (!req.ownedEvent) {
      throw new AppError('Event not found', 404);
    }

    const participant = await participantService.getParticipantById(
      req.params.registrationId,
      req.ownedEvent._id.toString(),
      organizationId
    );

    sendSuccess(res, 200, 'Participant details fetched successfully', { participant });
  } catch (error: unknown) {
    next(error);
  }
}

export async function exportEventParticipantsCsv(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const organizationId = getAuthenticatedOrganizationId(req);
    if (!req.ownedEvent) {
      throw new AppError('Event not found', 404);
    }

    const query = req.query as ListParticipantsQuery;
    const { filename, csv } = await participantService.exportParticipantsCsv(
      req.ownedEvent,
      organizationId,
      query
    );

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.status(200).send(csv);
  } catch (error: unknown) {
    next(error);
  }
}
