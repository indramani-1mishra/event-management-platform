import type { NextFunction, Request, Response } from 'express';
import { LandingPageRepository } from '../repositories/landingPage.repository';
import { LandingPageService } from '../services/landingPage.service';
import { sendSuccess } from '../utils/apiResponse';
import { AppError } from '../utils/AppError';
import type { UpsertLandingPageInput } from '../validators/landingPage.validator';

const landingPageService = new LandingPageService(new LandingPageRepository());

export async function getLandingPage(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.ownedEvent) {
      throw new AppError('Event not found', 404);
    }

    const landingPage = await landingPageService.getLandingPage(req.ownedEvent);
    sendSuccess(res, 200, 'Landing page fetched successfully', { landingPage });
  } catch (error: unknown) {
    next(error);
  }
}

export async function saveLandingPage(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.ownedEvent) {
      throw new AppError('Event not found', 404);
    }

    const input = req.body as UpsertLandingPageInput;
    const landingPage = await landingPageService.saveLandingPage(
      req.ownedEvent._id.toString(),
      input
    );

    sendSuccess(res, 200, 'Landing page saved successfully', { landingPage });
  } catch (error: unknown) {
    next(error);
  }
}
