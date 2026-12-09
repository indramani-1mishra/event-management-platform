import type { EventItem } from '../../types/event';
import type {
  LandingPageSection,
  LandingPageTemplate,
  LandingPageTheme,
} from '../../types/landingPage';
import { AboutSection } from './AboutSection';
import { ContactSection } from './ContactSection';
import { FaqsSection } from './FaqsSection';
import { HeroSection } from './HeroSection';
import { HighlightsSection } from './HighlightsSection';
import { ScheduleSection } from './ScheduleSection';
import { SpeakersSection } from './SpeakersSection';
import { SponsorsSection } from './SponsorsSection';
import { VenueSection } from './VenueSection';

interface LandingPageRendererProps {
  event: EventItem;
  template: LandingPageTemplate;
  theme: LandingPageTheme;
  sections: LandingPageSection[];
  onRegisterCtaClick?: () => void;
}

function renderSection(
  section: LandingPageSection,
  event: EventItem,
  theme: LandingPageTheme,
  template: LandingPageTemplate,
  onRegisterCtaClick?: () => void
) {
  switch (section.type) {
    case 'hero':
      return (
        <HeroSection
          key={section.id}
          section={section}
          event={event}
          theme={theme}
          template={template}
          onCtaClick={onRegisterCtaClick}
        />
      );
    case 'about':
      return <AboutSection key={section.id} section={section} theme={theme} />;
    case 'highlights':
      return <HighlightsSection key={section.id} section={section} theme={theme} />;
    case 'schedule':
      return <ScheduleSection key={section.id} section={section} theme={theme} />;
    case 'speakers':
      return <SpeakersSection key={section.id} section={section} theme={theme} />;
    case 'sponsors':
      return <SponsorsSection key={section.id} section={section} theme={theme} />;
    case 'venue':
      return <VenueSection key={section.id} section={section} event={event} theme={theme} />;
    case 'faqs':
      return <FaqsSection key={section.id} section={section} theme={theme} />;
    case 'contact':
      return <ContactSection key={section.id} section={section} theme={theme} />;
  }
}

export function LandingPageRenderer({
  event,
  template,
  theme,
  sections,
  onRegisterCtaClick,
}: LandingPageRendererProps) {
  const visibleSections = [...sections]
    .filter((section) => section.isVisible)
    .sort((a, b) => a.order - b.order);

  const containerClass =
    template === 'classic'
      ? 'divide-y divide-slate-200/80'
      : template === 'minimal'
        ? 'divide-y divide-slate-100'
        : 'divide-y divide-slate-200/50';

  return (
    <div
      className={containerClass}
      style={{
        backgroundColor: theme.backgroundColor,
        color: theme.textColor,
        fontFamily: theme.fontFamily,
      }}
    >
      {visibleSections.length === 0 ? (
        <div className="px-6 py-20 text-center text-sm opacity-60">
          No visible sections configured yet. Add or enable sections in the builder.
        </div>
      ) : (
        visibleSections.map((section) =>
          renderSection(section, event, theme, template, onRegisterCtaClick)
        )
      )}
    </div>
  );
}
