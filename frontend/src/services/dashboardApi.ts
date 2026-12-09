import { apiClient } from '../lib/apiClient';
import type { ApiSuccessResponse } from '../types/api';
import type { OrganizationDashboardData } from '../types/dashboard';

interface DashboardResponsePayload {
  dashboard: OrganizationDashboardData;
}

export async function getOrganizationDashboard(): Promise<OrganizationDashboardData> {
  const response = await apiClient.get<ApiSuccessResponse<DashboardResponsePayload>>('/dashboard');
  return response.data.data.dashboard;
}
