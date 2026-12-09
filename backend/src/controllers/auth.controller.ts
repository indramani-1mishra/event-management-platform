import type { NextFunction, Request, Response } from 'express';
import { OrganizationRepository } from '../repositories/organization.repository';
import { AuthService } from '../services/auth.service';
import { sendSuccess } from '../utils/apiResponse';
import { AppError } from '../utils/AppError';
import { clearAuthCookie, setAuthCookie } from '../utils/cookies';
import type { LoginInput, RegisterInput } from '../validators/auth.validator';

const authService = new AuthService(new OrganizationRepository());

export async function register(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = req.body as RegisterInput;
    const { organization, token } = await authService.register(input);

    setAuthCookie(res, token);
    sendSuccess(res, 201, 'Organization registered successfully', { organization });
  } catch (error: unknown) {
    next(error);
  }
}

export async function login(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const input = req.body as LoginInput;
    const { organization, token } = await authService.login(input);

    setAuthCookie(res, token);
    sendSuccess(res, 200, 'Login successful', { organization });
  } catch (error: unknown) {
    next(error);
  }
}

export function logout(_req: Request, res: Response): void {
  clearAuthCookie(res);
  sendSuccess(res, 200, 'Logged out successfully', null);
}

export async function getMe(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.organizationId) {
      throw new AppError('Authentication required', 401);
    }

    const organization = await authService.getProfile(req.organizationId);
    sendSuccess(res, 200, 'Organization profile fetched successfully', { organization });
  } catch (error: unknown) {
    next(error);
  }
}
