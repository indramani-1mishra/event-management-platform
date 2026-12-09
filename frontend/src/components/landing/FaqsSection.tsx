import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { useState } from 'react';
import type { FaqsSectionData, LandingPageTheme } from '../../types/landingPage';
import { FadeInSection } from '../ui/MotionPrimitives';

interface FaqsSectionProps {
  section: FaqsSectionData;
  theme: LandingPageTheme;
}

export function FaqsSection({ section, theme }: FaqsSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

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

        <div className="mt-7 space-y-3">
          {section.content.items.map((faq, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={`${section.id}-faq-${idx}`}
                className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/90 shadow-xs"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex((prev) => (prev === idx ? null : idx))}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-3 p-5 text-left transition hover:bg-slate-50/60"
                >
                  <div className="flex items-center gap-2.5">
                    <HelpCircle
                      className="h-4 w-4 shrink-0"
                      style={{ color: theme.secondaryColor }}
                    />
                    <span className="text-base font-semibold">{faq.question}</span>
                  </div>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 opacity-60 transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.22, ease: 'easeInOut' }}
                      className="overflow-hidden"
                    >
                      <p className="border-t border-slate-100 px-5 pt-3 pb-5 pl-11 text-sm leading-relaxed opacity-85">
                        {faq.answer}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </FadeInSection>
    </section>
  );
}
