import request from 'supertest';
import { createApp } from '../src/app';
import { EventModel } from '../src/models/Event.model';
import { RegistrationModel } from '../src/models/Registration.model';
import { TicketCategoryModel } from '../src/models/TicketCategory.model';
import { emailService } from '../src/services/email.service';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './helpers/testDb';

jest.setTimeout(45000);

const app = createApp();

describe('Participant Registration API (POST /api/public/events/:slug/register)', () => {
  beforeAll(async () => {
    await connectTestDatabase();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  async function setupPublishedEventWithTicket(
    quantity = 10,
    maxRegistrations: number | null = null
  ) {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Event Host Org',
      email: `host-${Date.now()}@example.com`,
      phone: '+91 9876543210',
      password: 'Password123',
    });

    const eventRes = await agent.post('/api/events').send({
      name: 'CloudFest 2027',
      description: 'Annual free community cloud event.',
      category: 'Cloud',
      eventDate: '2027-08-20T09:00:00.000Z',
      startTime: '09:00',
      endTime: '17:00',
      locationType: 'offline',
      venue: { name: 'City Convention Hall', city: 'Pune' },
      organizerDetails: { name: 'Event Host Org' },
      contactInformation: { email: 'support@cloudfest.com' },
      status: 'published',
      maxRegistrations,
    });

    const eventId = eventRes.body.data.event.id as string;
    const slug = eventRes.body.data.event.slug as string;

    const ticketRes = await agent.post(`/api/events/${eventId}/tickets`).send({
      name: 'General Pass',
      quantity,
      registrationStart: new Date(Date.now() - 60_000).toISOString(),
      registrationEnd: new Date(Date.now() + 86_400_000).toISOString(),
      isActive: true,
    });

    const ticketId = ticketRes.body.data.ticket.id as string;

    return { agent, eventId, slug, ticketId };
  }

  it('registers a participant, generates a unique registration ID, updates counts, and sends confirmation email', async () => {
    const { eventId, slug, ticketId } = await setupPublishedEventWithTicket(10);
    const emailSpy = jest.spyOn(emailService, 'sendRegistrationConfirmation');

    const res = await request(app)
      .post(`/api/public/events/${slug}/register`)
      .send({
        ticketCategoryId: ticketId,
        participantDetails: {
          fullName: 'Aarav Patel',
          email: 'aarav@example.com',
          phone: '+91 9876543210',
        },
      });

    expect(res.status).toBe(201);
    expect(res.body.data.confirmation).toMatchObject({
      eventId,
      eventSlug: slug,
      ticketCategoryId: ticketId,
      ticketCategoryName: 'General Pass',
      participantName: 'Aarav Patel',
      participantEmail: 'aarav@example.com',
      status: 'confirmed',
      emailSent: true,
    });
    expect(res.body.data.confirmation.registrationId).toMatch(/^REG-\d{4}-[A-Z0-9]{6}$/);
    expect(emailSpy).toHaveBeenCalledTimes(1);

    const ticketDoc = await TicketCategoryModel.findById(ticketId).exec();
    const eventDoc = await EventModel.findById(eventId).exec();
    expect(ticketDoc?.registeredCount).toBe(1);
    expect(eventDoc?.registeredCount).toBe(1);
  });

  it('validates dynamic form fields, checks ticket ownership, and rejects duplicate emails', async () => {
    const first = await setupPublishedEventWithTicket(10);
    const second = await setupPublishedEventWithTicket(10);

    const badFormRes = await request(app)
      .post(`/api/public/events/${first.slug}/register`)
      .send({
        ticketCategoryId: first.ticketId,
        participantDetails: {
          fullName: '',
          email: 'not-an-email',
          phone: '12',
        },
      });
    expect(badFormRes.status).toBe(400);

    const wrongTicketRes = await request(app)
      .post(`/api/public/events/${first.slug}/register`)
      .send({
        ticketCategoryId: second.ticketId,
        participantDetails: {
          fullName: 'Neha Singh',
          email: 'neha@example.com',
          phone: '+91 9876543210',
        },
      });
    expect(wrongTicketRes.status).toBe(404);

    const firstValid = await request(app)
      .post(`/api/public/events/${first.slug}/register`)
      .send({
        ticketCategoryId: first.ticketId,
        participantDetails: {
          fullName: 'Neha Singh',
          email: 'neha@example.com',
          phone: '+91 9876543210',
        },
      });
    expect(firstValid.status).toBe(201);

    const dupRes = await request(app)
      .post(`/api/public/events/${first.slug}/register`)
      .send({
        ticketCategoryId: first.ticketId,
        participantDetails: {
          fullName: 'Neha Singh',
          email: 'NEHA@EXAMPLE.COM',
          phone: '+91 9876543210',
        },
      });
    expect(dupRes.status).toBe(409);

    const ticketDoc = await TicketCategoryModel.findById(first.ticketId).exec();
    expect(ticketDoc?.registeredCount).toBe(1);
  });

  it('prevents overselling under concurrent public registration requests', async () => {
    const { eventId, slug, ticketId } = await setupPublishedEventWithTicket(3);

    const requests = Array.from({ length: 8 }, (_, idx) =>
      request(app)
        .post(`/api/public/events/${slug}/register`)
        .send({
          ticketCategoryId: ticketId,
          participantDetails: {
            fullName: `User ${idx}`,
            email: `user${idx}@example.com`,
            phone: '+91 9876543210',
          },
        })
    );

    const responses = await Promise.all(requests);
    const created = responses.filter((r) => r.status === 201);
    const rejected = responses.filter((r) => r.status === 409);

    expect(created).toHaveLength(3);
    expect(rejected).toHaveLength(5);

    const ticketDoc = await TicketCategoryModel.findById(ticketId).exec();
    const eventDoc = await EventModel.findById(eventId).exec();
    const regCount = await RegistrationModel.countDocuments({ eventId }).exec();

    expect(ticketDoc?.registeredCount).toBe(3);
    expect(eventDoc?.registeredCount).toBe(3);
    expect(regCount).toBe(3);
  });

  it('rolls back allocated seat when concurrent duplicate-email registrations collide on unique index', async () => {
    const { eventId, slug, ticketId } = await setupPublishedEventWithTicket(10);

    const requests = Array.from({ length: 5 }, () =>
      request(app)
        .post(`/api/public/events/${slug}/register`)
        .send({
          ticketCategoryId: ticketId,
          participantDetails: {
            fullName: 'Concurrent Same User',
            email: 'same@example.com',
            phone: '+91 9876543210',
          },
        })
    );

    const responses = await Promise.all(requests);
    const created = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(created).toHaveLength(1);
    expect(conflicts).toHaveLength(4);

    const ticketDoc = await TicketCategoryModel.findById(ticketId).exec();
    const eventDoc = await EventModel.findById(eventId).exec();
    const regCount = await RegistrationModel.countDocuments({ eventId }).exec();

    expect(ticketDoc?.registeredCount).toBe(1);
    expect(eventDoc?.registeredCount).toBe(1);
    expect(regCount).toBe(1);
  });
});
