import type { NextFunction, Request, Response } from 'express';
import { EventRepository } from '../repositories/event.repository';
import { RegistrationRepository } from '../repositories/registration.repository';
import { DashboardService } from '../services/dashboard.service';
import { sendSuccess } from '../utils/apiResponse';
import { getAuthenticatedOrganizationId } from '../utils/tenantScope';

const dashboardService = new DashboardService(new EventRepository(), new RegistrationRepository());

export async function getDashboard(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const organizationId = getAuthenticatedOrganizationId(req);
    const dashboard = await dashboardService.getOrganizationDashboard(organizationId);
    sendSuccess(res, 200, 'Dashboard fetched successfully', { dashboard });
  } catch (error: unknown) {
    next(error);
  }
}
