import type { Response } from 'express';
import type { ValidationErrorDetail } from './AppError';

export interface ApiSuccessBody<T> {
  success: true;
  message: string;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorBody {
  success: false;
  message: string;
  errors?: ValidationErrorDetail[];
}

export function sendSuccess<T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T,
  meta?: Record<string, unknown>
): Response<ApiSuccessBody<T>> {
  const payload: ApiSuccessBody<T> = meta
    ? { success: true, message, data, meta }
    : { success: true, message, data };

  return res.status(statusCode).json(payload);
}

export function sendError(
  res: Response,
  statusCode: number,
  message: string,
  errors?: ValidationErrorDetail[]
): Response<ApiErrorBody> {
  const payload: ApiErrorBody = errors
    ? { success: false, message, errors }
    : { success: false, message };

  return res.status(statusCode).json(payload);
}
