import { motion } from 'framer-motion';
import { ArrowRight, Calendar, Clock, MapPin } from 'lucide-react';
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
      className="relative overflow-hidden px-6 py-20 sm:px-10 sm:py-28"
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
          className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-overlay"
        />
      )}

      {!isMinimal && (
        <>
          <motion.div
            animate={{ scale: [1, 1.15, 1], opacity: [0.22, 0.36, 0.22] }}
            transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-white/25 blur-3xl"
          />
          <motion.div
            animate={{ scale: [1, 1.12, 1], opacity: [0.15, 0.3, 0.15] }}
            transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut', delay: 1 }}
            className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-black/20 blur-3xl"
          />
        </>
      )}

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className={`relative mx-auto flex max-w-4xl flex-col gap-5 ${alignmentClass}`}
      >
        {section.subtitle && (
          <span
            className="inline-flex items-center rounded-full px-3.5 py-1 text-xs font-semibold tracking-wider uppercase backdrop-blur-sm"
            style={
              isMinimal
                ? { backgroundColor: `${theme.primaryColor}16`, color: theme.primaryColor }
                : {
                    backgroundColor: 'rgba(255,255,255,0.18)',
                    border: '1px solid rgba(255,255,255,0.28)',
                    color: '#ffffff',
                  }
            }
          >
            {section.subtitle}
          </span>
        )}

        <h1 className="text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-[1.1]">
          {section.content.headline}
        </h1>

        {section.content.tagline && (
          <p className="max-w-2xl text-base leading-relaxed opacity-90 sm:text-lg">
            {section.content.tagline}
          </p>
        )}

        {section.content.showEventMeta && (
          <div className="mt-1 flex flex-wrap gap-2.5 text-xs font-medium sm:text-sm">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 backdrop-blur-xs"
              style={
                isMinimal
                  ? { backgroundColor: `${theme.primaryColor}10` }
                  : { backgroundColor: 'rgba(255,255,255,0.14)' }
              }
            >
              <Calendar className="h-3.5 w-3.5" />
              {new Date(event.eventDate).toLocaleDateString()}
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 backdrop-blur-xs"
              style={
                isMinimal
                  ? { backgroundColor: `${theme.primaryColor}10` }
                  : { backgroundColor: 'rgba(255,255,255,0.14)' }
              }
            >
              <Clock className="h-3.5 w-3.5" />
              {event.startTime} – {event.endTime}
            </span>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 backdrop-blur-xs"
              style={
                isMinimal
                  ? { backgroundColor: `${theme.primaryColor}10` }
                  : { backgroundColor: 'rgba(255,255,255,0.14)' }
              }
            >
              <MapPin className="h-3.5 w-3.5" />
              {locationLabel}
            </span>
          </div>
        )}

        <div className="mt-3">
          <motion.button
            type="button"
            onClick={onCtaClick}
            whileHover={{ scale: 1.03, y: -1 }}
            whileTap={{ scale: 0.98 }}
            className="inline-flex items-center gap-2 rounded-xl px-6 py-3.5 text-sm font-semibold shadow-lg transition"
            style={
              isMinimal
                ? { backgroundColor: theme.primaryColor, color: '#ffffff' }
                : { backgroundColor: '#ffffff', color: theme.primaryColor }
            }
          >
            {section.content.ctaText || 'Register Now'}
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        </div>
      </motion.div>
    </section>
  );
}
