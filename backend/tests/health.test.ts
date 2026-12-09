import request from 'supertest';
import { createApp } from '../src/app';

const app = createApp();

describe('Health API', () => {
  it('GET /api/health returns 200 with server status and environment info', async () => {
    const response = await request(app).get('/api/health');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Server is healthy');
    expect(response.body.data).toMatchObject({
      status: 'ok',
      environment: expect.stringMatching(/^(development|test|production)$/),
    });
    expect(typeof response.body.data.uptimeSeconds).toBe('number');
    expect(typeof response.body.data.timestamp).toBe('string');
  });

  it('returns 404 JSON error for unknown routes', async () => {
    const response = await request(app).get('/api/unknown-route');

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toContain('Route not found');
  });
});
