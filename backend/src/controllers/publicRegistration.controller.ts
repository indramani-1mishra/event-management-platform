import type { NextFunction, Request, Response } from 'express';
import { EventRepository } from '../repositories/event.repository';
import { OrganizationRepository } from '../repositories/organization.repository';
import { RegistrationRepository } from '../repositories/registration.repository';
import { RegistrationFormRepository } from '../repositories/registrationForm.repository';
import { TicketCategoryRepository } from '../repositories/ticketCategory.repository';
import { RegistrationService } from '../services/registration.service';
import { sendSuccess } from '../utils/apiResponse';
import type { RegisterParticipantInput } from '../validators/registration.validator';

const registrationService = new RegistrationService(
  new EventRepository(),
  new OrganizationRepository(),
  new RegistrationFormRepository(),
  new TicketCategoryRepository(),
  new RegistrationRepository()
);

export async function registerForPublicEvent(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const input = req.body as RegisterParticipantInput;
    const confirmation = await registrationService.registerParticipant(req.params.slug, input);

    sendSuccess(res, 201, 'Registration confirmed successfully', { confirmation });
  } catch (error: unknown) {
    next(error);
  }
}
