import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export type EventLocationType = 'online' | 'offline';
export type EventStatus = 'draft' | 'published' | 'cancelled';

export interface IEventVenue {
  name?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  meetingLink?: string;
}

export interface IEventOrganizerDetails {
  name: string;
  email?: string;
  phone?: string;
  website?: string;
}

export interface IEventContactInformation {
  email: string;
  phone?: string;
}

export interface IEvent {
  organizationId: Types.ObjectId;
  name: string;
  slug: string;
  description: string;
  category: string;
  eventDate: Date;
  startTime: string;
  endTime: string;
  locationType: EventLocationType;
  venue: IEventVenue;
  organizerDetails: IEventOrganizerDetails;
  contactInformation: IEventContactInformation;
  banner?: string;
  logo?: string;
  status: EventStatus;
  isRegistrationClosed: boolean;
  maxRegistrations?: number | null;
  registeredCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export type EventDocument = HydratedDocument<IEvent>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const venueSchema = new Schema<IEventVenue>(
  {
    name: { type: String, trim: true, maxlength: 150 },
    address: { type: String, trim: true, maxlength: 300 },
    city: { type: String, trim: true, maxlength: 100 },
    state: { type: String, trim: true, maxlength: 100 },
    country: { type: String, trim: true, maxlength: 100 },
    meetingLink: { type: String, trim: true, maxlength: 500 },
  },
  { _id: false }
);

const organizerDetailsSchema = new Schema<IEventOrganizerDetails>(
  {
    name: {
      type: String,
      required: [true, 'Organizer name is required'],
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, 'Invalid organizer email'],
    },
    phone: { type: String, trim: true, maxlength: 20 },
    website: { type: String, trim: true, maxlength: 300 },
  },
  { _id: false }
);

const contactInformationSchema = new Schema<IEventContactInformation>(
  {
    email: {
      type: String,
      required: [true, 'Contact email is required'],
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, 'Invalid contact email'],
    },
    phone: { type: String, trim: true, maxlength: 20 },
  },
  { _id: false }
);

const eventSchema = new Schema<IEvent>(
  {
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization ID is required'],
    },
    name: {
      type: String,
      required: [true, 'Event name is required'],
      trim: true,
      minlength: [3, 'Event name must be at least 3 characters'],
      maxlength: [150, 'Event name cannot exceed 150 characters'],
    },
    slug: {
      type: String,
      required: [true, 'Event slug is required'],
      trim: true,
      lowercase: true,
      match: [SLUG_REGEX, 'Slug must contain only lowercase letters, numbers, and hyphens'],
    },
    description: {
      type: String,
      required: [true, 'Event description is required'],
      trim: true,
      minlength: [10, 'Event description must be at least 10 characters'],
      maxlength: [5000, 'Event description cannot exceed 5000 characters'],
    },
    category: {
      type: String,
      required: [true, 'Event category is required'],
      trim: true,
      maxlength: [80, 'Category cannot exceed 80 characters'],
    },
    eventDate: {
      type: Date,
      required: [true, 'Event date is required'],
    },
    startTime: {
      type: String,
      required: [true, 'Start time is required'],
      trim: true,
    },
    endTime: {
      type: String,
      required: [true, 'End time is required'],
      trim: true,
    },
    locationType: {
      type: String,
      enum: {
        values: ['online', 'offline'],
        message: 'Location type must be either online or offline',
      },
      required: [true, 'Location type is required'],
    },
    venue: {
      type: venueSchema,
      default: () => ({}),
    },
    organizerDetails: {
      type: organizerDetailsSchema,
      required: [true, 'Organizer details are required'],
    },
    contactInformation: {
      type: contactInformationSchema,
      required: [true, 'Contact information is required'],
    },
    banner: {
      type: String,
      trim: true,
      default: '',
    },
    logo: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: {
        values: ['draft', 'published', 'cancelled'],
        message: 'Status must be draft, published, or cancelled',
      },
      default: 'draft',
    },
    isRegistrationClosed: {
      type: Boolean,
      default: false,
    },
    maxRegistrations: {
      type: Number,
      min: [1, 'Maximum registrations must be at least 1'],
      default: null,
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: [0, 'Registered count cannot be negative'],
    },
  },
  {
    timestamps: true,
  }
);

eventSchema.index({ slug: 1 }, { unique: true });
eventSchema.index({ organizationId: 1, status: 1, eventDate: 1 });
eventSchema.index({ organizationId: 1, createdAt: -1 });

export const EventModel = model<IEvent>('Event', eventSchema);
