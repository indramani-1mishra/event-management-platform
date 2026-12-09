import { ExternalLink } from 'lucide-react';
import { resolveMediaUrl } from '../../services/eventApi';
import type { LandingPageTheme, SponsorsSectionData } from '../../types/landingPage';

interface SponsorsSectionProps {
  section: SponsorsSectionData;
  theme: LandingPageTheme;
}

export function SponsorsSection({ section, theme }: SponsorsSectionProps) {
  return (
    <section className="px-6 py-12 sm:px-10">
      <div className="mx-auto max-w-4xl">
        <h2 className="text-2xl font-bold" style={{ color: theme.primaryColor }}>
          {section.title}
        </h2>
        {section.subtitle && <p className="mt-1 text-sm opacity-75">{section.subtitle}</p>}

        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {section.content.items.map((sponsor, idx) => {
            const logo = resolveMediaUrl(sponsor.logoUrl);
            return (
              <div
                key={`${section.id}-spn-${idx}`}
                className="flex flex-col items-center justify-center rounded-xl border border-slate-200/80 bg-white/80 p-5 text-center"
              >
                {logo && (
                  <img
                    src={logo}
                    alt={sponsor.name}
                    className="mb-3 h-12 max-w-full object-contain"
                  />
                )}
                <h3 className="text-base font-semibold">{sponsor.name}</h3>
                {sponsor.tier && (
                  <span
                    className="mt-1 rounded-full px-2.5 py-0.5 text-xs font-medium"
                    style={{
                      backgroundColor: `${theme.secondaryColor}20`,
                      color: theme.secondaryColor,
                    }}
                  >
                    {sponsor.tier}
                  </span>
                )}
                {sponsor.websiteUrl && (
                  <a
                    href={sponsor.websiteUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex items-center gap-1 text-xs font-medium underline opacity-80 hover:opacity-100"
                    style={{ color: theme.primaryColor }}
                  >
                    Visit
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
