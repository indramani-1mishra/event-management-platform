export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface HealthStatusData {
  status: 'ok';
  environment: 'development' | 'test' | 'production';
  uptimeSeconds: number;
  timestamp: string;
}
