import { Clock } from 'lucide-react';
import type { LandingPageTheme, ScheduleSectionData } from '../../types/landingPage';

interface ScheduleSectionProps {
  section: ScheduleSectionData;
  theme: LandingPageTheme;
}

export function ScheduleSection({ section, theme }: ScheduleSectionProps) {
  return (
    <section className="px-6 py-12 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <h2 className="text-2xl font-bold" style={{ color: theme.primaryColor }}>
          {section.title}
        </h2>
        {section.subtitle && <p className="mt-1 text-sm opacity-75">{section.subtitle}</p>}

        <div className="mt-6 space-y-3">
          {section.content.items.map((slot, idx) => (
            <div
              key={`${section.id}-sch-${idx}`}
              className="flex flex-col gap-2 rounded-xl border border-slate-200/80 bg-white/80 p-4 sm:flex-row sm:items-start sm:gap-5"
            >
              <div
                className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold"
                style={{ backgroundColor: `${theme.primaryColor}18`, color: theme.primaryColor }}
              >
                <Clock className="h-3.5 w-3.5" />
                {slot.time}
              </div>
              <div>
                <h3 className="text-base font-semibold">{slot.title}</h3>
                {slot.speaker && (
                  <p className="text-xs font-medium opacity-75">Speaker: {slot.speaker}</p>
                )}
                {slot.description && <p className="mt-1 text-sm opacity-80">{slot.description}</p>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
