import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { env } from '../config/env';
import { sendError } from '../utils/apiResponse';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface RateLimiterOptions {
  keyPrefix: string;
  windowMs: number;
  maxRequests: number;
  message: string;
  skipInTest?: boolean;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

function pruneExpiredEntries(now: number): void {
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetAt <= now) {
      rateLimitStore.delete(key);
    }
  }
}

export function resetRateLimitStore(): void {
  rateLimitStore.clear();
}

export function createRateLimiter(options: RateLimiterOptions): RequestHandler {
  const { keyPrefix, windowMs, maxRequests, message, skipInTest = true } = options;

  return (req: Request, res: Response, next: NextFunction): void => {
    if (skipInTest && env.NODE_ENV === 'test') {
      next();
      return;
    }

    const now = Date.now();
    if (rateLimitStore.size > 5000) {
      pruneExpiredEntries(now);
    }

    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const key = `${keyPrefix}:${clientIp}`;

    const existing = rateLimitStore.get(key);
    if (!existing || existing.resetAt <= now) {
      rateLimitStore.set(key, {
        count: 1,
        resetAt: now + windowMs,
      });

      res.setHeader('X-RateLimit-Limit', String(maxRequests));
      res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - 1)));
      next();
      return;
    }

    existing.count += 1;
    const remaining = Math.max(0, maxRequests - existing.count);

    res.setHeader('X-RateLimit-Limit', String(maxRequests));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (existing.count > maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      sendError(res, 429, message);
      return;
    }

    next();
  };
}

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

export const authRateLimiter = createRateLimiter({
  keyPrefix: 'auth',
  windowMs: FIFTEEN_MINUTES_MS,
  maxRequests: 25,
  message: 'Too many authentication attempts. Please try again in a few minutes.',
});

export const publicRegistrationRateLimiter = createRateLimiter({
  keyPrefix: 'public_register',
  windowMs: FIFTEEN_MINUTES_MS,
  maxRequests: 40,
  message: 'Too many registration requests from this IP. Please try again shortly.',
});
