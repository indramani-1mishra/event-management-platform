import type { Request } from 'express';
import { Types } from 'mongoose';
import { AppError } from './AppError';

export function toObjectId(id: string, label = 'Resource ID'): Types.ObjectId {
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(`Invalid ${label}`, 400);
  }
  return new Types.ObjectId(id);
}

export function getAuthenticatedOrganizationId(req: Request): string {
  if (!req.organizationId || !Types.ObjectId.isValid(req.organizationId)) {
    throw new AppError('Authentication required', 401);
  }
  return req.organizationId;
}

export function scopeByOrganization<TFilter extends Record<string, unknown>>(
  organizationId: string,
  filter?: TFilter
): TFilter & { organizationId: Types.ObjectId } {
  const safeFilter = (filter ?? {}) as TFilter;
  return {
    ...safeFilter,
    organizationId: toObjectId(organizationId, 'organization ID'),
  };
}

export function assertResourceOwnership(
  resourceOrganizationId: Types.ObjectId | string,
  authenticatedOrganizationId: string,
  resourceName = 'resource'
): void {
  const ownerId =
    typeof resourceOrganizationId === 'string'
      ? resourceOrganizationId
      : resourceOrganizationId.toString();

  if (ownerId !== authenticatedOrganizationId) {
    throw new AppError(`Forbidden: you do not have access to this ${resourceName}`, 403);
  }
}
