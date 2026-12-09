import bcrypt from 'bcrypt';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { createRateLimiter, resetRateLimitStore } from '../src/middleware/rateLimit.middleware';
import { OrganizationModel } from '../src/models/Organization.model';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './helpers/testDb';

jest.setTimeout(40000);

const app = createApp();

describe('Security Controls & Hardening Tests', () => {
  beforeAll(async () => {
    await connectTestDatabase();
  });

  afterEach(async () => {
    resetRateLimitStore();
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  it('sets Helmet security headers and omits X-Powered-By', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('allows configured CLIENT_URL CORS origin and rejects untrusted origins', async () => {
    const allowedOrigin = env.clientOrigins[0];

    const allowedRes = await request(app).get('/api/health').set('Origin', allowedOrigin);
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers['access-control-allow-origin']).toBe(allowedOrigin);
    expect(allowedRes.headers['access-control-allow-credentials']).toBe('true');

    const blockedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://malicious-site.example');
    expect(blockedRes.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('never leaks secrets or DB credentials in /api/health', async () => {
    const res = await request(app).get('/api/health');
    const serialized = JSON.stringify(res.body);

    expect(serialized).not.toContain('JWT_SECRET');
    expect(serialized).not.toContain('MONGO_PRODUCTION_URL');
    expect(serialized).not.toContain('mongodb+srv://');
    expect(serialized).not.toContain(env.jwtSecret);
  });

  it('enforces rate limiting with HTTP 429 and Retry-After headers', async () => {
    const miniApp = express();
    const strictLimiter = createRateLimiter({
      keyPrefix: 'security_test_bucket',
      windowMs: 60_000,
      maxRequests: 2,
      message: 'Rate limit exceeded for test endpoint',
      skipInTest: false,
    });

    miniApp.post('/limited', strictLimiter, (_req, res) => {
      res.status(200).json({ ok: true });
    });

    const first = await request(miniApp).post('/limited');
    expect(first.status).toBe(200);
    expect(first.headers['x-ratelimit-remaining']).toBe('1');

    const second = await request(miniApp).post('/limited');
    expect(second.status).toBe(200);
    expect(second.headers['x-ratelimit-remaining']).toBe('0');

    const blocked = await request(miniApp).post('/limited');
    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBeDefined();
    expect(blocked.body.success).toBe(false);
  });

  it('hashes organization passwords with bcrypt and rejects tampered JWTs', async () => {
    const agent = request.agent(app);
    const registerRes = await agent.post('/api/auth/register').send({
      name: 'Security Org',
      email: 'sec-org@example.com',
      phone: '+91 9876501234',
      password: 'VeryStrongPassword99',
    });

    expect(registerRes.status).toBe(201);
    expect(registerRes.body.data.organization.password).toBeUndefined();

    const stored = await OrganizationModel.findOne({ email: 'sec-org@example.com' })
      .select('+password')
      .exec();
    expect(stored).not.toBeNull();
    const matches = await bcrypt.compare('VeryStrongPassword99', stored?.password ?? '');
    expect(matches).toBe(true);

    const forgedToken = jwt.sign(
      { organizationId: registerRes.body.data.organization.id, email: 'sec-org@example.com' },
      'wrong-signing-secret'
    );
    const tamperedRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${forgedToken}`);
    expect(tamperedRes.status).toBe(401);
  });

  it('rejects prototype-pollution / NoSQL operator keys in registration details', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Safe Org',
      email: 'safe-org@example.com',
      phone: '+91 9876500001',
      password: 'Password123',
    });

    const eventRes = await agent.post('/api/events').send({
      name: 'Security Summit',
      description: 'Testing strict payload sanitization.',
      category: 'Security',
      eventDate: '2027-10-01T09:00:00.000Z',
      startTime: '09:00',
      endTime: '17:00',
      locationType: 'online',
      venue: { meetingLink: 'https://meet.example.com/sec' },
      organizerDetails: { name: 'Safe Org' },
      contactInformation: { email: 'sec@example.com' },
      status: 'published',
    });

    const eventId = eventRes.body.data.event.id as string;
    const slug = eventRes.body.data.event.slug as string;

    const ticketRes = await agent.post(`/api/events/${eventId}/tickets`).send({
      name: 'Free Pass',
      quantity: 20,
      registrationStart: new Date(Date.now() - 60_000).toISOString(),
      registrationEnd: new Date(Date.now() + 86_400_000).toISOString(),
    });

    const maliciousPayload = JSON.parse(
      `{"ticketCategoryId":"${ticketRes.body.data.ticket.id as string}","participantDetails":{"fullName":"Tester","email":"tester@example.com","phone":"+91 9876543210","$ne":"admin"}}`
    );

    const regRes = await request(app)
      .post(`/api/public/events/${slug}/register`)
      .send(maliciousPayload);

    expect(regRes.status).toBe(400);
    expect(regRes.body.success).toBe(false);
  });
});
