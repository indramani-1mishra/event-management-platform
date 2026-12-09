import { HelpCircle } from 'lucide-react';
import type { FaqsSectionData, LandingPageTheme } from '../../types/landingPage';

interface FaqsSectionProps {
  section: FaqsSectionData;
  theme: LandingPageTheme;
}

export function FaqsSection({ section, theme }: FaqsSectionProps) {
  return (
    <section className="px-6 py-12 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <h2 className="text-2xl font-bold" style={{ color: theme.primaryColor }}>
          {section.title}
        </h2>
        {section.subtitle && <p className="mt-1 text-sm opacity-75">{section.subtitle}</p>}

        <div className="mt-6 space-y-3">
          {section.content.items.map((faq, idx) => (
            <div
              key={`${section.id}-faq-${idx}`}
              className="rounded-xl border border-slate-200/80 bg-white/80 p-5"
            >
              <div className="flex items-start gap-2.5">
                <HelpCircle
                  className="mt-0.5 h-4 w-4 shrink-0"
                  style={{ color: theme.secondaryColor }}
                />
                <div>
                  <h3 className="text-base font-semibold">{faq.question}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed opacity-85">{faq.answer}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
