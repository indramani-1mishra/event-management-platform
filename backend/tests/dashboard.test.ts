import request from 'supertest';
import { createApp } from '../src/app';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './helpers/testDb';

jest.setTimeout(40000);

const app = createApp();

describe('Organization Dashboard API (GET /api/dashboard)', () => {
  beforeAll(async () => {
    await connectTestDatabase();
  });

  afterEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  async function registerOrg(name: string, email: string) {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name,
      email,
      phone: '+91 9876543210',
      password: 'Password123',
    });
    return agent;
  }

  it('requires authentication (401)', async () => {
    const res = await request(app).get('/api/dashboard');
    expect(res.status).toBe(401);
  });

  it('returns accurate stats, upcoming/past events, and recent registrations strictly scoped to the logged-in organization', async () => {
    const orgA = await registerOrg('Alpha Org', 'alpha-dash@example.com');
    const orgB = await registerOrg('Beta Org', 'beta-dash@example.com');

    const futureDate = new Date(Date.now() + 10 * 86_400_000).toISOString();
    const pastDate = new Date(Date.now() - 10 * 86_400_000).toISOString();

    const upcomingRes = await orgA.post('/api/events').send({
      name: 'Alpha Upcoming Conf',
      description: 'Upcoming published event for Alpha Org.',
      category: 'Tech',
      eventDate: futureDate,
      startTime: '09:00',
      endTime: '17:00',
      locationType: 'online',
      organizerDetails: { name: 'Alpha Org' },
      contactInformation: { email: 'alpha@example.com' },
      status: 'published',
    });
    const upcomingEventId = upcomingRes.body.data.event.id as string;
    const upcomingSlug = upcomingRes.body.data.event.slug as string;

    await orgA.post('/api/events').send({
      name: 'Alpha Past Workshop',
      description: 'Past draft workshop for Alpha Org.',
      category: 'Workshop',
      eventDate: pastDate,
      startTime: '10:00',
      endTime: '16:00',
      locationType: 'offline',
      organizerDetails: { name: 'Alpha Org' },
      contactInformation: { email: 'alpha@example.com' },
      status: 'draft',
    });

    const orgBEventRes = await orgB.post('/api/events').send({
      name: 'Beta Private Summit',
      description: 'Event belonging strictly to Beta Org.',
      category: 'Business',
      eventDate: futureDate,
      startTime: '09:00',
      endTime: '17:00',
      locationType: 'online',
      organizerDetails: { name: 'Beta Org' },
      contactInformation: { email: 'beta@example.com' },
      status: 'published',
    });
    const orgBEventId = orgBEventRes.body.data.event.id as string;
    const orgBSlug = orgBEventRes.body.data.event.slug as string;

    const ticketStart = new Date(Date.now() - 60_000).toISOString();
    const ticketEnd = new Date(Date.now() + 86_400_000).toISOString();

    const ticketA = await orgA.post(`/api/events/${upcomingEventId}/tickets`).send({
      name: 'General Pass',
      quantity: 20,
      registrationStart: ticketStart,
      registrationEnd: ticketEnd,
    });

    const ticketB = await orgB.post(`/api/events/${orgBEventId}/tickets`).send({
      name: 'VIP Pass',
      quantity: 20,
      registrationStart: ticketStart,
      registrationEnd: ticketEnd,
    });

    await request(app)
      .post(`/api/public/events/${upcomingSlug}/register`)
      .send({
        ticketCategoryId: ticketA.body.data.ticket.id,
        participantDetails: {
          fullName: 'Alice Alpha',
          email: 'alice@example.com',
          phone: '+91 9876543210',
        },
      });

    await request(app)
      .post(`/api/public/events/${orgBSlug}/register`)
      .send({
        ticketCategoryId: ticketB.body.data.ticket.id,
        participantDetails: {
          fullName: 'Bob Beta',
          email: 'bob@example.com',
          phone: '+91 9876543211',
        },
      });

    const dashARes = await orgA.get('/api/dashboard');
    expect(dashARes.status).toBe(200);

    const { dashboard } = dashARes.body.data;
    expect(dashboard.stats).toEqual({
      totalEvents: 2,
      activeEvents: 1,
      totalRegistrations: 1,
      upcomingEventsCount: 1,
      pastEventsCount: 1,
    });
    expect(dashboard.upcomingEvents).toHaveLength(1);
    expect(dashboard.upcomingEvents[0].name).toBe('Alpha Upcoming Conf');
    expect(dashboard.pastEvents).toHaveLength(1);
    expect(dashboard.pastEvents[0].name).toBe('Alpha Past Workshop');
    expect(dashboard.recentRegistrations).toHaveLength(1);
    expect(dashboard.recentRegistrations[0]).toMatchObject({
      participantName: 'Alice Alpha',
      eventName: 'Alpha Upcoming Conf',
      ticketCategoryName: 'General Pass',
    });
  });
});
