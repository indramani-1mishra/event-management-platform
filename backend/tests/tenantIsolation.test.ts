import express from 'express';
import { Types } from 'mongoose';
import request from 'supertest';
import { createApp } from '../src/app';
import { authenticate, requireActiveOrganization } from '../src/middleware/auth.middleware';
import { errorHandler } from '../src/middleware/errorHandler';
import { authorizeEventOwnership } from '../src/middleware/tenant.middleware';
import { RegistrationModel } from '../src/models/Registration.model';
import { TicketCategoryModel } from '../src/models/TicketCategory.model';
import { EventRepository } from '../src/repositories/event.repository';
import { RegistrationRepository } from '../src/repositories/registration.repository';
import { sendSuccess } from '../src/utils/apiResponse';
import { getAuthenticatedOrganizationId } from '../src/utils/tenantScope';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './helpers/testDb';

jest.setTimeout(90000);

const authApp = createApp();
const eventRepo = new EventRepository();
const registrationRepo = new RegistrationRepository();

function createTenantTestApp() {
  const app = express();
  app.use(express.json());

  app.use(authenticate, requireActiveOrganization);

  app.post('/events', async (req, res, next) => {
    try {
      const orgId = getAuthenticatedOrganizationId(req);
      const event = await eventRepo.createForOrganization(orgId, {
        name: req.body.name,
        slug: req.body.slug,
        description: 'Tenant isolation test event description.',
        category: 'Tech',
        eventDate: new Date('2027-03-10T09:00:00Z'),
        startTime: '09:00',
        endTime: '17:00',
        locationType: 'online',
        venue: { meetingLink: 'https://example.com/meet' },
        organizerDetails: { name: 'Organizer' },
        contactInformation: { email: 'org@example.com' },
        status: 'draft',
        isRegistrationClosed: false,
      });
      sendSuccess(res, 201, 'Created', { event });
    } catch (error: unknown) {
      next(error);
    }
  });

  app.get('/events', async (req, res, next) => {
    try {
      const orgId = getAuthenticatedOrganizationId(req);
      const events = await eventRepo.findAllByOrganization(orgId);
      sendSuccess(res, 200, 'Fetched', { events });
    } catch (error: unknown) {
      next(error);
    }
  });

  app.get('/events/:id', authorizeEventOwnership('id'), (req, res) => {
    sendSuccess(res, 200, 'Fetched', { event: req.ownedEvent });
  });

  app.patch('/events/:id', authorizeEventOwnership('id'), async (req, res, next) => {
    try {
      const orgId = getAuthenticatedOrganizationId(req);
      const updated = await eventRepo.updateByIdForOrganization(req.params.id, orgId, {
        name: req.body.name,
      });
      sendSuccess(res, 200, 'Updated', { event: updated });
    } catch (error: unknown) {
      next(error);
    }
  });

  app.delete('/events/:id', authorizeEventOwnership('id'), async (req, res, next) => {
    try {
      const orgId = getAuthenticatedOrganizationId(req);
      await eventRepo.deleteByIdForOrganization(req.params.id, orgId);
      sendSuccess(res, 200, 'Deleted', null);
    } catch (error: unknown) {
      next(error);
    }
  });

  app.get('/events/:id/participants', authorizeEventOwnership('id'), async (req, res, next) => {
    try {
      const orgId = getAuthenticatedOrganizationId(req);
      const participants = await registrationRepo.findAllByEventForOrganization(
        req.params.id,
        orgId
      );
      sendSuccess(res, 200, 'Participants fetched', { participants });
    } catch (error: unknown) {
      next(error);
    }
  });

  app.use(errorHandler);
  return app;
}

const tenantApp = createTenantTestApp();

