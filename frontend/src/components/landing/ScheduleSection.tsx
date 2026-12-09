import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';
import type { LandingPageTheme, ScheduleSectionData } from '../../types/landingPage';
import { FadeInSection } from '../ui/MotionPrimitives';

interface ScheduleSectionProps {
  section: ScheduleSectionData;
  theme: LandingPageTheme;
}

export function ScheduleSection({ section, theme }: ScheduleSectionProps) {
  return (
    <section className="px-6 py-14 sm:px-10">
      <FadeInSection className="mx-auto max-w-6xl">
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

        <div className="mt-7 space-y-3.5">
          {section.content.items.map((slot, idx) => (
            <motion.div
              key={`${section.id}-sch-${idx}`}
              whileHover={{ x: 4 }}
              transition={{ duration: 0.2 }}
              className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white/90 p-5 shadow-xs transition hover:shadow-md sm:flex-row sm:items-start sm:gap-5"
            >
              <div
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                style={{ backgroundColor: `${theme.primaryColor}16`, color: theme.primaryColor }}
              >
                <Clock className="h-3.5 w-3.5" />
                {slot.time}
              </div>
              <div>
                <h3 className="text-base font-bold">{slot.title}</h3>
                {slot.speaker && (
                  <p className="mt-0.5 text-xs font-semibold opacity-75">Speaker: {slot.speaker}</p>
                )}
                {slot.description && (
                  <p className="mt-1.5 text-sm leading-relaxed opacity-80">{slot.description}</p>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </FadeInSection>
    </section>
  );
}
