import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export type RegistrationStatus = 'confirmed' | 'cancelled';

export type ParticipantFieldValue = string | number | boolean | string[];

export interface IRegistration {
  eventId: Types.ObjectId;
  organizationId: Types.ObjectId;
  ticketCategoryId: Types.ObjectId;
  registrationId: string;
  participantName: string;
  participantEmail?: string;
  participantPhone?: string;
  participantDetails: Record<string, ParticipantFieldValue>;
  status: RegistrationStatus;
  createdAt: Date;
  updatedAt: Date;
}

export type RegistrationDocument = HydratedDocument<IRegistration>;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const registrationSchema = new Schema<IRegistration>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event ID is required'],
    },
    organizationId: {
      type: Schema.Types.ObjectId,
      ref: 'Organization',
      required: [true, 'Organization ID is required'],
    },
    ticketCategoryId: {
      type: Schema.Types.ObjectId,
      ref: 'TicketCategory',
      required: [true, 'Ticket category ID is required'],
    },
    registrationId: {
      type: String,
      required: [true, 'Registration ID is required'],
      trim: true,
      uppercase: true,
    },
    participantName: {
      type: String,
      trim: true,
      default: '',
      maxlength: [150, 'Participant name cannot exceed 150 characters'],
    },
    participantEmail: {
      type: String,
      trim: true,
      lowercase: true,
      match: [EMAIL_REGEX, 'Invalid participant email address'],
    },
    participantPhone: {
      type: String,
      trim: true,
      default: '',
      maxlength: [30, 'Participant phone cannot exceed 30 characters'],
    },
    participantDetails: {
      type: Schema.Types.Mixed,
      required: [true, 'Participant details are required'],
      default: {},
    },
    status: {
      type: String,
      enum: {
        values: ['confirmed', 'cancelled'],
        message: 'Status must be confirmed or cancelled',
      },
      default: 'confirmed',
    },
  },
  {
    timestamps: true,
  }
);

registrationSchema.index({ registrationId: 1 }, { unique: true });
registrationSchema.index({ organizationId: 1, createdAt: -1 });
registrationSchema.index({ eventId: 1, ticketCategoryId: 1 });
registrationSchema.index({ eventId: 1, createdAt: -1 });
registrationSchema.index(
  { eventId: 1, participantEmail: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: 'confirmed',
      participantEmail: { $type: 'string' },
    },
  }
);

export const RegistrationModel = model<IRegistration>('Registration', registrationSchema);
