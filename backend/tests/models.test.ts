import { Types } from 'mongoose';
import {
  EventModel,
  LandingPageModel,
  OrganizationModel,
  RegistrationFormModel,
  RegistrationModel,
  TicketCategoryModel,
} from '../src/models';

describe('Mongoose Database Schemas & Validations', () => {
  it('validates Organization defaults, email formatting, and hides password by default', () => {
    const org = new OrganizationModel({
      name: 'Acme Tech',
      email: 'CONTACT@ACME.COM',
      phone: '+91 9876543210',
      password: 'StrongPassword123',
    });

    expect(org.validateSync()).toBeUndefined();
    expect(org.email).toBe('contact@acme.com');
    expect(org.isActive).toBe(true);
    expect(OrganizationModel.schema.path('password').options.select).toBe(false);
  });

  it('rejects invalid Organization email and short password', () => {
    const org = new OrganizationModel({
      name: 'A',
      email: 'not-an-email',
      phone: '123',
      password: 'short',
    });

    const error = org.validateSync();
    expect(error).toBeDefined();
    expect(error?.errors.name).toBeDefined();
    expect(error?.errors.email).toBeDefined();
    expect(error?.errors.phone).toBeDefined();
    expect(error?.errors.password).toBeDefined();
  });

  it('validates Event schema defaults, slug format, and locationType enum', () => {
    const validEvent = new EventModel({
      organizationId: new Types.ObjectId(),
      name: 'TechFest 2027',
      slug: 'techfest-2027',
      description: 'Annual student and developer technology festival.',
      category: 'Technology',
      eventDate: new Date('2027-02-15T09:00:00Z'),
      startTime: '09:00',
      endTime: '17:00',
      locationType: 'offline',
      venue: { name: 'Main Auditorium', city: 'Pune' },
      organizerDetails: { name: 'Acme Tech' },
      contactInformation: { email: 'events@acme.com' },
    });

    expect(validEvent.validateSync()).toBeUndefined();
    expect(validEvent.status).toBe('draft');
    expect(validEvent.isRegistrationClosed).toBe(false);

    const invalidEvent = new EventModel({
      organizationId: new Types.ObjectId(),
      name: 'TechFest',
      slug: 'Invalid Slug!',
      description: 'Annual student and developer technology festival.',
      category: 'Technology',
      eventDate: new Date(),
      startTime: '09:00',
      endTime: '17:00',
      locationType: 'hybrid',
      organizerDetails: { name: 'Acme Tech' },
      contactInformation: { email: 'events@acme.com' },
    });

    const err = invalidEvent.validateSync();
    expect(err?.errors.slug).toBeDefined();
    expect(err?.errors.locationType).toBeDefined();
  });

  it('validates LandingPage theme defaults and embedded sections', () => {
    const landingPage = new LandingPageModel({
      eventId: new Types.ObjectId(),
      sections: [
        {
          id: 'sec-hero',
          type: 'hero',
          title: 'Welcome to TechFest 2027',
          order: 0,
          isVisible: true,
          content: { ctaText: 'Register Now' },
        },
      ],
    });

    expect(landingPage.validateSync()).toBeUndefined();
    expect(landingPage.template).toBe('modern');
    expect(landingPage.theme.primaryColor).toBe('#4f46e5');
    expect(landingPage.sections).toHaveLength(1);
  });

  it('requires options on dropdown and radio fields in RegistrationForm', () => {
    const invalidForm = new RegistrationFormModel({
      eventId: new Types.ObjectId(),
      fields: [
        {
          id: 'f1',
          name: 'tshirtSize',
          label: 'T-Shirt Size',
          type: 'dropdown',
          required: true,
          options: [],
          order: 0,
        },
      ],
    });

    const err = invalidForm.validateSync();
    expect(err?.errors['fields.0.options']).toBeDefined();

    const validForm = new RegistrationFormModel({
      eventId: new Types.ObjectId(),
      fields: [
        {
          id: 'f1',
          name: 'tshirtSize',
          label: 'T-Shirt Size',
          type: 'dropdown',
          required: true,
          options: ['S', 'M', 'L'],
          order: 0,
        },
      ],
    });

    expect(validForm.validateSync()).toBeUndefined();
  });

  it('validates TicketCategory date window and quantity', () => {
    const invalidTicket = new TicketCategoryModel({
      eventId: new Types.ObjectId(),
      name: 'General Pass',
      quantity: 100,
      registrationStart: new Date('2027-02-10T00:00:00Z'),
      registrationEnd: new Date('2027-02-01T00:00:00Z'),
    });

    const err = invalidTicket.validateSync();
    expect(err?.errors.registrationEnd).toBeDefined();

    const validTicket = new TicketCategoryModel({
      eventId: new Types.ObjectId(),
      name: 'General Pass',
      quantity: 100,
      registrationStart: new Date('2027-01-01T00:00:00Z'),
      registrationEnd: new Date('2027-02-01T00:00:00Z'),
    });

    expect(validTicket.validateSync()).toBeUndefined();
    expect(validTicket.registeredCount).toBe(0);
    expect(validTicket.isActive).toBe(true);
  });

  it('validates Registration defaults and critical indexes across collections', () => {
    const registration = new RegistrationModel({
      eventId: new Types.ObjectId(),
      organizationId: new Types.ObjectId(),
      ticketCategoryId: new Types.ObjectId(),
      registrationId: 'reg-2027-abc123',
      participantName: 'Jane Doe',
      participantEmail: 'JANE@EXAMPLE.COM',
      participantDetails: { fullName: 'Jane Doe', college: 'MIT' },
    });

    expect(registration.validateSync()).toBeUndefined();
    expect(registration.registrationId).toBe('REG-2027-ABC123');
    expect(registration.participantEmail).toBe('jane@example.com');
    expect(registration.status).toBe('confirmed');

    const orgIndexes = OrganizationModel.schema.indexes();
    const eventIndexes = EventModel.schema.indexes();
    const regIndexes = RegistrationModel.schema.indexes();

    expect(orgIndexes.some(([fields, opts]) => fields.email === 1 && opts.unique === true)).toBe(
      true
    );
    expect(eventIndexes.some(([fields, opts]) => fields.slug === 1 && opts.unique === true)).toBe(
      true
    );
    expect(
      regIndexes.some(([fields, opts]) => fields.registrationId === 1 && opts.unique === true)
    ).toBe(true);
  });
});
