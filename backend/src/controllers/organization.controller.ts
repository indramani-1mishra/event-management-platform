import type { NextFunction, Request, Response } from 'express';
import { OrganizationRepository } from '../repositories/organization.repository';
import { AuthService } from '../services/auth.service';
import { sendSuccess } from '../utils/apiResponse';
import { AppError } from '../utils/AppError';
import type { UpdateProfileInput } from '../validators/auth.validator';

const authService = new AuthService(new OrganizationRepository());

export async function updateProfile(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    if (!req.organizationId) {
      throw new AppError('Authentication required', 401);
    }

    const input = req.body as UpdateProfileInput;
    const organization = await authService.updateProfile(req.organizationId, input);

    sendSuccess(res, 200, 'Organization profile updated successfully', { organization });
  } catch (error: unknown) {
    next(error);
  }
}
