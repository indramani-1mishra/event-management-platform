import type { EventItem } from './event';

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

export interface LandingPageTheme {
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  fontFamily: string;
}

interface BaseSection {
  id: string;
  title: string;
  subtitle?: string;
  isVisible: boolean;
  order: number;
}

export interface HeroSectionData extends BaseSection {
  type: 'hero';
  content: {
    headline: string;
    tagline: string;
    ctaText: string;
    backgroundImage?: string;
    showEventMeta: boolean;
  };
}

export interface AboutSectionData extends BaseSection {
  type: 'about';
  content: {
    body: string;
    imageUrl?: string;
  };
}

export interface HighlightsSectionData extends BaseSection {
  type: 'highlights';
  content: {
    items: Array<{ title: string; description: string }>;
  };
}

export interface ScheduleSectionData extends BaseSection {
  type: 'schedule';
  content: {
    items: Array<{ time: string; title: string; speaker?: string; description?: string }>;
  };
}

export interface SpeakersSectionData extends BaseSection {
  type: 'speakers';
  content: {
    items: Array<{
      name: string;
      role: string;
      company?: string;
      bio?: string;
      avatarUrl?: string;
    }>;
  };
}

export interface SponsorsSectionData extends BaseSection {
  type: 'sponsors';
  content: {
    items: Array<{ name: string; tier: string; logoUrl?: string; websiteUrl?: string }>;
  };
}

export interface VenueSectionData extends BaseSection {
  type: 'venue';
  content: {
    venueName: string;
    address: string;
    city: string;
    directionsNote?: string;
    meetingLink?: string;
  };
}

export interface FaqsSectionData extends BaseSection {
  type: 'faqs';
  content: {
    items: Array<{ question: string; answer: string }>;
  };
}

export interface ContactSectionData extends BaseSection {
  type: 'contact';
  content: {
    email: string;
    phone?: string;
    supportNote?: string;
  };
}

export type LandingPageSection =
  | HeroSectionData
  | AboutSectionData
  | HighlightsSectionData
  | ScheduleSectionData
  | SpeakersSectionData
  | SponsorsSectionData
  | VenueSectionData
  | FaqsSectionData
  | ContactSectionData;

export interface LandingPageConfig {
  id: string | null;
  eventId: string;
  template: LandingPageTemplate;
  theme: LandingPageTheme;
  sections: LandingPageSection[];
  isSaved: boolean;
  updatedAt: string | null;
}

export interface SaveLandingPagePayload {
  template: LandingPageTemplate;
  theme: LandingPageTheme;
  sections: LandingPageSection[];
}

export const SECTION_TYPE_LABELS: Record<LandingPageSectionType, string> = {
  hero: 'Hero Banner',
  about: 'About Event',
  highlights: 'Highlights',
  schedule: 'Event Schedule',
  speakers: 'Speakers / Guests',
  sponsors: 'Sponsors',
  venue: 'Venue Details',
  faqs: 'FAQs',
  contact: 'Contact Information',
};

export function createSectionTemplate(
  type: LandingPageSectionType,
  order: number,
  event?: EventItem
): LandingPageSection {
  const id = `sec-${type}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  switch (type) {
    case 'hero':
      return {
        id,
        type: 'hero',
        title: 'Hero',
        subtitle: event?.category ?? 'Featured Event',
        isVisible: true,
        order,
        content: {
          headline: event?.name ?? 'Your Event Title',
          tagline: event?.description.slice(0, 140) ?? 'Join us for an unforgettable experience.',
          ctaText: 'Register Now',
          backgroundImage: event?.banner ?? '',
          showEventMeta: true,
        },
      };
    case 'about':
      return {
        id,
        type: 'about',
        title: 'About the Event',
        subtitle: 'Overview & purpose',
        isVisible: true,
        order,
        content: {
          body: event?.description ?? 'Share what makes this event special.',
          imageUrl: '',
        },
      };
    case 'highlights':
      return {
        id,
        type: 'highlights',
        title: 'Event Highlights',
        subtitle: 'Why you should attend',
        isVisible: true,
        order,
        content: {
          items: [
            { title: 'Interactive Sessions', description: 'Learn directly from practitioners.' },
            { title: 'Networking', description: 'Connect with peers and industry leaders.' },
          ],
        },
      };
    case 'schedule':
      return {
        id,
        type: 'schedule',
        title: 'Event Schedule',
        subtitle: 'Agenda & timings',
        isVisible: true,
        order,
        content: {
          items: [
            {
              time: event?.startTime ?? '09:00',
              title: 'Opening Welcome & Keynote',
              speaker: event?.organizerDetails.name ?? '',
              description: 'Kickoff session and event overview.',
            },
          ],
        },
      };
    case 'speakers':
      return {
        id,
        type: 'speakers',
        title: 'Speakers & Guests',
        subtitle: 'Meet our featured speakers',
        isVisible: true,
        order,
        content: {
          items: [
            {
              name: 'Guest Speaker',
              role: 'Keynote Speaker',
              company: '',
              bio: '',
              avatarUrl: '',
            },
          ],
        },
      };
    case 'sponsors':
      return {
        id,
        type: 'sponsors',
        title: 'Sponsors & Partners',
        subtitle: 'Supported by',
        isVisible: true,
        order,
        content: {
          items: [
            { name: 'Partner Organization', tier: 'Gold Sponsor', logoUrl: '', websiteUrl: '' },
          ],
        },
      };
    case 'venue':
      return {
        id,
        type: 'venue',
        title: 'Venue Details',
        subtitle: event?.locationType === 'online' ? 'Online Access' : 'Location & Directions',
        isVisible: true,
        order,
        content: {
          venueName: event?.venue.name ?? '',
          address: event?.venue.address ?? '',
          city: [event?.venue.city, event?.venue.state, event?.venue.country]
            .filter(Boolean)
            .join(', '),
          directionsNote: '',
          meetingLink: event?.venue.meetingLink ?? '',
        },
      };
    case 'faqs':
      return {
        id,
        type: 'faqs',
        title: 'Frequently Asked Questions',
        subtitle: 'Helpful details for attendees',
        isVisible: true,
        order,
        content: {
          items: [
            {
              question: 'How do I register for this event?',
              answer: 'Select a ticket category below and submit the registration form.',
            },
          ],
        },
      };
    case 'contact':
      return {
        id,
        type: 'contact',
        title: 'Contact Information',
        subtitle: 'Reach out to the organizing team',
        isVisible: true,
        order,
        content: {
          email: event?.contactInformation.email ?? 'events@example.com',
          phone: event?.contactInformation.phone ?? '',
          supportNote: '',
        },
      };
  }
}
