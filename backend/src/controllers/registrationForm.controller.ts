import type { NextFunction, Request, Response } from 'express';
import { RegistrationFormRepository } from '../repositories/registrationForm.repository';
import { RegistrationFormService } from '../services/registrationForm.service';
import { sendSuccess } from '../utils/apiResponse';
import { AppError } from '../utils/AppError';
import type { UpsertRegistrationFormInput } from '../validators/registrationForm.validator';

const registrationFormService = new RegistrationFormService(new RegistrationFormRepository());

export async function getRegistrationForm(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.ownedEvent) {
      throw new AppError('Event not found', 404);
    }

    const form = await registrationFormService.getFormForEvent(req.ownedEvent._id.toString());
    sendSuccess(res, 200, 'Registration form fetched successfully', { form });
  } catch (error: unknown) {
    next(error);
  }
}

export async function saveRegistrationForm(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.ownedEvent) {
      throw new AppError('Event not found', 404);
    }

    const input = req.body as UpsertRegistrationFormInput;
    const form = await registrationFormService.saveFormForEvent(
      req.ownedEvent._id.toString(),
      input
    );

    sendSuccess(res, 200, 'Registration form saved successfully', { form });
  } catch (error: unknown) {
    next(error);
  }
}
