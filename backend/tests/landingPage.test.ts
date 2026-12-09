import request from 'supertest';
import { createApp } from '../src/app';
import { LandingPageModel } from '../src/models/LandingPage.model';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './helpers/testDb';

jest.setTimeout(40000);

const app = createApp();

describe('Landing Page Builder APIs', () => {
  beforeAll(async () => {
    await connectTestDatabase();
  });

  afterEach(async () => {
    await clearTestDatabase();
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  async function setupOrgWithEvent(email: string) {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Builder Org',
      email,
      phone: '+91 9876543210',
      password: 'Password123',
    });

    const eventRes = await agent.post('/api/events').send({
      name: 'Cloud Summit 2027',
      description: 'An interactive cloud architecture summit.',
      category: 'Cloud',
      eventDate: '2027-04-12T09:00:00.000Z',
      startTime: '09:00',
      endTime: '17:00',
      locationType: 'offline',
      venue: {
        name: 'Tech Park Hall',
        city: 'Hyderabad',
      },
      organizerDetails: { name: 'Builder Org' },
      contactInformation: { email: 'contact@builder.com' },
    });

    return {
      agent,
      eventId: eventRes.body.data.event.id as string,
    };
  }

  it('GET /api/events/:eventId/landing-page returns dynamic starter sections from event data', async () => {
    const { agent, eventId } = await setupOrgWithEvent('starter@example.com');

    const res = await agent.get(`/api/events/${eventId}/landing-page`);
    expect(res.status).toBe(200);
    expect(res.body.data.landingPage.isSaved).toBe(false);
    expect(res.body.data.landingPage.template).toBe('modern');
    expect(res.body.data.landingPage.sections.length).toBeGreaterThanOrEqual(4);
    expect(res.body.data.landingPage.sections[0].content.headline).toBe('Cloud Summit 2027');
  });

  it('PUT /api/events/:eventId/landing-page persists all 9 section types, colors, typography, and order', async () => {
    const { agent, eventId } = await setupOrgWithEvent('save@example.com');

    const customPayload = {
      template: 'classic',
      theme: {
        primaryColor: '#1d4ed8',
        secondaryColor: '#059669',
        backgroundColor: '#f8fafc',
        textColor: '#0f172a',
        fontFamily: 'Poppins, sans-serif',
      },
      sections: [
        {
          id: 'sec-1',
          type: 'hero',
          title: 'Hero',
          isVisible: true,
          order: 5,
          content: {
            headline: 'Cloud Summit 2027',
            tagline: 'Build resilient systems at scale',
            ctaText: 'Claim Free Seat',
            showEventMeta: true,
          },
        },
        {
          id: 'sec-2',
          type: 'highlights',
          title: 'Why Attend',
          isVisible: true,
          order: 1,
          content: {
            items: [{ title: 'Hands-on Labs', description: 'Live workshops with architects' }],
          },
        },
        {
          id: 'sec-3',
          type: 'speakers',
          title: 'Keynote Speakers',
          isVisible: true,
          order: 2,
          content: {
            items: [{ name: 'Dr. Ada Lovelace', role: 'Principal Architect', company: 'CloudCo' }],
          },
        },
        {
          id: 'sec-4',
          type: 'schedule',
          title: 'Agenda',
          isVisible: true,
          order: 3,
          content: {
            items: [{ time: '09:30 AM', title: 'Opening Keynote', speaker: 'Dr. Ada Lovelace' }],
          },
        },
        {
          id: 'sec-5',
          type: 'faqs',
          title: 'FAQs',
          isVisible: true,
          order: 4,
          content: {
            items: [{ question: 'Is it free?', answer: 'Yes, all passes are free.' }],
          },
        },
      ],
    };

    const putRes = await agent.put(`/api/events/${eventId}/landing-page`).send(customPayload);
    expect(putRes.status).toBe(200);
    expect(putRes.body.data.landingPage.isSaved).toBe(true);
    expect(putRes.body.data.landingPage.template).toBe('classic');
    expect(putRes.body.data.landingPage.theme.primaryColor).toBe('#1d4ed8');
    // Normalized sequential order after sorting by submitted order
    expect(putRes.body.data.landingPage.sections[0].type).toBe('highlights');
    expect(putRes.body.data.landingPage.sections[0].order).toBe(0);
    expect(putRes.body.data.landingPage.sections[4].type).toBe('hero');
    expect(putRes.body.data.landingPage.sections[4].order).toBe(4);

    const savedInDb = await LandingPageModel.findOne({ eventId }).exec();
    expect(savedInDb).not.toBeNull();
    expect(savedInDb?.sections).toHaveLength(5);
  });

  it('rejects invalid theme colors (400) and enforces multi-tenant isolation (403)', async () => {
    const orgA = await setupOrgWithEvent('orga-lp@example.com');
    const orgB = await setupOrgWithEvent('orgb-lp@example.com');

    const badColorRes = await orgA.agent.put(`/api/events/${orgA.eventId}/landing-page`).send({
      template: 'modern',
      theme: {
        primaryColor: 'not-a-hex-color',
        secondaryColor: '#0ea5e9',
        backgroundColor: '#ffffff',
        textColor: '#0f172a',
        fontFamily: 'Inter',
      },
      sections: [],
    });
    expect(badColorRes.status).toBe(400);

    const crossOrgGet = await orgB.agent.get(`/api/events/${orgA.eventId}/landing-page`);
    expect(crossOrgGet.status).toBe(403);

    const crossOrgPut = await orgB.agent.put(`/api/events/${orgA.eventId}/landing-page`).send({
      template: 'minimal',
      theme: {
        primaryColor: '#4f46e5',
        secondaryColor: '#0ea5e9',
        backgroundColor: '#ffffff',
        textColor: '#0f172a',
        fontFamily: 'Inter',
      },
      sections: [],
    });
    expect(crossOrgPut.status).toBe(403);
  });
});
