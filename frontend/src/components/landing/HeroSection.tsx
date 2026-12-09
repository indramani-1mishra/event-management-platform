import { Calendar, Clock, MapPin } from 'lucide-react';
import { resolveMediaUrl } from '../../services/eventApi';
import type { EventItem } from '../../types/event';
import type {
  HeroSectionData,
  LandingPageTemplate,
  LandingPageTheme,
} from '../../types/landingPage';

interface HeroSectionProps {
  section: HeroSectionData;
  event: EventItem;
  theme: LandingPageTheme;
  template: LandingPageTemplate;
  onCtaClick?: () => void;
}

export function HeroSection({ section, event, theme, template, onCtaClick }: HeroSectionProps) {
  const bgImage = resolveMediaUrl(section.content.backgroundImage || event.banner);
  const locationLabel =
    event.locationType === 'online'
      ? 'Online Event'
      : [event.venue.name, event.venue.city].filter(Boolean).join(', ') || 'Venue TBA';

  const isMinimal = template === 'minimal';
  const alignmentClass =
    template === 'classic' ? 'text-center items-center' : 'text-left items-start';

  return (
    <section
      className="relative overflow-hidden px-6 py-16 sm:px-10 sm:py-20"
      style={
        isMinimal
          ? { borderBottom: `2px solid ${theme.primaryColor}` }
          : {
              background: `linear-gradient(135deg, ${theme.primaryColor}, ${theme.secondaryColor})`,
              color: '#ffffff',
            }
      }
    >
      {bgImage && !isMinimal && (
        <img
          src={bgImage}
          alt={section.content.headline}
          className="absolute inset-0 h-full w-full object-cover opacity-25"
        />
      )}

      <div className={`relative mx-auto flex max-w-4xl flex-col gap-4 ${alignmentClass}`}>
        {section.subtitle && (
          <span
            className="inline-block rounded-full px-3 py-1 text-xs font-semibold tracking-wide uppercase"
            style={
              isMinimal
                ? { backgroundColor: `${theme.primaryColor}18`, color: theme.primaryColor }
                : { backgroundColor: 'rgba(255,255,255,0.2)', color: '#ffffff' }
            }
          >
            {section.subtitle}
          </span>
        )}

        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl">
          {section.content.headline}
        </h1>

        {section.content.tagline && (
          <p className="max-w-2xl text-base opacity-90 sm:text-lg">{section.content.tagline}</p>
        )}

        {section.content.showEventMeta && (
          <div className="mt-2 flex flex-wrap gap-4 text-xs font-medium opacity-90 sm:text-sm">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4" />
              {new Date(event.eventDate).toLocaleDateString()}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4" />
              {event.startTime} – {event.endTime}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4" />
              {locationLabel}
            </span>
          </div>
        )}

        <div className="mt-4">
          <button
            type="button"
            onClick={onCtaClick}
            className="rounded-lg px-6 py-3 text-sm font-semibold shadow-sm transition hover:opacity-90"
            style={
              isMinimal
                ? { backgroundColor: theme.primaryColor, color: '#ffffff' }
                : { backgroundColor: '#ffffff', color: theme.primaryColor }
            }
          >
            {section.content.ctaText || 'Register Now'}
          </button>
        </div>
      </div>
    </section>
  );
}
