import { motion } from 'framer-motion';
import { User } from 'lucide-react';
import { resolveMediaUrl } from '../../services/eventApi';
import type { LandingPageTheme, SpeakersSectionData } from '../../types/landingPage';
import { FadeInSection } from '../ui/MotionPrimitives';

interface SpeakersSectionProps {
  section: SpeakersSectionData;
  theme: LandingPageTheme;
}

export function SpeakersSection({ section, theme }: SpeakersSectionProps) {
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

        <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 md:grid-cols-3">
          {section.content.items.map((speaker, idx) => {
            const avatar = resolveMediaUrl(speaker.avatarUrl);
            return (
              <motion.div
                key={`${section.id}-spk-${idx}`}
                whileHover={{ y: -4 }}
                transition={{ duration: 0.2 }}
                className="rounded-2xl border border-slate-200/80 bg-white/90 p-6 text-center shadow-xs transition hover:shadow-md"
              >
                {avatar ? (
                  <img
                    src={avatar}
                    alt={speaker.name}
                    className="mx-auto h-20 w-20 rounded-full object-cover ring-4 ring-slate-100"
                  />
                ) : (
                  <div
                    className="mx-auto flex h-20 w-20 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: `${theme.primaryColor}16`,
                      color: theme.primaryColor,
                    }}
                  >
                    <User className="h-8 w-8" />
                  </div>
                )}
                <h3 className="mt-4 text-base font-bold">{speaker.name}</h3>
                {(speaker.role || speaker.company) && (
                  <p className="mt-0.5 text-xs font-semibold opacity-75">
                    {[speaker.role, speaker.company].filter(Boolean).join(' • ')}
                  </p>
                )}
                {speaker.bio && (
                  <p className="mt-2.5 text-xs leading-relaxed opacity-80">{speaker.bio}</p>
                )}
              </motion.div>
            );
          })}
        </div>
      </FadeInSection>
    </section>
  );
}
