import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Calendar,
  CalendarCheck2,
  CalendarClock,
  ClipboardList,
  Copy,
  ExternalLink,
  LayoutTemplate,
  Plus,
  Ticket,
  Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { DashboardEventCard } from '../components/dashboard/DashboardEventCard';
import { StatCard } from '../components/dashboard/StatCard';
import { StaggerContainer, StaggerItem } from '../components/ui/MotionPrimitives';
import { StatCardsSkeleton, TableSkeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/authContextValue';
import { useToast } from '../context/toastContextValue';
import { getApiErrorMessage } from '../services/authApi';
import { getOrganizationDashboard } from '../services/dashboardApi';

export function DashboardPage() {
  const { organization } = useAuth();
  const { showSuccess, showError } = useToast();
  const [selectedEventId, setSelectedEventId] = useState<string>('');

  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: getOrganizationDashboard,
  });

  const allDashboardEvents = useMemo(
    () => (data ? [...data.upcomingEvents, ...data.pastEvents] : []),
    [data]
  );

  const featuredEvent = useMemo(() => {
    if (allDashboardEvents.length === 0) {
      return null;
    }
    return allDashboardEvents.find((item) => item.id === selectedEventId) ?? allDashboardEvents[0];
  }, [allDashboardEvents, selectedEventId]);

  const handleCopyPublicUrl = async (slug: string): Promise<void> => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/event/${slug}`);
      showSuccess('Public event link copied to clipboard.');
    } catch {
      showError('Unable to copy link in this browser.');
    }
  };

  const studioTools = [
    {
      title: 'Event Setup',
      description: 'Details, schedule, venue & slug',
      to: featuredEvent ? `/events/${featuredEvent.id}/edit` : '/events/new',
      icon: Calendar,
      badge: 'bg-indigo-100 text-indigo-700',
      border: 'hover:border-indigo-300',
    },
    {
      title: 'Landing Page',
      description: '9 visual sections, colors & fonts',
      to: featuredEvent ? `/events/${featuredEvent.id}/landing-page` : '/events/new',
      icon: LayoutTemplate,
      badge: 'bg-violet-100 text-violet-700',
      border: 'hover:border-violet-300',
    },
    {
      title: 'Form Builder',
      description: 'Custom participant fields & rules',
      to: featuredEvent ? `/events/${featuredEvent.id}/form` : '/events/new',
      icon: ClipboardList,
      badge: 'bg-sky-100 text-sky-700',
      border: 'hover:border-sky-300',
    },
    {
      title: 'Tickets & Limits',
      description: 'Free tiers, dates & atomic seats',
      to: featuredEvent ? `/events/${featuredEvent.id}/tickets` : '/events/new',
      icon: Ticket,
      badge: 'bg-emerald-100 text-emerald-700',
      border: 'hover:border-emerald-300',
    },
    {
      title: 'Attendees & CSV',
      description: 'Filter, inspect & export sheets',
      to: featuredEvent ? `/events/${featuredEvent.id}/participants` : '/events',
      icon: Users,
      badge: 'bg-amber-100 text-amber-800',
      border: 'hover:border-amber-300',
    },
  ];

  return (
    <AppLayout
      title="Dashboard"
      subtitle="Overview of your organization's events, ticket capacity, and live registrations."
      actions={
        <Link
          to="/events/new"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:brightness-110"
        >
          <Plus className="h-4 w-4" />
          Create Event
        </Link>
      }
    >
      {isLoading ? (
        <div className="space-y-6">
          <StatCardsSkeleton />
          <TableSkeleton rows={4} />
        </div>
      ) : isError || !data ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {getApiErrorMessage(error, 'Failed to load dashboard data')}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Welcome Hero Banner */}
          <div className="relative overflow-hidden rounded-2xl bg-slate-950 bg-gradient-to-br from-slate-950 via-indigo-950 to-violet-950 p-6 text-white shadow-lg sm:p-7">
            <div className="bg-grid-dark pointer-events-none absolute inset-0" />
            <div className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-indigo-500/35 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-sky-400/25 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/40 bg-indigo-500/25 px-3 py-1 text-xs font-semibold text-indigo-100">
                  <span>🎟️</span>
                  Organization Command Center
                </span>
                <h2 className="mt-3 text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  Welcome back, {organization?.name ?? 'Organizer'}
                </h2>
                <p className="mt-1.5 max-w-xl text-sm text-indigo-100/90">
                  Build no-code event microsites, configure dynamic registration forms, enforce
                  ticket caps, and export participant CSVs from one place.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Link
                  to="/events/new"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-indigo-950 shadow-sm transition hover:bg-indigo-50 sm:text-sm"
                >
                  Launch New Event
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/events"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-300/35 bg-slate-900/70 px-4 py-2.5 text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-slate-800 sm:text-sm"
                >
                  All Events
                </Link>
              </div>
            </div>
          </div>

          {/* Summary Stats */}
          <StaggerContainer className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StaggerItem>
              <StatCard
                label="Total Events"
                value={data.stats.totalEvents}
                icon={Calendar}
                accentClass="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white"
                topBarClass="from-indigo-500 to-violet-500"
                hint="All drafts & published"
              />
            </StaggerItem>
            <StaggerItem>
              <StatCard
                label="Active (Published)"
                value={data.stats.activeEvents}
                icon={CalendarCheck2}
                accentClass="bg-gradient-to-br from-emerald-500 to-teal-600 text-white"
                topBarClass="from-emerald-500 to-teal-400"
                hint="Open for public viewing"
              />
            </StaggerItem>
            <StaggerItem>
              <StatCard
                label="Total Registrations"
                value={data.stats.totalRegistrations}
                icon={Users}
                accentClass="bg-gradient-to-br from-sky-500 to-blue-600 text-white"
                topBarClass="from-sky-500 to-blue-500"
                hint="Verified attendee passes"
              />
            </StaggerItem>
            <StaggerItem>
              <StatCard
                label="Upcoming Events"
                value={data.stats.upcomingEventsCount}
                icon={CalendarClock}
                accentClass="bg-gradient-to-br from-violet-500 to-purple-600 text-white"
                topBarClass="from-violet-500 to-fuchsia-500"
                hint="Scheduled ahead"
              />
            </StaggerItem>
          </StaggerContainer>

          {/* Interactive Organization Studio Modules + Quick Switcher */}
          <section className="rounded-2xl border border-indigo-100 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Organization Studio Modules</h2>
                <p className="text-xs text-slate-500">
                  {featuredEvent
                    ? 'Switch events below to open any builder, check status, or share your public URL.'
                    : 'Create your first event to unlock every studio module below.'}
                </p>
              </div>

              {featuredEvent && (
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Select active event for studio shortcuts"
                    value={featuredEvent.id}
                    onChange={(e) => setSelectedEventId(e.target.value)}
                    className="max-w-60 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
                  >
                    {allDashboardEvents.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name} ({item.status})
                      </option>
                    ))}
                  </select>

                  {featuredEvent.status === 'published' && (
                    <>
                      <Link
                        to={`/event/${featuredEvent.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        Live Page
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleCopyPublicUrl(featuredEvent.slug)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Copy className="h-3 w-3" />
                        Copy URL
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {studioTools.map(({ title, description, to, icon: Icon, badge, border }) => (
                <Link
                  key={title}
                  to={to}
                  className={`group flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5 transition hover:-translate-y-0.5 hover:bg-white hover:shadow-sm ${border}`}
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${badge}`}
                  >
                    <Icon className="h-4.5 w-4.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 group-hover:text-indigo-700">
                      {title}
                    </p>
                    <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{description}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Upcoming Events */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Upcoming Events ({data.upcomingEvents.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Manage event pages, dynamic forms, ticket limits, and live attendees.
                </p>
              </div>
              <Link
                to="/events"
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {data.upcomingEvents.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No upcoming events scheduled.{' '}
                <Link to="/events/new" className="font-semibold text-indigo-600 hover:underline">
                  Create one now
                </Link>
                .
              </div>
            ) : (
              <StaggerContainer className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {data.upcomingEvents.map((event) => (
                  <StaggerItem key={event.id}>
                    <DashboardEventCard event={event} />
                  </StaggerItem>
                ))}
              </StaggerContainer>
            )}
          </section>

          {/* Past Events */}
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-900">
              Past Events ({data.pastEvents.length})
            </h2>

            {data.pastEvents.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                No past events yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {data.pastEvents.map((event) => (
                  <DashboardEventCard key={event.id} event={event} />
                ))}
              </div>
            )}
          </section>

          {/* Recent Registrations */}
          <section className="space-y-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">Recent Registrations</h2>
              <p className="text-xs text-slate-500">Latest attendees across your events</p>
            </div>

            {data.recentRegistrations.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                No participant registrations yet. Publish an event to start collecting
                registrations.
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50/90 text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                      <tr>
                        <th className="px-4 py-3.5">Reg ID</th>
                        <th className="px-4 py-3.5">Participant</th>
                        <th className="px-4 py-3.5">Event</th>
                        <th className="px-4 py-3.5">Ticket Tier</th>
                        <th className="px-4 py-3.5">Registered</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.recentRegistrations.map((reg) => {
                        const initial = reg.participantName.charAt(0).toUpperCase() || 'A';
                        return (
                          <tr key={reg.id} className="transition hover:bg-indigo-50/30">
                            <td className="px-4 py-3.5 font-mono text-xs font-semibold text-indigo-700">
                              <span className="rounded-md bg-indigo-50 px-2 py-1">
                                {reg.registrationId}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold text-indigo-700">
                                  {initial}
                                </span>
                                <div>
                                  <p className="font-semibold text-slate-900">
                                    {reg.participantName}
                                  </p>
                                  {reg.participantEmail && (
                                    <p className="text-xs text-slate-500">{reg.participantEmail}</p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3.5 font-medium text-slate-700">
                              {reg.eventName}
                            </td>
                            <td className="px-4 py-3.5">
                              <span className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-xs font-semibold text-violet-700">
                                {reg.ticketCategoryName}
                              </span>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-slate-500">
                              {new Date(reg.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </AppLayout>
  );
}
