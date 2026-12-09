import type { Request, Response } from 'express';
import { env } from '../config/env';
import { sendSuccess } from '../utils/apiResponse';

export interface HealthData {
  status: 'ok';
  environment: 'development' | 'test' | 'production';
  uptimeSeconds: number;
  timestamp: string;
}

export function getHealth(_req: Request, res: Response): Response {
  const healthData: HealthData = {
    status: 'ok',
    environment: env.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  };

  return sendSuccess(res, 200, 'Server is healthy', healthData);
}
