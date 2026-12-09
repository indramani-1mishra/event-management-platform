import { Sparkles } from 'lucide-react';
import type { HighlightsSectionData, LandingPageTheme } from '../../types/landingPage';

interface HighlightsSectionProps {
  section: HighlightsSectionData;
  theme: LandingPageTheme;
}

export function HighlightsSection({ section, theme }: HighlightsSectionProps) {
  return (
    <section className="px-6 py-12 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <h2 className="text-2xl font-bold" style={{ color: theme.primaryColor }}>
          {section.title}
        </h2>
        {section.subtitle && <p className="mt-1 text-sm opacity-75">{section.subtitle}</p>}

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {section.content.items.map((item, idx) => (
            <div
              key={`${section.id}-hl-${idx}`}
              className="rounded-xl border border-slate-200/80 bg-white/80 p-5 shadow-xs"
            >
              <div
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg"
                style={{
                  backgroundColor: `${theme.secondaryColor}20`,
                  color: theme.secondaryColor,
                }}
              >
                <Sparkles className="h-4 w-4" />
              </div>
              <h3 className="mt-3 text-base font-semibold">{item.title}</h3>
              {item.description && <p className="mt-1 text-sm opacity-80">{item.description}</p>}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
