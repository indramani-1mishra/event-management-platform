import { resolveMediaUrl } from '../../services/eventApi';
import type { AboutSectionData, LandingPageTheme } from '../../types/landingPage';
import { FadeInSection } from '../ui/MotionPrimitives';

interface AboutSectionProps {
  section: AboutSectionData;
  theme: LandingPageTheme;
}

export function AboutSection({ section, theme }: AboutSectionProps) {
  const imageUrl = resolveMediaUrl(section.content.imageUrl);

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

        <div className={`mt-7 grid gap-8 ${imageUrl ? 'md:grid-cols-2 md:items-center' : ''}`}>
          <p className="whitespace-pre-line text-base leading-relaxed opacity-90">
            {section.content.body}
          </p>
          {imageUrl && (
            <div className="overflow-hidden rounded-2xl border border-slate-200/80 shadow-md">
              <img
                src={imageUrl}
                alt={section.title}
                className="h-full w-full object-cover transition duration-500 hover:scale-105"
              />
            </div>
          )}
        </div>
      </FadeInSection>
    </section>
  );
}
