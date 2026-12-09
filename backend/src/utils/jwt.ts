import jwt, { type SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from './AppError';

export interface AuthTokenPayload {
  organizationId: string;
  email: string;
}

export function signAuthToken(payload: AuthTokenPayload): string {
  const options: SignOptions = {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'],
  };

  return jwt.sign(payload, env.jwtSecret, options);
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  try {
    const decoded = jwt.verify(token, env.jwtSecret);

    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      typeof decoded.organizationId !== 'string' ||
      typeof decoded.email !== 'string'
    ) {
      throw new AppError('Invalid authentication token payload', 401);
    }

    return {
      organizationId: decoded.organizationId,
      email: decoded.email,
    };
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }

    if (error instanceof jwt.TokenExpiredError) {
      throw new AppError('Authentication token has expired', 401);
    }

    throw new AppError('Invalid or malformed authentication token', 401);
  }
}
