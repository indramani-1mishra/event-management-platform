import { resolveMediaUrl } from '../../services/eventApi';
import type { AboutSectionData, LandingPageTheme } from '../../types/landingPage';

interface AboutSectionProps {
  section: AboutSectionData;
  theme: LandingPageTheme;
}

export function AboutSection({ section, theme }: AboutSectionProps) {
  const imageUrl = resolveMediaUrl(section.content.imageUrl);

  return (
    <section className="px-6 py-12 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <h2 className="text-2xl font-bold" style={{ color: theme.primaryColor }}>
          {section.title}
        </h2>
        {section.subtitle && <p className="mt-1 text-sm opacity-75">{section.subtitle}</p>}

        <div className={`mt-6 grid gap-6 ${imageUrl ? 'md:grid-cols-2 md:items-center' : ''}`}>
          <p className="whitespace-pre-line text-base leading-relaxed opacity-90">
            {section.content.body}
          </p>
          {imageUrl && (
            <img
              src={imageUrl}
              alt={section.title}
              className="w-full rounded-xl border border-slate-200 object-cover shadow-sm"
            />
          )}
        </div>
      </div>
    </section>
  );
}
