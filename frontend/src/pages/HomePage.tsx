import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  Download,
  Globe,
  LayoutTemplate,
  Loader2,
  LogIn,
  MailCheck,
  MapPin,
  Palette,
  ServerCrash,
  ShieldCheck,
  Ticket,
  UserPlus,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FadeInSection, StaggerContainer, StaggerItem } from '../components/ui/MotionPrimitives';
import { useAuth } from '../context/authContextValue';
import { apiClient } from '../lib/apiClient';
import type { ApiSuccessResponse, HealthStatusData } from '../types/api';

async function fetchHealthStatus(): Promise<HealthStatusData> {
  const response = await apiClient.get<ApiSuccessResponse<HealthStatusData>>('/health');
  return response.data.data;
}

type ShowcaseTabId = 'page' | 'form' | 'tickets' | 'attendees';

const SHOWCASE_TABS: Array<{
  id: ShowcaseTabId;
  label: string;
  headline: string;
  subline: string;
  bullets: string[];
}> = [
  {
    id: 'page',
    label: 'Page Studio',
    headline: 'Tech & Product Builders Summit 2026',
    subline: 'No-code 9-section builder • Live split preview • 3 custom templates',
    bullets: ['Hero & About', 'Speakers & Schedule', 'Venue, FAQs & Brand Palette'],
  },
  {
    id: 'form',
    label: 'Form Builder',
    headline: 'Dynamic Registration Fields',
    subline: 'Collect exactly what your event needs with dual client + server validation',
    bullets: ['Full Name, Email & Phone', 'Role Dropdown & Track Radio', 'Custom Required Rules'],
  },
  {
    id: 'tickets',
    label: 'Ticket Tiers',
    headline: 'Concurrency-Safe Free Passes',
    subline: 'Atomic seat tracking prevents overselling under simultaneous registrations',
    bullets: ['General Pass: 184 / 200', 'Student Pass: 64 / 100', 'Scheduled Open/Close Dates'],
  },
  {
    id: 'attendees',
    label: 'Attendees & CSV',
    headline: 'Real-Time Attendee Roster',
    subline: 'Filter by tier or date window and download formula-safe CSV exports',
    bullets: ['Instant Keyword Search', 'Registration ID Receipts', 'One-Click CSV Export'],
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Create Your Event',
    description:
      'Set schedule, online or offline venue, organizer contact info, branding logo, and a readable public slug.',
    icon: CalendarDays,
    accent: 'from-indigo-500 to-violet-600',
  },
  {
    step: '02',
    title: 'Build Landing Page',
    description:
      'Assemble Hero, Speakers, Schedule, Sponsors, Venue, and FAQs visually with custom brand colors and fonts.',
    icon: LayoutTemplate,
    accent: 'from-sky-500 to-indigo-600',
  },
  {
    step: '03',
    title: 'Configure Form & Tickets',
    description:
      'Define custom participant fields and free ticket categories with atomic seat caps and date windows.',
    icon: ClipboardList,
    accent: 'from-violet-500 to-fuchsia-600',
  },
  {
    step: '04',
    title: 'Publish & Export Attendees',
    description:
      'Share your public URL, send email confirmations automatically, filter attendees, and export CSV reports.',
    icon: Users,
    accent: 'from-emerald-500 to-teal-600',
  },
];

const FEATURES = [
  {
    title: 'No-Code Landing Page Studio',
    description:
      '9 modular sections, 3 layout templates, live split-screen preview, and custom primary/secondary palettes.',
    icon: Palette,
    color: 'text-indigo-600 bg-indigo-50',
  },
  {
    title: 'Dynamic Form Engine',
    description:
      'Support for 9 field types validated identically on the frontend via Zod and strictly on the backend.',
    icon: ClipboardList,
    color: 'text-violet-600 bg-violet-50',
  },
  {
    title: 'Concurrency-Safe Seating',
    description:
      'Atomic MongoDB seat decrements prevent overselling even under simultaneous registration bursts.',
    icon: Ticket,
    color: 'text-sky-600 bg-sky-50',
  },
  {
    title: 'Multi-Tenant Isolation',
    description:
      'Server-side organization scoping ensures every dashboard, attendee table, and export stays strictly private.',
    icon: ShieldCheck,
    color: 'text-emerald-600 bg-emerald-50',
  },
  {
    title: 'Instant Email Receipts',
    description:
      'Unique registration IDs generated per ticket tier with automated Nodemailer confirmation emails.',
    icon: MailCheck,
    color: 'text-amber-600 bg-amber-50',
  },
  {
    title: 'Instant CSV Reporting',
    description:
      'Filter registrations by keyword, ticket tier, or date window and download formula-safe CSV exports.',
    icon: Download,
    color: 'text-rose-600 bg-rose-50',
  },
];

