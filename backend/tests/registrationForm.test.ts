import request from 'supertest';
import { createApp } from '../src/app';
import type { IFormField } from '../src/models/RegistrationForm.model';
import { validateDynamicSubmission } from '../src/utils/dynamicFormValidator';
import { clearTestDatabase, closeTestDatabase, connectTestDatabase } from './helpers/testDb';

jest.setTimeout(40000);

const app = createApp();

describe('Dynamic Registration Form Builder APIs & Validation', () => {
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
      name: 'Form Org',
      email,
      phone: '+91 9876543210',
      password: 'Password123',
    });

    const eventRes = await agent.post('/api/events').send({
      name: 'Hackathon 2027',
      description: '48-hour nationwide student hackathon.',
      category: 'Hackathon',
      eventDate: '2027-05-01T09:00:00.000Z',
      startTime: '09:00',
      endTime: '18:00',
      locationType: 'offline',
      venue: { name: 'Innovation Hub', city: 'Pune' },
      organizerDetails: { name: 'Form Org' },
      contactInformation: { email: 'forms@example.com' },
    });

    return {
      agent,
      eventId: eventRes.body.data.event.id as string,
    };
  }

  it('GET /api/events/:eventId/form returns default starter fields before first save', async () => {
    const { agent, eventId } = await setupOrgWithEvent('form-starter@example.com');

    const res = await agent.get(`/api/events/${eventId}/form`);
    expect(res.status).toBe(200);
    expect(res.body.data.form.isSaved).toBe(false);
    expect(res.body.data.form.fields.map((f: IFormField) => f.name)).toEqual([
      'fullName',
      'email',
      'phone',
    ]);
  });

  it('PUT /api/events/:eventId/form saves all 9 field types in MongoDB and preserves order', async () => {
    const { agent, eventId } = await setupOrgWithEvent('form-save@example.com');

    const allNineFields: IFormField[] = [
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
        name: 'bio',
        label: 'About Yourself',
        type: 'long_text',
        required: false,
        options: [],
        order: 1,
      },
      {
        id: 'f3',
        name: 'email',
        label: 'Email',
        type: 'email',
        required: true,
        options: [],
        order: 2,
      },
      {
        id: 'f4',
        name: 'phone',
        label: 'Phone',
        type: 'phone',
        required: true,
        options: [],
        order: 3,
      },
      {
        id: 'f5',
        name: 'age',
        label: 'Age',
        type: 'number',
        required: true,
        options: [],
        order: 4,
        validation: { min: 16, max: 99 },
      },
      {
        id: 'f6',
        name: 'track',
        label: 'Track',
        type: 'dropdown',
        required: true,
        options: ['AI/ML', 'Web3'],
        order: 5,
      },
      {
        id: 'f7',
        name: 'tshirtSize',
        label: 'T-Shirt Size',
        type: 'radio',
        required: true,
        options: ['S', 'M', 'L'],
        order: 6,
      },
      {
        id: 'f8',
        name: 'skills',
        label: 'Skills',
        type: 'checkbox',
        required: false,
        options: ['React', 'Node.js'],
        order: 7,
      },
      {
        id: 'f9',
        name: 'dob',
        label: 'Date of Birth',
        type: 'date',
        required: false,
        options: [],
        order: 8,
      },
    ];

    const putRes = await agent.put(`/api/events/${eventId}/form`).send({ fields: allNineFields });
    expect(putRes.status).toBe(200);
    expect(putRes.body.data.form.isSaved).toBe(true);
    expect(putRes.body.data.form.fields).toHaveLength(9);

    const getRes = await agent.get(`/api/events/${eventId}/form`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.data.form.fields).toHaveLength(9);
    expect(getRes.body.data.form.fields[5].options).toEqual(['AI/ML', 'Web3']);
  });

  it('rejects malicious field names, duplicates, unsupported types, and cross-org access', async () => {
    const orgA = await setupOrgWithEvent('orga-form@example.com');
    const orgB = await setupOrgWithEvent('orgb-form@example.com');

    const prototypePollutionAttempt = await orgA.agent
      .put(`/api/events/${orgA.eventId}/form`)
      .send({
        fields: [
          {
            id: 'f1',
            name: '__proto__',
            label: 'Malicious',
            type: 'short_text',
            required: true,
            options: [],
            order: 0,
          },
        ],
      });
    expect(prototypePollutionAttempt.status).toBe(400);

    const duplicateKeysAttempt = await orgA.agent.put(`/api/events/${orgA.eventId}/form`).send({
      fields: [
        {
          id: 'f1',
          name: 'email',
          label: 'Email 1',
          type: 'email',
          required: true,
          options: [],
          order: 0,
        },
        {
          id: 'f2',
          name: 'Email',
          label: 'Email 2',
          type: 'email',
          required: false,
          options: [],
          order: 1,
        },
      ],
    });
    expect(duplicateKeysAttempt.status).toBe(400);

    const emptyDropdownAttempt = await orgA.agent.put(`/api/events/${orgA.eventId}/form`).send({
      fields: [
        {
          id: 'f1',
          name: 'role',
          label: 'Role',
          type: 'dropdown',
          required: true,
          options: [],
          order: 0,
        },
      ],
    });
    expect(emptyDropdownAttempt.status).toBe(400);

    const crossOrgAttempt = await orgB.agent
      .put(`/api/events/${orgA.eventId}/form`)
      .send({ fields: [] });
    expect(crossOrgAttempt.status).toBe(403);
  });

  it('validateDynamicSubmission validates participant input against form schema and strips unknown keys', () => {
    const fields: IFormField[] = [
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
        name: 'age',
        label: 'Age',
        type: 'number',
        required: true,
        options: [],
        order: 3,
        validation: { min: 18, max: 60 },
      },
      {
        id: 'f5',
        name: 'track',
        label: 'Track',
        type: 'dropdown',
        required: true,
        options: ['Cloud', 'AI'],
        order: 4,
      },
      {
        id: 'f6',
        name: 'agree',
        label: 'Accept Terms',
        type: 'checkbox',
        required: true,
        options: [],
        order: 5,
      },
    ];

    const valid = validateDynamicSubmission(fields, {
      fullName: 'Priya Sharma',
      email: 'PRIYA@EXAMPLE.COM',
      phone: '+91 9876543210',
      age: 22,
      track: 'AI',
      agree: true,
      injectedAdminFlag: true,
    });

    expect(valid.participantName).toBe('Priya Sharma');
    expect(valid.participantEmail).toBe('priya@example.com');
    expect(valid.participantPhone).toBe('+91 9876543210');
    expect(valid.participantDetails.injectedAdminFlag).toBeUndefined();

    expect(() =>
      validateDynamicSubmission(fields, {
        fullName: '',
        email: 'bad-email',
        phone: '12',
        age: 10,
        track: 'Unknown',
        agree: false,
      })
    ).toThrow('Registration form validation failed');
  });
});
