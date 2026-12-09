export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
}

export interface HealthStatusData {
  status: 'ok';
  environment: 'development' | 'test' | 'production';
  database: 'disconnected' | 'connected' | 'connecting' | 'disconnecting';
  uptimeSeconds: number;
  timestamp: string;
}
