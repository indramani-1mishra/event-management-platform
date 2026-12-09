import { model, Schema, Types, type HydratedDocument } from 'mongoose';

export type LandingPageTemplate = 'modern' | 'classic' | 'minimal';

export type LandingPageSectionType =
  | 'hero'
  | 'about'
  | 'highlights'
  | 'schedule'
  | 'speakers'
  | 'sponsors'
  | 'venue'
  | 'faqs'
  | 'contact';

export interface ILandingPageTheme {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
}

export interface ILandingPageSection {
  id: string;
  type: LandingPageSectionType;
  title: string;
  subtitle?: string;
  isVisible: boolean;
  order: number;
  content: Record<string, unknown>;
}

export interface ILandingPage {
  eventId: Types.ObjectId;
  template: LandingPageTemplate;
  theme: ILandingPageTheme;
  sections: ILandingPageSection[];
  createdAt: Date;
  updatedAt: Date;
}

export type LandingPageDocument = HydratedDocument<ILandingPage>;

const HEX_COLOR_REGEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const themeSchema = new Schema<ILandingPageTheme>(
  {
    primaryColor: {
      type: String,
      default: '#4f46e5',
      match: [HEX_COLOR_REGEX, 'Primary color must be a valid hex color'],
    },
    secondaryColor: {
      type: String,
      default: '#0ea5e9',
      match: [HEX_COLOR_REGEX, 'Secondary color must be a valid hex color'],
    },
    backgroundColor: {
      type: String,
      default: '#ffffff',
      match: [HEX_COLOR_REGEX, 'Background color must be a valid hex color'],
    },
    textColor: {
      type: String,
      default: '#0f172a',
      match: [HEX_COLOR_REGEX, 'Text color must be a valid hex color'],
    },
    fontFamily: {
      type: String,
      default: 'Inter, system-ui, sans-serif',
      trim: true,
      maxlength: 100,
    },
  },
  { _id: false }
);

const sectionSchema = new Schema<ILandingPageSection>(
  {
    id: {
      type: String,
      required: [true, 'Section id is required'],
      trim: true,
    },
    type: {
      type: String,
      enum: {
        values: [
          'hero',
          'about',
          'highlights',
          'schedule',
          'speakers',
          'sponsors',
          'venue',
          'faqs',
          'contact',
        ],
        message: 'Unsupported landing page section type',
      },
      required: [true, 'Section type is required'],
    },
    title: {
      type: String,
      required: [true, 'Section title is required'],
      trim: true,
      maxlength: 150,
    },
    subtitle: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    isVisible: {
      type: Boolean,
      default: true,
    },
    order: {
      type: Number,
      required: [true, 'Section order is required'],
      min: 0,
    },
    content: {
      type: Schema.Types.Mixed,
      default: {},
    },
  },
  { _id: false }
);

const landingPageSchema = new Schema<ILandingPage>(
  {
    eventId: {
      type: Schema.Types.ObjectId,
      ref: 'Event',
      required: [true, 'Event ID is required'],
    },
    template: {
      type: String,
      enum: {
        values: ['modern', 'classic', 'minimal'],
        message: 'Template must be modern, classic, or minimal',
      },
      default: 'modern',
    },
    theme: {
      type: themeSchema,
      default: () => ({}),
    },
    sections: {
      type: [sectionSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

landingPageSchema.index({ eventId: 1 }, { unique: true });

export const LandingPageModel = model<ILandingPage>('LandingPage', landingPageSchema);
