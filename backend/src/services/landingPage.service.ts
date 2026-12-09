import type { EventDocument } from '../models/Event.model';
import type {
  ILandingPageSection,
  ILandingPageTheme,
  LandingPageDocument,
  LandingPageTemplate,
} from '../models/LandingPage.model';
import { LandingPageRepository } from '../repositories/landingPage.repository';
import type { UpsertLandingPageInput } from '../validators/landingPage.validator';

export interface LandingPageDto {
  id: string | null;
  eventId: string;
  template: LandingPageTemplate;
  theme: ILandingPageTheme;
  sections: ILandingPageSection[];
  isSaved: boolean;
  updatedAt: Date | null;
}

const DEFAULT_THEME: ILandingPageTheme = {
  primaryColor: '#4f46e5',
  secondaryColor: '#0ea5e9',
  backgroundColor: '#ffffff',
  textColor: '#0f172a',
  fontFamily: 'Inter, system-ui, sans-serif',
};

function buildStarterSections(event: EventDocument): ILandingPageSection[] {
  const locationSummary =
    event.locationType === 'online'
      ? 'Online Event'
      : [event.venue?.name, event.venue?.city].filter(Boolean).join(', ') || 'In-Person Event';

  return [
    {
      id: 'section-hero',
      type: 'hero',
      title: 'Hero',
      subtitle: event.category,
      isVisible: true,
      order: 0,
      content: {
        headline: event.name,
        tagline: `${event.category} • ${locationSummary}`,
        ctaText: 'Register Now',
        backgroundImage: event.banner ?? '',
        showEventMeta: true,
      },
    },
    {
      id: 'section-about',
      type: 'about',
      title: 'About the Event',
      subtitle: 'What to expect',
      isVisible: true,
      order: 1,
      content: {
        body: event.description,
        imageUrl: '',
      },
    },
    {
      id: 'section-venue',
      type: 'venue',
      title: 'Venue Details',
      subtitle: event.locationType === 'online' ? 'Join remotely' : 'Where to find us',
      isVisible: true,
      order: 2,
      content: {
        venueName: event.venue?.name ?? '',
        address: event.venue?.address ?? '',
        city: [event.venue?.city, event.venue?.state, event.venue?.country]
          .filter(Boolean)
          .join(', '),
        directionsNote: '',
        meetingLink: event.venue?.meetingLink ?? '',
      },
    },
    {
      id: 'section-contact',
      type: 'contact',
      title: 'Contact Information',
      subtitle: 'Questions? Reach out to the organizers',
      isVisible: true,
      order: 3,
      content: {
        email: event.contactInformation.email,
        phone: event.contactInformation.phone ?? '',
        supportNote: `Organized by ${event.organizerDetails.name}`,
      },
    },
  ];
}

function toLandingPageDto(doc: LandingPageDocument): LandingPageDto {
  const sortedSections = [...doc.sections].sort((a, b) => a.order - b.order);
  return {
    id: doc._id.toString(),
    eventId: doc.eventId.toString(),
    template: doc.template,
    theme: doc.theme,
    sections: sortedSections,
    isSaved: true,
    updatedAt: doc.updatedAt,
  };
}

export class LandingPageService {
  constructor(private readonly landingPageRepo: LandingPageRepository) {}

  async getLandingPage(event: EventDocument): Promise<LandingPageDto> {
    const existing = await this.landingPageRepo.findByEventId(event._id.toString());
    if (existing) {
      return toLandingPageDto(existing);
    }

    return {
      id: null,
      eventId: event._id.toString(),
      template: 'modern',
      theme: { ...DEFAULT_THEME },
      sections: buildStarterSections(event),
      isSaved: false,
      updatedAt: null,
    };
  }

  async saveLandingPage(eventId: string, input: UpsertLandingPageInput): Promise<LandingPageDto> {
    const normalizedSections: ILandingPageSection[] = [...input.sections]
      .sort((a, b) => a.order - b.order)
      .map((section, index) => ({
        id: section.id,
        type: section.type,
        title: section.title,
        subtitle: section.subtitle,
        isVisible: section.isVisible,
        order: index,
        content: section.content as Record<string, unknown>,
      }));

    const saved = await this.landingPageRepo.upsertByEventId(eventId, {
      template: input.template,
      theme: input.theme,
      sections: normalizedSections,
    });

    return toLandingPageDto(saved);
  }
}
