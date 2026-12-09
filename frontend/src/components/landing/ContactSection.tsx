import { Mail, Phone } from 'lucide-react';
import type { ContactSectionData, LandingPageTheme } from '../../types/landingPage';
import { FadeInSection } from '../ui/MotionPrimitives';

interface ContactSectionProps {
  section: ContactSectionData;
  theme: LandingPageTheme;
}

export function ContactSection({ section, theme }: ContactSectionProps) {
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
          <div className="flex flex-wrap gap-6 text-sm">
            <div className="flex items-center gap-2.5">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-lg"
                style={{ backgroundColor: `${theme.primaryColor}16`, color: theme.primaryColor }}
              >
                <Mail className="h-4 w-4" />
              </div>
              <a href={`mailto:${section.content.email}`} className="font-semibold underline">
                {section.content.email}
              </a>
            </div>
            {section.content.phone && (
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 items-center justify-center rounded-lg"
                  style={{ backgroundColor: `${theme.primaryColor}16`, color: theme.primaryColor }}
                >
                  <Phone className="h-4 w-4" />
                </div>
                <span className="font-medium">{section.content.phone}</span>
              </div>
            )}
          </div>
          {section.content.supportNote && (
            <p className="mt-4 text-sm leading-relaxed opacity-80">{section.content.supportNote}</p>
          )}
        </div>
      </FadeInSection>
    </section>
  );
}
