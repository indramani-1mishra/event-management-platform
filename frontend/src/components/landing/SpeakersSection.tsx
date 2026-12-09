import { User } from 'lucide-react';
import { resolveMediaUrl } from '../../services/eventApi';
import type { LandingPageTheme, SpeakersSectionData } from '../../types/landingPage';

interface SpeakersSectionProps {
  section: SpeakersSectionData;
  theme: LandingPageTheme;
}

export function SpeakersSection({ section, theme }: SpeakersSectionProps) {
  return (
    <section className="px-6 py-12 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <h2 className="text-2xl font-bold" style={{ color: theme.primaryColor }}>
          {section.title}
        </h2>
        {section.subtitle && <p className="mt-1 text-sm opacity-75">{section.subtitle}</p>}

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {section.content.items.map((speaker, idx) => {
            const avatar = resolveMediaUrl(speaker.avatarUrl);
            return (
              <div
                key={`${section.id}-spk-${idx}`}
                className="rounded-xl border border-slate-200/80 bg-white/80 p-5 text-center shadow-xs"
              >
                {avatar ? (
                  <img
                    src={avatar}
                    alt={speaker.name}
                    className="mx-auto h-16 w-16 rounded-full object-cover"
                  />
                ) : (
                  <div
                    className="mx-auto flex h-16 w-16 items-center justify-center rounded-full"
                    style={{
                      backgroundColor: `${theme.primaryColor}18`,
                      color: theme.primaryColor,
                    }}
                  >
                    <User className="h-7 w-7" />
                  </div>
                )}
                <h3 className="mt-3 text-base font-semibold">{speaker.name}</h3>
                {(speaker.role || speaker.company) && (
                  <p className="text-xs font-medium opacity-75">
                    {[speaker.role, speaker.company].filter(Boolean).join(' • ')}
                  </p>
                )}
                {speaker.bio && <p className="mt-2 text-xs opacity-80">{speaker.bio}</p>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
