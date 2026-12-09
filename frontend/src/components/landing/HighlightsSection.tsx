import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';
import type { HighlightsSectionData, LandingPageTheme } from '../../types/landingPage';
import { FadeInSection } from '../ui/MotionPrimitives';

interface HighlightsSectionProps {
  section: HighlightsSectionData;
  theme: LandingPageTheme;
}

export function HighlightsSection({ section, theme }: HighlightsSectionProps) {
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

        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {section.content.items.map((item, idx) => (
            <motion.div
              key={`${section.id}-hl-${idx}`}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2 }}
              className="rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-xs backdrop-blur-xs transition hover:shadow-md"
            >
              <div
                className="inline-flex h-10 w-10 items-center justify-center rounded-xl"
                style={{
                  backgroundColor: `${theme.secondaryColor}1e`,
                  color: theme.secondaryColor,
                }}
              >
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="mt-3.5 text-base font-bold">{item.title}</h3>
              {item.description && (
                <p className="mt-1.5 text-sm leading-relaxed opacity-80">{item.description}</p>
              )}
            </motion.div>
          ))}
        </div>
      </FadeInSection>
    </section>
  );
}