describe('Multi-Tenant Organization Data Isolation', () => {
  beforeAll(async () => {
    await connectTestDatabase();
  });

  afterEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  async function registerOrgAndGetCookie(name: string, email: string) {
    const res = await request(authApp).post('/api/auth/register').send({
      name,
      email,
      phone: '+91 9999988888',
      password: 'Password123',
    });

    const cookieHeader = res.headers['set-cookie'];
    const cookie = Array.isArray(cookieHeader) ? cookieHeader[0] : '';
    return {
      orgId: res.body.data.organization.id as string,
      cookie,
    };
  }

  it('ignores spoofed organizationId in request body and scopes event lists to authenticated org', async () => {
    const orgA = await registerOrgAndGetCookie('Org Alpha', 'alpha@example.com');
    const orgB = await registerOrgAndGetCookie('Org Beta', 'beta@example.com');

    const createARes = await request(tenantApp).post('/events').set('Cookie', orgA.cookie).send({
      name: 'Alpha Summit',
      slug: 'alpha-summit',
      organizationId: orgB.orgId,
    });

    expect(createARes.status).toBe(201);
    expect(createARes.body.data.event.organizationId).toBe(orgA.orgId);

    const createBRes = await request(tenantApp).post('/events').set('Cookie', orgB.cookie).send({
      name: 'Beta Conf',
      slug: 'beta-conf',
    });

    expect(createBRes.status).toBe(201);

    const listARes = await request(tenantApp).get('/events').set('Cookie', orgA.cookie);
    expect(listARes.status).toBe(200);
    expect(listARes.body.data.events).toHaveLength(1);
    expect(listARes.body.data.events[0].slug).toBe('alpha-summit');
  });

  it('prevents Organization A from reading, updating, deleting, or accessing participants of Organization B events', async () => {
    const orgA = await registerOrgAndGetCookie('Org Alpha', 'alpha@example.com');
    const orgB = await registerOrgAndGetCookie('Org Beta', 'beta@example.com');

    const createBRes = await request(tenantApp).post('/events').set('Cookie', orgB.cookie).send({
      name: 'Beta Private Event',
      slug: 'beta-private-event',
    });

    const eventBId = createBRes.body.data.event._id as string;

    const ticketB = await TicketCategoryModel.create({
      eventId: new Types.ObjectId(eventBId),
      name: 'General',
      quantity: 50,
      registrationStart: new Date('2027-01-01T00:00:00Z'),
      registrationEnd: new Date('2027-03-01T00:00:00Z'),
    });

    const regB = await RegistrationModel.create({
      eventId: new Types.ObjectId(eventBId),
      organizationId: new Types.ObjectId(orgB.orgId),
      ticketCategoryId: ticketB._id,
      registrationId: 'REG-BETA-001',
      participantName: 'Beta Participant',
      participantEmail: 'participant@beta.com',
      participantDetails: { fullName: 'Beta Participant' },
    });

    const getRes = await request(tenantApp).get(`/events/${eventBId}`).set('Cookie', orgA.cookie);
    expect(getRes.status).toBe(403);

    const patchRes = await request(tenantApp)
      .patch(`/events/${eventBId}`)
      .set('Cookie', orgA.cookie)
      .send({ name: 'Hijacked Name' });
    expect(patchRes.status).toBe(403);

    const deleteRes = await request(tenantApp)
      .delete(`/events/${eventBId}`)
      .set('Cookie', orgA.cookie);
    expect(deleteRes.status).toBe(403);

    const participantsRes = await request(tenantApp)
      .get(`/events/${eventBId}/participants`)
      .set('Cookie', orgA.cookie);
    expect(participantsRes.status).toBe(403);

    // Verify Organization B's event and participants remain untouched and accessible to Org B
    const orgBEventCheck = await request(tenantApp)
      .get(`/events/${eventBId}`)
      .set('Cookie', orgB.cookie);
    expect(orgBEventCheck.status).toBe(200);
    expect(orgBEventCheck.body.data.event.name).toBe('Beta Private Event');

    const orgBParticipantsCheck = await request(tenantApp)
      .get(`/events/${eventBId}/participants`)
      .set('Cookie', orgB.cookie);
    expect(orgBParticipantsCheck.status).toBe(200);
    expect(orgBParticipantsCheck.body.data.participants).toHaveLength(1);

    // Repository-level isolation checks
    expect(await eventRepo.findByIdForOrganization(eventBId, orgA.orgId)).toBeNull();
    expect(
      await eventRepo.updateByIdForOrganization(eventBId, orgA.orgId, { name: 'Hijacked' })
    ).toBeNull();
    expect(await eventRepo.deleteByIdForOrganization(eventBId, orgA.orgId)).toBeNull();
    expect(await registrationRepo.findAllByEventForOrganization(eventBId, orgA.orgId)).toHaveLength(
      0
    );
    expect(
      await registrationRepo.findByIdForOrganization(regB._id.toString(), orgA.orgId)
    ).toBeNull();
    expect(await registrationRepo.findAllByOrganization(orgA.orgId)).toHaveLength(0);
  });

  it('returns 404 for non-existent event ID and 400 for malformed ID', async () => {
    const orgA = await registerOrgAndGetCookie('Org Alpha', 'alpha@example.com');
    const missingId = new Types.ObjectId().toString();

    const notFoundRes = await request(tenantApp)
      .get(`/events/${missingId}`)
      .set('Cookie', orgA.cookie);
    expect(notFoundRes.status).toBe(404);

    const badIdRes = await request(tenantApp)
      .get('/events/not-a-valid-object-id')
      .set('Cookie', orgA.cookie);
    expect(badIdRes.status).toBe(400);
  });
});
