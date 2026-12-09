import { Globe, MapPin } from 'lucide-react';
import type { EventItem } from '../../types/event';
import type { LandingPageTheme, VenueSectionData } from '../../types/landingPage';
import { FadeInSection } from '../ui/MotionPrimitives';

interface VenueSectionProps {
  section: VenueSectionData;
  event: EventItem;
  theme: LandingPageTheme;
}

export function VenueSection({ section, event, theme }: VenueSectionProps) {
  const { venueName, address, city, directionsNote, meetingLink } = section.content;

  return (
    <section className="px-6 py-14 sm:px-10">
      <FadeInSection className="mx-auto max-w-4xl">
        <div
          className="mb-2 h-1 w-10 rounded-full"
          style={{ backgroundColor: theme.secondaryColor }}
        />
        <h2
          className="text-2xl font-bold tracking-tight sm:text-3xl"
          style={{ color: theme.primaryColor }}
        >
          {section.title}
        </h2>
        {section.subtitle && <p className="mt-1.5 text-sm opacity-75">{section.subtitle}</p>}

        <div className="mt-7 rounded-2xl border border-slate-200/80 bg-white/90 p-6 shadow-xs sm:p-7">
          <div className="flex items-start gap-4">
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${theme.primaryColor}16`, color: theme.primaryColor }}
            >
              {event.locationType === 'online' ? (
                <Globe className="h-5 w-5" />
              ) : (
                <MapPin className="h-5 w-5" />
              )}
            </div>
            <div className="space-y-1.5">
              {venueName && <h3 className="text-base font-bold">{venueName}</h3>}
              {address && <p className="text-sm opacity-85">{address}</p>}
              {city && <p className="text-sm opacity-75">{city}</p>}
              {directionsNote && <p className="pt-1 text-xs opacity-75">{directionsNote}</p>}
              {meetingLink && (
                <p className="pt-2 text-sm">
                  Online Access:{' '}
                  <a
                    href={meetingLink}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold underline"
                    style={{ color: theme.primaryColor }}
                  >
                    {meetingLink}
                  </a>
                </p>
              )}
            </div>
          </div>
        </div>
      </FadeInSection>
    </section>
  );
}
