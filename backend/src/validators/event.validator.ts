import { z } from 'zod';

const TIME_24H_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

const optionalMediaUrl = z
  .string()
  .trim()
  .refine((val) => val === '' || /^https?:\/\/.+/.test(val) || val.startsWith('/uploads/'), {
    message: 'Must be a valid http(s) URL or uploaded /uploads/ path',
  })
  .optional();

const optionalEmailOrEmpty = z
  .string()
  .trim()
  .toLowerCase()
  .refine((val) => val === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val), {
    message: 'Please provide a valid email address',
  })
  .optional();

const optionalUrlOrEmpty = z
  .string()
  .trim()
  .refine((val) => val === '' || /^https?:\/\/.+/.test(val), {
    message: 'Must be a valid http:// or https:// URL',
  })
  .optional();

const venueSchema = z.object({
  name: z.string().trim().max(150).optional(),
  address: z.string().trim().max(300).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  country: z.string().trim().max(100).optional(),
  meetingLink: optionalUrlOrEmpty,
});

const organizerDetailsSchema = z.object({
  name: z.string().trim().min(1, 'Organizer name is required').max(120),
  email: optionalEmailOrEmpty,
  phone: z.string().trim().max(20).optional(),
  website: optionalUrlOrEmpty,
});

const contactInformationSchema = z.object({
  email: z.string().trim().toLowerCase().email('Valid contact email is required'),
  phone: z.string().trim().max(20).optional(),
});

const baseEventFields = {
  name: z
    .string({ required_error: 'Event name is required' })
    .trim()
    .min(3, 'Event name must be at least 3 characters')
    .max(150, 'Event name cannot exceed 150 characters'),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      'Slug can only contain lowercase letters, numbers, and hyphens'
    )
    .optional(),
  description: z
    .string({ required_error: 'Event description is required' })
    .trim()
    .min(10, 'Event description must be at least 10 characters')
    .max(5000, 'Event description cannot exceed 5000 characters'),
  category: z
    .string({ required_error: 'Category is required' })
    .trim()
    .min(2, 'Category must be at least 2 characters')
    .max(80, 'Category cannot exceed 80 characters'),
  eventDate: z.coerce.date({ required_error: 'Event date is required' }),
  startTime: z
    .string({ required_error: 'Start time is required' })
    .trim()
    .regex(TIME_24H_REGEX, 'Start time must be in HH:MM 24-hour format'),
  endTime: z
    .string({ required_error: 'End time is required' })
    .trim()
    .regex(TIME_24H_REGEX, 'End time must be in HH:MM 24-hour format'),
  locationType: z.enum(['online', 'offline'], {
    required_error: 'Location type must be online or offline',
  }),
  venue: venueSchema.optional(),
  organizerDetails: organizerDetailsSchema,
  contactInformation: contactInformationSchema,
  banner: optionalMediaUrl,
  logo: optionalMediaUrl,
  status: z.enum(['draft', 'published', 'cancelled']).optional(),
  isRegistrationClosed: z.boolean().optional(),
  maxRegistrations: z.number().int().min(1).nullable().optional(),
};

export const createEventSchema = z
  .object(baseEventFields)
  .refine((data) => data.endTime > data.startTime, {
    message: 'End time must be after start time',
    path: ['endTime'],
  });

export const updateEventSchema = z
  .object({
    name: baseEventFields.name.optional(),
    slug: baseEventFields.slug,
    description: baseEventFields.description.optional(),
    category: baseEventFields.category.optional(),
    eventDate: baseEventFields.eventDate.optional(),
    startTime: baseEventFields.startTime.optional(),
    endTime: baseEventFields.endTime.optional(),
    locationType: baseEventFields.locationType.optional(),
    venue: venueSchema.optional(),
    organizerDetails: organizerDetailsSchema.optional(),
    contactInformation: contactInformationSchema.optional(),
    banner: optionalMediaUrl,
    logo: optionalMediaUrl,
    status: baseEventFields.status,
    isRegistrationClosed: baseEventFields.isRegistrationClosed,
    maxRegistrations: baseEventFields.maxRegistrations,
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided to update the event',
  })
  .refine(
    (data) => {
      if (data.startTime && data.endTime) {
        return data.endTime > data.startTime;
      }
      return true;
    },
    {
      message: 'End time must be after start time',
      path: ['endTime'],
    }
  );

export const listEventsQuerySchema = z.object({
  status: z.enum(['draft', 'published', 'cancelled']).optional(),
  search: z.string().trim().max(100).optional(),
});

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
export type ListEventsQuery = z.infer<typeof listEventsQuerySchema>;
