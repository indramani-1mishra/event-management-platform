import jwt from 'jsonwebtoken';
import request from 'supertest';
import { createApp } from '../src/app';
import { env } from '../src/config/env';
import { OrganizationModel } from '../src/models/Organization.model';
import { AUTH_COOKIE_NAME } from '../src/utils/cookies';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './helpers/testDb';

const app = createApp();

jest.setTimeout(40000);

describe('Organization Authentication & Profile APIs', () => {
  beforeAll(async () => {
    await connectTestDatabase();
  });

  afterEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  const validPayload = {
    name: 'Acme Tech Events',
    email: 'events@acmetech.com',
    phone: '+91 9876543210',
    password: 'SecurePassword123',
    logo: 'https://example.com/logo.png',
    description: 'We host developer conferences.',
  };

  it('POST /api/auth/register creates an organization, hashes password, and sets HTTP-only cookie', async () => {
    const response = await request(app).post('/api/auth/register').send(validPayload);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.organization).toMatchObject({
      name: validPayload.name,
      email: validPayload.email,
      phone: validPayload.phone,
      isActive: true,
    });
    expect(response.body.data.organization.password).toBeUndefined();

    const setCookieHeader = response.headers['set-cookie'];
    expect(Array.isArray(setCookieHeader)).toBe(true);
    const cookieString = Array.isArray(setCookieHeader) ? setCookieHeader.join(';') : '';
    expect(cookieString).toContain(`${AUTH_COOKIE_NAME}=`);
    expect(cookieString).toContain('HttpOnly');

    const storedOrg = await OrganizationModel.findOne({ email: validPayload.email })
      .select('+password')
      .exec();
    expect(storedOrg).not.toBeNull();
    expect(storedOrg?.password).not.toBe(validPayload.password);
  });

  it('POST /api/auth/register rejects duplicate email with 409 and invalid input with 400', async () => {
    await request(app).post('/api/auth/register').send(validPayload);

    const duplicateResponse = await request(app).post('/api/auth/register').send(validPayload);
    expect(duplicateResponse.status).toBe(409);
    expect(duplicateResponse.body.success).toBe(false);

    const invalidResponse = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'bad-email',
      phone: '12',
      password: '123',
    });
    expect(invalidResponse.status).toBe(400);
    expect(invalidResponse.body.success).toBe(false);
    expect(Array.isArray(invalidResponse.body.errors)).toBe(true);
  });

  it('POST /api/auth/login authenticates valid credentials and rejects wrong password', async () => {
    await request(app).post('/api/auth/register').send(validPayload);

    const badLogin = await request(app).post('/api/auth/login').send({
      email: validPayload.email,
      password: 'WrongPassword',
    });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.success).toBe(false);

    const goodLogin = await request(app).post('/api/auth/login').send({
      email: validPayload.email,
      password: validPayload.password,
    });
    expect(goodLogin.status).toBe(200);
    expect(goodLogin.body.success).toBe(true);
    expect(goodLogin.body.data.organization.email).toBe(validPayload.email);
    expect(goodLogin.body.data.organization.password).toBeUndefined();
    expect(goodLogin.headers['set-cookie']).toBeDefined();
  });

  it('GET /api/auth/me returns current organization when authenticated and rejects invalid/expired tokens', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(validPayload);

    const meResponse = await agent.get('/api/auth/me');
    expect(meResponse.status).toBe(200);
    expect(meResponse.body.data.organization.email).toBe(validPayload.email);
    expect(meResponse.body.data.organization.password).toBeUndefined();

    const unauthResponse = await request(app).get('/api/auth/me');
    expect(unauthResponse.status).toBe(401);

    const tamperedResponse = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${AUTH_COOKIE_NAME}=not.a.valid.jwt`);
    expect(tamperedResponse.status).toBe(401);

    const expiredToken = jwt.sign(
      { organizationId: meResponse.body.data.organization.id, email: validPayload.email },
      env.jwtSecret,
      { expiresIn: -10 }
    );
    const expiredResponse = await request(app)
      .get('/api/auth/me')
      .set('Cookie', `${AUTH_COOKIE_NAME}=${expiredToken}`);
    expect(expiredResponse.status).toBe(401);
    expect(expiredResponse.body.message).toContain('expired');
  });

  it('rejects deactivated organizations on login and protected routes with 403', async () => {
    const agent = request.agent(app);
    const registerRes = await agent.post('/api/auth/register').send(validPayload);
    const orgId = registerRes.body.data.organization.id as string;

    await OrganizationModel.findByIdAndUpdate(orgId, { isActive: false }).exec();

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(403);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: validPayload.email,
      password: validPayload.password,
    });
    expect(loginRes.status).toBe(403);
  });

  it('PATCH /api/organizations/profile updates organization profile for authenticated user', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(validPayload);

    const unauthPatch = await request(app)
      .patch('/api/organizations/profile')
      .send({ name: 'Unauthorized Update' });
    expect(unauthPatch.status).toBe(401);

    const emptyPatch = await agent.patch('/api/organizations/profile').send({});
    expect(emptyPatch.status).toBe(400);

    const patchRes = await agent.patch('/api/organizations/profile').send({
      name: 'Acme Tech Updated',
      description: 'Updated org description',
    });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.organization.name).toBe('Acme Tech Updated');
    expect(patchRes.body.data.organization.description).toBe('Updated org description');
    expect(patchRes.body.data.organization.password).toBeUndefined();
  });

  it('POST /api/auth/logout clears the auth cookie and blocks further private access', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(validPayload);

    const logoutRes = await agent.post('/api/auth/logout');
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);

    const meAfterLogout = await agent.get('/api/auth/me');
    expect(meAfterLogout.status).toBe(401);
  });
});
