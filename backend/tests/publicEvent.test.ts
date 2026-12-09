import request from 'supertest';
import { createApp } from '../src/app';
import { OrganizationModel } from '../src/models/Organization.model';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './helpers/testDb';

jest.setTimeout(40000);

const app = createApp();

describe('Public Event Website APIs', () => {
  beforeAll(async () => {
    await connectTestDatabase();
  });

  afterEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  async function setupEvent(status: 'draft' | 'published' | 'cancelled') {
    const agent = request.agent(app);
    const regRes = await agent.post('/api/auth/register').send({
      name: 'Public Host Org',
      email: `host-${status}@example.com`,
      phone: '+91 9876543210',
      password: 'Password123',
      logo: 'https://example.com/org-logo.png',
    });

    const eventRes = await agent.post('/api/events').send({
      name: `Summit ${status}`,
      slug: `summit-${status}`,
      description: 'Public event website test description.',
      category: 'Technology',
      eventDate: '2027-07-10T09:00:00.000Z',
      startTime: '09:00',
      endTime: '17:00',
      locationType: 'offline',
      venue: { name: 'Expo Hall', city: 'Delhi' },
      organizerDetails: { name: 'Public Host Org' },
      contactInformation: { email: 'public@example.com' },
      status,
    });

    return {
      agent,
      orgId: regRes.body.data.organization.id as string,
      eventId: eventRes.body.data.event.id as string,
      slug: eventRes.body.data.event.slug as string,
    };
  }

  it('GET /api/public/events/:slug returns full event, landing page, form, and active tickets without auth', async () => {
    const { agent, eventId, slug } = await setupEvent('published');

    const start = new Date(Date.now() - 60_000).toISOString();
    const end = new Date(Date.now() + 86_400_000).toISOString();

    await agent.post(`/api/events/${eventId}/tickets`).send({
      name: 'General Pass',
      quantity: 30,
      registrationStart: start,
      registrationEnd: end,
      isActive: true,
    });

    await agent.post(`/api/events/${eventId}/tickets`).send({
      name: 'Hidden Inactive Pass',
      quantity: 10,
      registrationStart: start,
      registrationEnd: end,
      isActive: false,
    });

    const publicRes = await request(app).get(`/api/public/events/${slug}`);
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.data.event.slug).toBe(slug);
    expect(publicRes.body.data.organization.name).toBe('Public Host Org');
    expect(publicRes.body.data.landingPage.sections.length).toBeGreaterThanOrEqual(4);
    expect(publicRes.body.data.form.fields.length).toBeGreaterThanOrEqual(3);
    expect(publicRes.body.data.tickets).toHaveLength(1);
    expect(publicRes.body.data.tickets[0].remainingSeats).toBe(30);
    expect(publicRes.body.data.registrationAvailability.canRegister).toBe(true);
  });

  it('returns 404 for draft, cancelled, unknown slug, or deactivated organization', async () => {
    const draft = await setupEvent('draft');
    const cancelled = await setupEvent('cancelled');
    const published = await setupEvent('published');

    expect((await request(app).get(`/api/public/events/${draft.slug}`)).status).toBe(404);
    expect((await request(app).get(`/api/public/events/${cancelled.slug}`)).status).toBe(404);
    expect((await request(app).get('/api/public/events/non-existent-slug')).status).toBe(404);

    await OrganizationModel.findByIdAndUpdate(published.orgId, { isActive: false }).exec();
    expect((await request(app).get(`/api/public/events/${published.slug}`)).status).toBe(404);
  });

  it('reports registrationAvailability.canRegister=false when registrations are closed', async () => {
    const { agent, eventId, slug } = await setupEvent('published');

    await agent.patch(`/api/events/${eventId}`).send({ isRegistrationClosed: true });

    const publicRes = await request(app).get(`/api/public/events/${slug}`);
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.data.registrationAvailability.canRegister).toBe(false);
    expect(publicRes.body.data.registrationAvailability.reason).toContain('closed');
  });
});
