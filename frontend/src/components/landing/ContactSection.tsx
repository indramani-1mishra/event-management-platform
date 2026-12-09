import { Mail, Phone } from 'lucide-react';
import type { ContactSectionData, LandingPageTheme } from '../../types/landingPage';

interface ContactSectionProps {
  section: ContactSectionData;
  theme: LandingPageTheme;
}

export function ContactSection({ section, theme }: ContactSectionProps) {
  return (
    <section className="px-6 py-12 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <h2 className="text-2xl font-bold" style={{ color: theme.primaryColor }}>
          {section.title}
        </h2>
        {section.subtitle && <p className="mt-1 text-sm opacity-75">{section.subtitle}</p>}

        <div className="mt-6 rounded-xl border border-slate-200/80 bg-white/80 p-6">
          <div className="flex flex-wrap gap-6 text-sm">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4" style={{ color: theme.primaryColor }} />
              <a href={`mailto:${section.content.email}`} className="font-medium underline">
                {section.content.email}
              </a>
            </div>
            {section.content.phone && (
              <div className="flex items-center gap-2">
                <Phone className="h-4 w-4" style={{ color: theme.primaryColor }} />
                <span>{section.content.phone}</span>
              </div>
            )}
          </div>
          {section.content.supportNote && (
            <p className="mt-3 text-sm opacity-80">{section.content.supportNote}</p>
          )}
        </div>
      </div>
    </section>
  );
}