export function HomePage() {
  const { isAuthenticated, organization } = useAuth();
  const [activeTab, setActiveTab] = useState<ShowcaseTabId>('page');
  const { data, isLoading, isError } = useQuery({
    queryKey: ['health'],
    queryFn: fetchHealthStatus,
    retry: 1,
  });

  const activeShowcase = SHOWCASE_TABS.find((tab) => tab.id === activeTab) ?? SHOWCASE_TABS[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Glassmorphic Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/70 bg-slate-950/90 text-white backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-sky-500 text-white shadow-md shadow-indigo-500/25">
              <CalendarCheck2 className="h-4.5 w-4.5" />
            </div>
            <span className="text-base font-bold tracking-tight">EventCraft</span>
          </Link>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-300 md:flex">
            <a href="#workflow" className="transition hover:text-white">
              Workflow
            </a>
            <a href="#features" className="transition hover:text-white">
              Features
            </a>
            <a href="#system-status" className="transition hover:text-white">
              System Health
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            {isAuthenticated && organization ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 sm:text-sm"
              >
                Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="hidden items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800 sm:inline-flex sm:text-sm"
                >
                  <LogIn className="h-4 w-4" />
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:brightness-110 sm:text-sm"
                >
                  <UserPlus className="h-4 w-4" />
                  Get Started Free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-slate-950 bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-950 px-4 pt-16 pb-20 text-white sm:px-6 lg:px-8 lg:pt-24 lg:pb-28">
        <div className="bg-grid-dark pointer-events-none absolute inset-0" />
        <motion.div
          animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.55, 0.35] }}
          transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none absolute -top-24 left-1/4 h-80 w-80 rounded-full bg-indigo-600/35 blur-3xl"
        />
        <motion.div
          animate={{ scale: [1, 1.15, 1], opacity: [0.25, 0.45, 0.25] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'easeInOut', delay: 1.5 }}
          className="pointer-events-none absolute right-1/6 -bottom-24 h-80 w-80 rounded-full bg-sky-500/25 blur-3xl"
        />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="lg:col-span-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3.5 py-1.5 text-xs font-medium text-indigo-200">
              <span>🎟️</span>
              No-Code Event Pages &amp; Ticketing Studio
            </div>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
              Launch Stunning Event Pages in{' '}
              <span className="bg-gradient-to-r from-indigo-400 via-sky-300 to-violet-400 bg-clip-text text-transparent">
                Minutes
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Sign up your organization, design modular event websites visually, craft dynamic
              registration forms, enforce atomic ticket capacities, and manage attendees from one
              SaaS command center.
            </p>

            <div className="mt-8 flex flex-wrap gap-3.5">
              {isAuthenticated && organization ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:brightness-110"
                >
                  Open {organization.name} Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-violet-500 px-6 py-3.5 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:brightness-110"
                  >
                    Create Organization Account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-6 py-3.5 text-sm font-semibold text-slate-100 transition hover:bg-slate-800"
                  >
                    <LogIn className="h-4 w-4" />
                    Organization Sign In
                  </Link>
                </>
              )}
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                100% Free Ticketing
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                Multi-Tenant Security
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                CSV Export Ready
              </span>
            </div>
          </motion.div>

          {/* Interactive Tabbed Event Studio Preview Card */}
          <motion.div
            initial={{ opacity: 0, y: 28, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
            className="relative lg:col-span-6"
          >
            <div className="rounded-3xl border border-slate-800 bg-slate-900/85 p-5 shadow-2xl backdrop-blur-xl sm:p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-500/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-400/80" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400/80" />
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-800 px-3 py-1 font-mono text-[11px] text-slate-300">
                  <Globe className="h-3 w-3 text-indigo-400" />
                  eventcraft.app/event/tech-summit-2026
                </span>
              </div>

              {/* Interactive Module Switcher Pills */}
              <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-950/90 p-1 sm:grid-cols-4">
                {SHOWCASE_TABS.map((tab) => {
                  const selected = tab.id === activeTab;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition ${
                        selected
                          ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-xs'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={activeShowcase.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-2xl bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-600 p-5 text-white"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase">
                      📅 Live Event Preview
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] text-indigo-100">
                      <MapPin className="h-3 w-3" /> Bengaluru + Online
                    </span>
                  </div>
                  <h2 className="mt-2.5 text-lg font-bold">{activeShowcase.headline}</h2>
                  <p className="mt-1 text-xs text-indigo-100">{activeShowcase.subline}</p>

                  <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {activeShowcase.bullets.map((bullet) => (
                      <div
                        key={bullet}
                        className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-[11px] font-medium text-white backdrop-blur-xs"
                      >
                        {bullet}
                      </div>
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
                  <p className="text-[11px] text-slate-400">Seats Claimed</p>
                  <p className="mt-1 text-xl font-bold text-white tabular-nums">
                    248 <span className="text-xs font-normal text-slate-400">/ 300</span>
                  </p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: '82%' }}
                      transition={{ duration: 1, delay: 0.4, ease: 'easeOut' }}
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400"
                    />
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800 bg-slate-950/80 p-3.5">
                  <p className="text-[11px] text-slate-400">Dynamic Fields</p>
                  <p className="mt-1 text-xl font-bold text-white">9 Types</p>
                  <p className="mt-2 text-[11px] text-emerald-400">
                    Zod + Server Validation Active
                  </p>
                </div>
              </div>

              <motion.div
                animate={{ y: [0, -4, 0] }}
                transition={{ duration: 3.5, repeat: Infinity, ease: 'easeInOut' }}
                className="mt-4 flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-200"
              >
                <span className="inline-flex items-center gap-2 font-medium">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  Registration #REG-2026-841 confirmed via email
                </span>
                <span className="font-mono text-[10px] text-emerald-300">Just now</span>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Workflow Section */}
      <section id="workflow" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
        <FadeInSection className="text-center">
          <span className="inline-block rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            End-to-End Event Workflow
          </span>
          <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            From Draft Idea to Live Registrations in Four Steps
          </h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            Every organization gets a dedicated workspace with guided builders and instant public
            URLs.
          </p>
        </FadeInSection>

        <StaggerContainer
          viewportTrigger
          className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {WORKFLOW_STEPS.map(({ step, title, description, icon: Icon, accent }) => (
            <StaggerItem key={step}>
              <div className="flex h-full flex-col rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-md">
                <div className="flex items-center justify-between">
                  <div
                    className={`flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${accent} text-white shadow-sm`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-300">{step}</span>
                </div>
                <h3 className="mt-5 text-base font-bold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
              </div>
            </StaggerItem>
          ))}
        </StaggerContainer>
      </section>

      {/* Features Bento Section */}
      <section id="features" className="border-y border-slate-200 bg-white py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <FadeInSection className="max-w-2xl">
            <span className="inline-block rounded-full bg-violet-50 px-3 py-1 text-xs font-semibold text-violet-700">
              Platform Capabilities
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Engineered for Reliability, Customization, and Tenant Security
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              Built cleanly on the MERN + TypeScript stack using MVC, Service, and Repository
              layers.
            </p>
          </FadeInSection>

          <StaggerContainer
            viewportTrigger
            className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {FEATURES.map(({ title, description, icon: Icon, color }) => (
              <StaggerItem key={title}>
                <div className="h-full rounded-2xl border border-slate-200 bg-slate-50/50 p-6 transition hover:-translate-y-1 hover:border-indigo-200 hover:bg-white hover:shadow-md">
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${color}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="mt-4 text-base font-bold text-slate-900">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{description}</p>
                </div>
              </StaggerItem>
            ))}
          </StaggerContainer>
        </div>
      </section>

      {/* Live Health & CTA Section */}
      <section
        id="system-status"
        className="mx-auto max-w-7xl space-y-8 px-4 py-14 sm:px-6 lg:px-8 lg:py-16"
      >
        <FadeInSection>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-bold tracking-wide text-slate-900 uppercase">
                  Live Backend API Health
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Real-time connectivity check against Express API &amp; MongoDB Atlas
                </p>
              </div>
              {isLoading ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Checking...
                </span>
              ) : isError ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-600">
                  <ServerCrash className="h-3.5 w-3.5" />
                  Offline
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Connected ({data?.environment})
                </span>
              )}
            </div>

            {data && (
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4 text-xs sm:grid-cols-4">
                <div>
                  <span className="text-slate-400">API Status</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{data.status}</p>
                </div>
                <div>
                  <span className="text-slate-400">Database</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{data.database}</p>
                </div>
                <div>
                  <span className="text-slate-400">Environment</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{data.environment}</p>
                </div>
                <div>
                  <span className="text-slate-400">Uptime</span>
                  <p className="mt-0.5 font-semibold text-slate-800">{data.uptimeSeconds}s</p>
                </div>
              </div>
            )}
          </div>
        </FadeInSection>

        <FadeInSection delay={0.08}>
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-600 px-6 py-12 text-center text-white shadow-lg sm:px-12">
            <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
              Ready to Host Your Next Event?
            </h2>
            <p className="mx-auto mt-2.5 max-w-xl text-sm text-indigo-100 sm:text-base">
              Register your organization in seconds and publish a branded landing page today.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {isAuthenticated && organization ? (
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
                >
                  Open {organization.name} Dashboard
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
                  >
                    Create Free Account
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/20"
                  >
                    Sign In
                  </Link>
                </>
              )}
            </div>
          </div>
        </FadeInSection>
      </section>

      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        EventCraft • Multi-Tenant Event Management &amp; Registration Platform
      </footer>
    </div>
  );
}
