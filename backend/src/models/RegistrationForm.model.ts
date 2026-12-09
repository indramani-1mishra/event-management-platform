import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export type FormFieldType =
  | 'short_text'
  | 'long_text'
  | 'email'
  | 'phone'
  | 'number'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'date';

export interface IFormFieldValidation {
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
}

export interface IFormField {
  id: string;
  name: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  required: boolean;
  options: string[];
  order: number;
  validation?: IFormFieldValidation;
}

export interface IRegistrationForm {
  eventId: Types.ObjectId;
  fields: IFormField[];
  createdAt: Date;
  updatedAt: Date;
}

export type RegistrationFormDocument = HydratedDocument<IRegistrationForm>;

const FIELD_NAME_REGEX = /^[a-zA-Z][a-zA-Z0-9_]*$/;

const fieldValidationSchema = new Schema<IFormFieldValidation>(
  {
    minLength: { type: Number, min: 0 },
    maxLength: { type: Number, min: 1 },
    min: { type: Number },
    max: { type: Number },
  },
  { _id: false }
);

const formFieldSchema = new Schema<IFormField>(
  {
    id: {
      type: String,
      required: [true, 'Field id is required'],
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Field key name is required'],
      trim: true,
      match: [
        FIELD_NAME_REGEX,
        'Field name must start with a letter and use letters, numbers, or _',
      ],
    },
    label: {
      type: String,
      required: [true, 'Field label is required'],
      trim: true,
      maxlength: 120,
    },
    type: {
      type: String,
      enum: {
        values: [
          'short_text',
          'long_text',
          'email',
          'phone',
          'number',
          'dropdown',
          'radio',
          'checkbox',
          'date',
        ],
        message: 'Unsupported registration form field type',
      },
      required: [true, 'Field type is required'],
    },
    placeholder: {
      type: String,
      trim: true,
      maxlength: 150,
    },
    required: {
      type: Boolean,
      default: false,
    },
    options: {
      type: [String],
      default: [],
      validate: {
        validator(this: IFormField, value: string[]): boolean {
          if (this.type === 'dropdown' || this.type === 'radio') {
            return Array.isArray(value) && value.length > 0;
          }
          return true;
        },
        message: 'Dropdown and radio fields must include at least one option',
      },
    },
    order: {
      type: Number,
      required: [true, 'Field order is required'],
      min: 0,
    },
    validation: {
      type: fieldValidationSchema,
    },
  },
  { _id: false }
);

const registrationFormSchema = new Schema<IRegistrationForm>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event ID is required'],
    },
    fields: {
      type: [formFieldSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

registrationFormSchema.index({ eventId: 1 }, { unique: true });

export const RegistrationFormModel = model<IRegistrationForm>(
  'RegistrationForm',
  registrationFormSchema
);
