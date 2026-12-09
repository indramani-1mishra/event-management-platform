import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export interface ITicketCategory {
  eventId: Types.ObjectId;
  name: string;
  description?: string;
  quantity: number;
  registeredCount: number;
  registrationStart: Date;
  registrationEnd: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export type TicketCategoryDocument = HydratedDocument<ITicketCategory>;

const ticketCategorySchema = new Schema<ITicketCategory>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event ID is required'],
    },
    name: {
      type: String,
      required: [true, 'Ticket category name is required'],
      trim: true,
      minlength: [2, 'Ticket category name must be at least 2 characters'],
      maxlength: [100, 'Ticket category name cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    quantity: {
      type: Number,
      required: [true, 'Ticket quantity is required'],
      min: [1, 'Quantity must be at least 1'],
      validate: {
        validator: Number.isInteger,
        message: 'Ticket quantity must be a whole number',
      },
    },
    registeredCount: {
      type: Number,
      default: 0,
      min: [0, 'Registered count cannot be negative'],
    },
    registrationStart: {
      type: Date,
      required: [true, 'Registration start date is required'],
    },
    registrationEnd: {
      type: Date,
      required: [true, 'Registration end date is required'],
      validate: {
        validator(this: ITicketCategory, endDate: Date): boolean {
          if (!this.registrationStart || !endDate) {
            return true;
          }
          return endDate.getTime() > this.registrationStart.getTime();
        },
        message: 'Registration end date must be after registration start date',
      },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

ticketCategorySchema.index({ eventId: 1, isActive: 1 });
ticketCategorySchema.index({ eventId: 1, name: 1 }, { unique: true });

export const TicketCategoryModel = model<ITicketCategory>('TicketCategory', ticketCategorySchema);
