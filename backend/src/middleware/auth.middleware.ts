import type { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';
import { OrganizationRepository } from '../repositories/organization.repository';
import { toPublicOrganization } from '../services/auth.service';
import { AppError } from '../utils/AppError';
import { AUTH_COOKIE_NAME, extractCookieValue } from '../utils/cookies';
import { verifyAuthToken } from '../utils/jwt';

const organizationRepo = new OrganizationRepository();

function extractTokenFromRequest(req: Request): string | undefined {
  const cookieToken = extractCookieValue(req, AUTH_COOKIE_NAME);
  if (cookieToken) {
    return cookieToken;
  }

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const bearerToken = authHeader.slice('Bearer '.length).trim();
    return bearerToken.length > 0 ? bearerToken : undefined;
  }

  return undefined;
}

export async function authenticate(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractTokenFromRequest(req);
    if (!token) {
      throw new AppError('Authentication required. Please log in.', 401);
    }

    const payload = verifyAuthToken(token);
    if (!Types.ObjectId.isValid(payload.organizationId)) {
      throw new AppError('Invalid authentication token', 401);
    }

    const organization = await organizationRepo.findById(payload.organizationId);
    if (!organization) {
      throw new AppError('Organization account no longer exists', 401);
    }

    req.organizationId = organization._id.toString();
    req.organization = toPublicOrganization(organization);
    next();
  } catch (error: unknown) {
    next(error);
  }
}

export function requireActiveOrganization(req: Request, _res: Response, next: NextFunction): void {
  if (!req.organization || !req.organizationId) {
    next(new AppError('Authentication required', 401));
    return;
  }

  if (!req.organization.isActive) {
    next(new AppError('Organization account is deactivated', 403));
    return;
  }

  next();
}
