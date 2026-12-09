import request from 'supertest';
import { createApp } from '../src/app';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './helpers/testDb';

jest.setTimeout(40000);

const app = createApp();

describe('Participant Management & CSV Export APIs', () => {
  beforeAll(async () => {
    await connectTestDatabase();
  });

  afterEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  async function setupEventWithParticipants() {
    const orgA = request.agent(app);
    await orgA.post('/api/auth/register').send({
      name: 'Org Alpha',
      email: 'alpha-part@example.com',
      phone: '+91 9876543210',
      password: 'Password123',
    });

    const orgB = request.agent(app);
    await orgB.post('/api/auth/register').send({
      name: 'Org Beta',
      email: 'beta-part@example.com',
      phone: '+91 9876543211',
      password: 'Password123',
    });

    const eventRes = await orgA.post('/api/events').send({
      name: 'AI Expo 2027',
      description: 'Annual AI engineering conference.',
      category: 'AI',
      eventDate: '2027-09-12T09:00:00.000Z',
      startTime: '09:00',
      endTime: '17:00',
      locationType: 'offline',
      venue: { name: 'Tech Center', city: 'Bengaluru' },
      organizerDetails: { name: 'Org Alpha' },
      contactInformation: { email: 'ai@example.com' },
      status: 'published',
    });

    const eventId = eventRes.body.data.event.id as string;
    const slug = eventRes.body.data.event.slug as string;

    await orgA.put(`/api/events/${eventId}/form`).send({
      fields: [
        {
          id: 'f1',
          name: 'fullName',
          label: 'Full Name',
          type: 'short_text',
          required: true,
          options: [],
          order: 0,
        },
        {
          id: 'f2',
          name: 'email',
          label: 'Email',
          type: 'email',
          required: true,
          options: [],
          order: 1,
        },
        {
          id: 'f3',
          name: 'phone',
          label: 'Phone',
          type: 'phone',
          required: true,
          options: [],
          order: 2,
        },
        {
          id: 'f4',
          name: 'college',
          label: 'College / Company',
          type: 'short_text',
          required: false,
          options: [],
          order: 3,
        },
      ],
    });

    const start = new Date(Date.now() - 60_000).toISOString();
    const end = new Date(Date.now() + 86_400_000).toISOString();

    const generalRes = await orgA.post(`/api/events/${eventId}/tickets`).send({
      name: 'General Pass',
      quantity: 50,
      registrationStart: start,
      registrationEnd: end,
    });
    const vipRes = await orgA.post(`/api/events/${eventId}/tickets`).send({
      name: 'VIP Pass',
      quantity: 10,
      registrationStart: start,
      registrationEnd: end,
    });

    const generalId = generalRes.body.data.ticket.id as string;
    const vipId = vipRes.body.data.ticket.id as string;

    const reg1 = await request(app)
      .post(`/api/public/events/${slug}/register`)
      .send({
        ticketCategoryId: generalId,
        participantDetails: {
          fullName: 'Rohan Verma',
          email: 'rohan@example.com',
          phone: '+91 9111122222',
          college: 'IIT Bombay',
        },
      });

    await request(app)
      .post(`/api/public/events/${slug}/register`)
      .send({
        ticketCategoryId: vipId,
        participantDetails: {
          fullName: '=HYPERLINK("http://evil.com","Click")',
          email: 'vip@example.com',
          phone: '+91 9333344444',
          college: 'Acme Corp',
        },
      });

    return {
      orgA,
      orgB,
      eventId,
      slug,
      generalId,
      vipId,
      firstParticipantId: reg1.body.data.confirmation.id as string,
    };
  }

  it('lists participants with per-ticket stats and supports search, ticket, and date filters', async () => {
    const { orgA, eventId, vipId, firstParticipantId } = await setupEventWithParticipants();

    const allRes = await orgA.get(`/api/events/${eventId}/participants`);
    expect(allRes.status).toBe(200);
    expect(allRes.body.data.summary.totalRegistrations).toBe(2);
    expect(allRes.body.data.summary.ticketCategories).toHaveLength(2);
    expect(allRes.body.data.participants).toHaveLength(2);

    const searchByName = await orgA.get(`/api/events/${eventId}/participants?search=Rohan`);
    expect(searchByName.body.data.participants).toHaveLength(1);
    expect(searchByName.body.data.participants[0].participantEmail).toBe('rohan@example.com');

    const searchByPhone = await orgA.get(`/api/events/${eventId}/participants?search=9333344444`);
    expect(searchByPhone.body.data.participants).toHaveLength(1);
    expect(searchByPhone.body.data.participants[0].participantEmail).toBe('vip@example.com');

    const filterByTicket = await orgA.get(
      `/api/events/${eventId}/participants?ticketCategoryId=${vipId}`
    );
    expect(filterByTicket.body.data.participants).toHaveLength(1);
    expect(filterByTicket.body.data.participants[0].ticketCategoryName).toBe('VIP Pass');

    const futureDate = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);
    const filterByFutureDate = await orgA.get(
      `/api/events/${eventId}/participants?startDate=${futureDate}`
    );
    expect(filterByFutureDate.body.data.participants).toHaveLength(0);

    const detailRes = await orgA.get(`/api/events/${eventId}/participants/${firstParticipantId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.participant.participantDetails.college).toBe('IIT Bombay');
  });

  it('exports CSV with dynamic columns and formula-injection escaping, and enforces org authorization', async () => {
    const { orgA, orgB, eventId, slug, firstParticipantId } = await setupEventWithParticipants();

    const exportRes = await orgA.get(`/api/events/${eventId}/participants/export`);
    expect(exportRes.status).toBe(200);
    expect(exportRes.headers['content-type']).toContain('text/csv');
    expect(exportRes.headers['content-disposition']).toContain(`${slug}-participants.csv`);
    expect(exportRes.text).toContain(
      'Registration ID,Participant Name,Email,Phone,Ticket Category'
    );
    expect(exportRes.text).toContain('College / Company');
    expect(exportRes.text).toContain('IIT Bombay');
    // Formula-injection neutralization check
    expect(exportRes.text).toContain("'=HYPERLINK");

    expect((await orgB.get(`/api/events/${eventId}/participants`)).status).toBe(403);
    expect(
      (await orgB.get(`/api/events/${eventId}/participants/${firstParticipantId}`)).status
    ).toBe(403);
    expect((await orgB.get(`/api/events/${eventId}/participants/export`)).status).toBe(403);
  });
});
