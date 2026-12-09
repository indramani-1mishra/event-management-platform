import { Globe, MapPin } from 'lucide-react';
import type { EventItem } from '../../types/event';
import type { LandingPageTheme, VenueSectionData } from '../../types/landingPage';

interface VenueSectionProps {
  section: VenueSectionData;
  event: EventItem;
  theme: LandingPageTheme;
}

export function VenueSection({ section, event, theme }: VenueSectionProps) {
  const { venueName, address, city, directionsNote, meetingLink } = section.content;

  return (
    <section className="px-6 py-12 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <h2 className="text-2xl font-bold" style={{ color: theme.primaryColor }}>
          {section.title}
        </h2>
        {section.subtitle && <p className="mt-1 text-sm opacity-75">{section.subtitle}</p>}

        <div className="mt-6 rounded-xl border border-slate-200/80 bg-white/80 p-6">
          <div className="flex items-start gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg"
              style={{ backgroundColor: `${theme.primaryColor}18`, color: theme.primaryColor }}
            >
              {event.locationType === 'online' ? (
                <Globe className="h-5 w-5" />
              ) : (
                <MapPin className="h-5 w-5" />
              )}
            </div>
            <div className="space-y-1">
              {venueName && <h3 className="text-base font-semibold">{venueName}</h3>}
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
                    className="font-medium underline"
                    style={{ color: theme.primaryColor }}
                  >
                    {meetingLink}
                  </a>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
