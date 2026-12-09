import { motion } from 'framer-motion';
import { ExternalLink } from 'lucide-react';
import { resolveMediaUrl } from '../../services/eventApi';
import type { LandingPageTheme, SponsorsSectionData } from '../../types/landingPage';
import { FadeInSection } from '../ui/MotionPrimitives';

interface SponsorsSectionProps {
  section: SponsorsSectionData;
  theme: LandingPageTheme;
}

export function SponsorsSection({ section, theme }: SponsorsSectionProps) {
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

        <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
          {section.content.items.map((sponsor, idx) => {
            const logo = resolveMediaUrl(sponsor.logoUrl);
            return (
              <motion.div
                key={`${section.id}-spn-${idx}`}
                whileHover={{ y: -3 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white/90 p-6 text-center shadow-xs transition hover:shadow-md"
              >
                {logo && (
                  <img
                    src={logo}
                    alt={sponsor.name}
                    className="mb-3 h-12 max-w-full object-contain"
                  />
                )}
                <h3 className="text-base font-bold">{sponsor.name}</h3>
                {sponsor.tier && (
                  <span
                    className="mt-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold"
                    style={{
                      backgroundColor: `${theme.secondaryColor}1e`,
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
                    className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold underline opacity-85 hover:opacity-100"
                    style={{ color: theme.primaryColor }}
                  >
                    Visit
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </motion.div>
            );
          })}
        </div>
      </FadeInSection>
    </section>
  );
}
