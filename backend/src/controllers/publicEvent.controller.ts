import type { NextFunction, Request, Response } from 'express';
import { EventRepository } from '../repositories/event.repository';
import { LandingPageRepository } from '../repositories/landingPage.repository';
import { OrganizationRepository } from '../repositories/organization.repository';
import { RegistrationFormRepository } from '../repositories/registrationForm.repository';
import { TicketCategoryRepository } from '../repositories/ticketCategory.repository';
import { PublicEventService } from '../services/publicEvent.service';
import { sendSuccess } from '../utils/apiResponse';

const publicEventService = new PublicEventService(
  new EventRepository(),
  new OrganizationRepository(),
  new LandingPageRepository(),
  new RegistrationFormRepository(),
  new TicketCategoryRepository()
);

export async function getPublicEventBySlug(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const details = await publicEventService.getPublishedEventBySlug(req.params.slug);
    sendSuccess(res, 200, 'Public event fetched successfully', details);
  } catch (error: unknown) {
    next(error);
  }
}
