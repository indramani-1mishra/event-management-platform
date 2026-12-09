import { z } from 'zod';

const HEX_COLOR_REGEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

const optionalMediaUrl = z
  .string()
  .trim()
  .refine((val) => val === '' || /^https?:\/\/.+/.test(val) || val.startsWith('/uploads/'), {
    message: 'Must be a valid http(s) URL or uploaded /uploads/ path',
  })
  .optional();

const optionalHttpUrl = z
  .string()
  .trim()
  .refine((val) => val === '' || /^https?:\/\/.+/.test(val), {
    message: 'Must be a valid http:// or https:// URL',
  })
  .optional();

export const landingPageThemeSchema = z.object({
  primaryColor: z.string().regex(HEX_COLOR_REGEX, 'Primary color must be a valid hex color'),
  secondaryColor: z.string().regex(HEX_COLOR_REGEX, 'Secondary color must be a valid hex color'),
  backgroundColor: z.string().regex(HEX_COLOR_REGEX, 'Background color must be a valid hex color'),
  textColor: z.string().regex(HEX_COLOR_REGEX, 'Text color must be a valid hex color'),
  fontFamily: z.string().trim().min(1, 'Font family is required').max(100),
});

const baseSectionFields = {
  id: z.string().trim().min(1, 'Section id is required').max(80),
  title: z.string().trim().min(1, 'Section title is required').max(150),
  subtitle: z.string().trim().max(300).optional(),
  isVisible: z.boolean().default(true),
  order: z.number().int().min(0),
};

const heroSectionSchema = z.object({
  ...baseSectionFields,
  type: z.literal('hero'),
  content: z.object({
    headline: z.string().trim().min(1, 'Hero headline is required').max(200),
    tagline: z.string().trim().max(500).default(''),
    ctaText: z.string().trim().min(1).max(60).default('Register Now'),
    backgroundImage: optionalMediaUrl,
    showEventMeta: z.boolean().default(true),
  }),
});

const aboutSectionSchema = z.object({
  ...baseSectionFields,
  type: z.literal('about'),
  content: z.object({
    body: z.string().trim().min(1, 'About description is required').max(5000),
    imageUrl: optionalMediaUrl,
  }),
});

const highlightsSectionSchema = z.object({
  ...baseSectionFields,
  type: z.literal('highlights'),
  content: z.object({
    items: z
      .array(
        z.object({
          title: z.string().trim().min(1, 'Highlight title is required').max(120),
          description: z.string().trim().max(400).default(''),
        })
      )
      .default([]),
  }),
});

const scheduleSectionSchema = z.object({
  ...baseSectionFields,
  type: z.literal('schedule'),
  content: z.object({
    items: z
      .array(
        z.object({
          time: z.string().trim().min(1, 'Session time is required').max(60),
          title: z.string().trim().min(1, 'Session title is required').max(150),
          speaker: z.string().trim().max(120).optional(),
          description: z.string().trim().max(500).optional(),
        })
      )
      .default([]),
  }),
});

const speakersSectionSchema = z.object({
  ...baseSectionFields,
  type: z.literal('speakers'),
  content: z.object({
    items: z
      .array(
        z.object({
          name: z.string().trim().min(1, 'Speaker name is required').max(120),
          role: z.string().trim().max(120).default(''),
          company: z.string().trim().max(120).optional(),
          bio: z.string().trim().max(500).optional(),
          avatarUrl: optionalMediaUrl,
        })
      )
      .default([]),
  }),
});

const sponsorsSectionSchema = z.object({
  ...baseSectionFields,
  type: z.literal('sponsors'),
  content: z.object({
    items: z
      .array(
        z.object({
          name: z.string().trim().min(1, 'Sponsor name is required').max(120),
          tier: z.string().trim().max(60).default('Partner'),
          logoUrl: optionalMediaUrl,
          websiteUrl: optionalHttpUrl,
        })
      )
      .default([]),
  }),
});

const venueSectionSchema = z.object({
  ...baseSectionFields,
  type: z.literal('venue'),
  content: z.object({
    venueName: z.string().trim().max(150).default(''),
    address: z.string().trim().max(300).default(''),
    city: z.string().trim().max(120).default(''),
    directionsNote: z.string().trim().max(500).optional(),
    meetingLink: optionalHttpUrl,
  }),
});

const faqsSectionSchema = z.object({
  ...baseSectionFields,
  type: z.literal('faqs'),
  content: z.object({
    items: z
      .array(
        z.object({
          question: z.string().trim().min(1, 'Question is required').max(250),
          answer: z.string().trim().min(1, 'Answer is required').max(1000),
        })
      )
      .default([]),
  }),
});

const contactSectionSchema = z.object({
  ...baseSectionFields,
  type: z.literal('contact'),
  content: z.object({
    email: z.string().trim().email('Valid contact email is required'),
    phone: z.string().trim().max(30).optional(),
    supportNote: z.string().trim().max(400).optional(),
  }),
});

export const landingPageSectionSchema = z.discriminatedUnion('type', [
  heroSectionSchema,
  aboutSectionSchema,
  highlightsSectionSchema,
  scheduleSectionSchema,
  speakersSectionSchema,
  sponsorsSectionSchema,
  venueSectionSchema,
  faqsSectionSchema,
  contactSectionSchema,
]);

export const upsertLandingPageSchema = z.object({
  template: z.enum(['modern', 'classic', 'minimal']).default('modern'),
  theme: landingPageThemeSchema,
  sections: z.array(landingPageSectionSchema),
});

export type UpsertLandingPageInput = z.infer<typeof upsertLandingPageSchema>;
export type ValidatedLandingPageSection = z.infer<typeof landingPageSectionSchema>;
