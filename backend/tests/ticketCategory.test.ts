import request from 'supertest';
import { createApp } from '../src/app';
import { EventModel } from '../src/models/Event.model';
import { TicketCategoryModel } from '../src/models/TicketCategory.model';
import { EventRepository } from '../src/repositories/event.repository';
import { TicketCategoryRepository } from '../src/repositories/ticketCategory.repository';
import { TicketCategoryService } from '../src/services/ticketCategory.service';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './helpers/testDb';

jest.setTimeout(40000);

const app = createApp();
const ticketService = new TicketCategoryService(
  new TicketCategoryRepository(),
  new EventRepository()
);

describe('Ticket Categories & Concurrency-Safe Capacity APIs', () => {
  beforeAll(async () => {
    await connectTestDatabase();
  });

  afterEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  async function setupOrgWithEvent(
    email: string,
    overrides?: { status?: 'draft' | 'published'; maxRegistrations?: number | null }
  ) {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Ticket Org',
      email,
      phone: '+91 9876543210',
      password: 'Password123',
    });

    const eventRes = await agent.post('/api/events').send({
      name: 'Developer Conf 2027',
      description: 'Annual conference for full-stack engineers.',
      category: 'Technology',
      eventDate: '2027-06-15T09:00:00.000Z',
      startTime: '09:00',
      endTime: '18:00',
      locationType: 'offline',
      venue: { name: 'Main Hall', city: 'Mumbai' },
      organizerDetails: { name: 'Ticket Org' },
      contactInformation: { email: 'tickets@example.com' },
      status: overrides?.status ?? 'published',
      maxRegistrations: overrides?.maxRegistrations ?? null,
    });

    return {
      agent,
      eventId: eventRes.body.data.event.id as string,
    };
  }

  it('supports TicketCategory CRUD, seat calculations, duplicate check, and tenant isolation', async () => {
    const orgA = await setupOrgWithEvent('orga-ticket@example.com');
    const orgB = await setupOrgWithEvent('orgb-ticket@example.com');

    const start = new Date(Date.now() - 60_000).toISOString();
    const end = new Date(Date.now() + 86_400_000).toISOString();

    const createRes = await orgA.agent.post(`/api/events/${orgA.eventId}/tickets`).send({
      name: 'General Pass',
      description: 'Standard free entry',
      quantity: 50,
      registrationStart: start,
      registrationEnd: end,
    });

    expect(createRes.status).toBe(201);
    const ticketId = createRes.body.data.ticket.id as string;
    expect(createRes.body.data.ticket.remainingSeats).toBe(50);
    expect(createRes.body.data.ticket.isAvailable).toBe(true);

    const dupRes = await orgA.agent.post(`/api/events/${orgA.eventId}/tickets`).send({
      name: 'General Pass',
      quantity: 20,
      registrationStart: start,
      registrationEnd: end,
    });
    expect(dupRes.status).toBe(409);

    const listRes = await orgA.agent.get(`/api/events/${orgA.eventId}/tickets`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.tickets).toHaveLength(1);

    const patchRes = await orgA.agent
      .patch(`/api/events/${orgA.eventId}/tickets/${ticketId}`)
      .send({ quantity: 75, description: 'Updated standard pass' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.ticket.remainingSeats).toBe(75);

    const crossOrgRes = await orgB.agent
      .patch(`/api/events/${orgA.eventId}/tickets/${ticketId}`)
      .send({ quantity: 10 });
    expect(crossOrgRes.status).toBe(403);

    const deleteRes = await orgA.agent.delete(`/api/events/${orgA.eventId}/tickets/${ticketId}`);
    expect(deleteRes.status).toBe(200);
  });

  it('prevents shrinking quantity below registeredCount and deleting tickets with registrations', async () => {
    const { agent, eventId } = await setupOrgWithEvent('guard-ticket@example.com');
    const start = new Date(Date.now() - 60_000).toISOString();
    const end = new Date(Date.now() + 86_400_000).toISOString();

    const createRes = await agent.post(`/api/events/${eventId}/tickets`).send({
      name: 'VIP Pass',
      quantity: 5,
      registrationStart: start,
      registrationEnd: end,
    });
    const ticketId = createRes.body.data.ticket.id as string;

    await ticketService.allocateSeatAtomically(eventId, ticketId);
    await ticketService.allocateSeatAtomically(eventId, ticketId);

    const shrinkRes = await agent
      .patch(`/api/events/${eventId}/tickets/${ticketId}`)
      .send({ quantity: 1 });
    expect(shrinkRes.status).toBe(400);

    const deleteRes = await agent.delete(`/api/events/${eventId}/tickets/${ticketId}`);
    expect(deleteRes.status).toBe(400);
  });

  it('prevents overselling under concurrent allocation requests for a ticket category', async () => {
    const { agent, eventId } = await setupOrgWithEvent('concurrent-ticket@example.com');
    const start = new Date(Date.now() - 60_000).toISOString();
    const end = new Date(Date.now() + 86_400_000).toISOString();

    const createRes = await agent.post(`/api/events/${eventId}/tickets`).send({
      name: 'Limited Early Bird',
      quantity: 3,
      registrationStart: start,
      registrationEnd: end,
    });
    const ticketId = createRes.body.data.ticket.id as string;

    const attempts = Array.from({ length: 10 }, () =>
      ticketService.allocateSeatAtomically(eventId, ticketId)
    );
    const results = await Promise.allSettled(attempts);

    const succeeded = results.filter((r) => r.status === 'fulfilled');
    const failed = results.filter((r) => r.status === 'rejected');

    expect(succeeded).toHaveLength(3);
    expect(failed).toHaveLength(7);

    const ticketInDb = await TicketCategoryModel.findById(ticketId).exec();
    const eventInDb = await EventModel.findById(eventId).exec();
    expect(ticketInDb?.registeredCount).toBe(3);
    expect(eventInDb?.registeredCount).toBe(3);
  });

  it('enforces Event.maxRegistrations atomically across multiple ticket categories and rolls back ticket count', async () => {
    const { agent, eventId } = await setupOrgWithEvent('eventcap@example.com', {
      maxRegistrations: 2,
    });
    const start = new Date(Date.now() - 60_000).toISOString();
    const end = new Date(Date.now() + 86_400_000).toISOString();

    const cat1Res = await agent.post(`/api/events/${eventId}/tickets`).send({
      name: 'Student Pass',
      quantity: 5,
      registrationStart: start,
      registrationEnd: end,
    });
    const cat2Res = await agent.post(`/api/events/${eventId}/tickets`).send({
      name: 'General Pass',
      quantity: 5,
      registrationStart: start,
      registrationEnd: end,
    });

    const cat1Id = cat1Res.body.data.ticket.id as string;
    const cat2Id = cat2Res.body.data.ticket.id as string;

    const attempts = [
      ticketService.allocateSeatAtomically(eventId, cat1Id),
      ticketService.allocateSeatAtomically(eventId, cat2Id),
      ticketService.allocateSeatAtomically(eventId, cat1Id),
      ticketService.allocateSeatAtomically(eventId, cat2Id),
      ticketService.allocateSeatAtomically(eventId, cat1Id),
    ];
    const results = await Promise.allSettled(attempts);

    const succeeded = results.filter((r) => r.status === 'fulfilled');
    expect(succeeded).toHaveLength(2);

    const eventInDb = await EventModel.findById(eventId).exec();
    const t1 = await TicketCategoryModel.findById(cat1Id).exec();
    const t2 = await TicketCategoryModel.findById(cat2Id).exec();

    expect(eventInDb?.registeredCount).toBe(2);
    expect((t1?.registeredCount ?? 0) + (t2?.registeredCount ?? 0)).toBe(2);
  });

  it('rejects allocation outside registration window', async () => {
    const { agent, eventId } = await setupOrgWithEvent('window@example.com');
    const pastStart = new Date(Date.now() - 172_800_000).toISOString();
    const pastEnd = new Date(Date.now() - 86_400_000).toISOString();

    const createRes = await agent.post(`/api/events/${eventId}/tickets`).send({
      name: 'Expired Tier',
      quantity: 10,
      registrationStart: pastStart,
      registrationEnd: pastEnd,
    });
    const ticketId = createRes.body.data.ticket.id as string;

    await expect(ticketService.allocateSeatAtomically(eventId, ticketId)).rejects.toThrow(
      'Registration for this ticket category has ended'
    );
  });
});
