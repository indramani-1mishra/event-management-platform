import fs from 'node:fs';
import path from 'node:path';
import request from 'supertest';
import { createApp } from '../src/app';
import { UPLOADS_DIR } from '../src/middleware/upload.middleware';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './helpers/testDb';

jest.setTimeout(25000);

const app = createApp();

describe('Event Management APIs', () => {
  const uploadedFilesToCleanup: string[] = [];

  beforeAll(async () => {
    await connectTestDatabase();
  });

  afterEach(async () => {
    await clearTestDatabase();
    for (const filePath of uploadedFilesToCleanup.splice(0)) {
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  async function registerOrgAgent(name: string, email: string) {
    const agent = request.agent(app);
    const res = await agent.post('/api/auth/register').send({
      name,
      email,
      phone: '+91 9876543210',
      password: 'Password123',
    });

    return {
      agent,
      orgId: res.body.data.organization.id as string,
    };
  }

  const sampleEventPayload = {
    name: 'TechFest 2027',
    description: 'Annual flagship technology festival and developer summit.',
    category: 'Technology',
    eventDate: '2027-03-20T09:00:00.000Z',
    startTime: '09:00',
    endTime: '17:30',
    locationType: 'offline' as const,
    venue: {
      name: 'Convention Center',
      address: '123 Innovation Drive',
      city: 'Bengaluru',
      state: 'Karnataka',
      country: 'India',
    },
    organizerDetails: {
      name: 'Acme Events Team',
      email: 'team@acme.com',
      phone: '+91 9000011111',
    },
    contactInformation: {
      email: 'support@acme.com',
      phone: '+91 9000022222',
    },
    banner: 'https://example.com/banner.png',
    logo: 'https://example.com/logo.png',
  };

  it('POST /api/events creates a draft event with readable unique slug and handles collisions', async () => {
    const { agent, orgId } = await registerOrgAgent('Acme Org', 'acme@example.com');

    const firstRes = await agent.post('/api/events').send(sampleEventPayload);
    expect(firstRes.status).toBe(201);
    expect(firstRes.body.data.event.slug).toBe('techfest-2027');
    expect(firstRes.body.data.event.status).toBe('draft');
    expect(firstRes.body.data.event.organizationId).toBe(orgId);

    const secondRes = await agent.post('/api/events').send(sampleEventPayload);
    expect(secondRes.status).toBe(201);
    expect(secondRes.body.data.event.slug).toBe('techfest-2027-2');

    const thirdRes = await agent.post('/api/events').send(sampleEventPayload);
    expect(thirdRes.status).toBe(201);
    expect(thirdRes.body.data.event.slug).toBe('techfest-2027-3');
  });

  it('GET /api/events lists only authenticated organization events and supports status/search filtering', async () => {
    const orgA = await registerOrgAgent('Org A', 'orga@example.com');
    const orgB = await registerOrgAgent('Org B', 'orgb@example.com');

    await orgA.agent.post('/api/events').send(sampleEventPayload);
    await orgA.agent.post('/api/events').send({
      ...sampleEventPayload,
      name: 'Design Meetup 2027',
      category: 'Design',
      status: 'published',
    });
    await orgB.agent.post('/api/events').send({
      ...sampleEventPayload,
      name: 'Org B Secret Event',
    });

    const listAllA = await orgA.agent.get('/api/events');
    expect(listAllA.status).toBe(200);
    expect(listAllA.body.data.events).toHaveLength(2);

    const listPublishedA = await orgA.agent.get('/api/events?status=published');
    expect(listPublishedA.status).toBe(200);
    expect(listPublishedA.body.data.events).toHaveLength(1);
    expect(listPublishedA.body.data.events[0].name).toBe('Design Meetup 2027');
  });

  it('supports GET, PATCH (including draft -> published -> cancelled), and DELETE with tenant isolation', async () => {
    const orgA = await registerOrgAgent('Org A', 'orga@example.com');
    const orgB = await registerOrgAgent('Org B', 'orgb@example.com');

    const createdRes = await orgA.agent.post('/api/events').send(sampleEventPayload);
    const eventId = createdRes.body.data.event.id as string;

    const getOwner = await orgA.agent.get(`/api/events/${eventId}`);
    expect(getOwner.status).toBe(200);
    expect(getOwner.body.data.event.id).toBe(eventId);

    const getOtherOrg = await orgB.agent.get(`/api/events/${eventId}`);
    expect(getOtherOrg.status).toBe(403);

    const publishRes = await orgA.agent
      .patch(`/api/events/${eventId}`)
      .send({ status: 'published', isRegistrationClosed: false });
    expect(publishRes.status).toBe(200);
    expect(publishRes.body.data.event.status).toBe('published');

    const cancelRes = await orgA.agent
      .patch(`/api/events/${eventId}`)
      .send({ status: 'cancelled', isRegistrationClosed: true });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.event.status).toBe('cancelled');
    expect(cancelRes.body.data.event.isRegistrationClosed).toBe(true);

    const invalidTimeRes = await orgA.agent
      .patch(`/api/events/${eventId}`)
      .send({ startTime: '18:00', endTime: '10:00' });
    expect(invalidTimeRes.status).toBe(400);

    const deleteOtherOrg = await orgB.agent.delete(`/api/events/${eventId}`);
    expect(deleteOtherOrg.status).toBe(403);

    const deleteOwner = await orgA.agent.delete(`/api/events/${eventId}`);
    expect(deleteOwner.status).toBe(200);

    const getAfterDelete = await orgA.agent.get(`/api/events/${eventId}`);
    expect(getAfterDelete.status).toBe(404);
  });

  it('POST /api/uploads/image uploads valid images and rejects non-image files', async () => {
    const { agent } = await registerOrgAgent('Upload Org', 'upload@example.com');

    const validPngBuffer = Buffer.from(
      '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082',
      'hex'
    );

    const uploadRes = await agent
      .post('/api/uploads/image')
      .attach('image', validPngBuffer, { filename: 'banner.png', contentType: 'image/png' });

    expect(uploadRes.status).toBe(201);
    expect(uploadRes.body.data.url).toMatch(/^\/uploads\/.+\.png$/);

    const filename = uploadRes.body.data.filename as string;
    uploadedFilesToCleanup.push(path.join(UPLOADS_DIR, filename));

    const badUploadRes = await agent
      .post('/api/uploads/image')
      .attach('image', Buffer.from('not an image'), {
        filename: 'script.txt',
        contentType: 'text/plain',
      });

    expect(badUploadRes.status).toBe(400);
  });
});
