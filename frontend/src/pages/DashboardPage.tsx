import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Calendar,
  CalendarCheck2,
  CalendarClock,
  Plus,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { DashboardEventCard } from '../components/dashboard/DashboardEventCard';
import { StatCard } from '../components/dashboard/StatCard';
import { StaggerContainer, StaggerItem } from '../components/ui/MotionPrimitives';
import { StatCardsSkeleton, TableSkeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/authContextValue';
import { getApiErrorMessage } from '../services/authApi';
import { getOrganizationDashboard } from '../services/dashboardApi';

export function DashboardPage() {
  const { organization } = useAuth();
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: getOrganizationDashboard,
  });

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
          {/* Welcome Banner */}
          <div className="bg-grid-dark relative overflow-hidden rounded-2xl bg-slate-900 p-6 text-white shadow-md sm:p-7">
            <div className="pointer-events-none absolute -top-20 -right-20 h-60 w-60 rounded-full bg-indigo-500/30 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-24 left-1/3 h-48 w-48 rounded-full bg-sky-500/20 blur-3xl" />

            <div className="relative flex flex-col justify-between gap-5 md:flex-row md:items-center">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  Organization Command Center
                </span>
                <h2 className="mt-3 text-xl font-bold tracking-tight sm:text-2xl">
                  Welcome back, {organization?.name ?? 'Organizer'}
                </h2>
                <p className="mt-1 max-w-xl text-sm text-slate-300">
                  Build high-converting event pages, configure dynamic forms, and monitor attendee
                  registrations in real time.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <Link
                  to="/events/new"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-slate-900 shadow-xs transition hover:bg-indigo-50 sm:text-sm"
                >
                  Launch New Event
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/events"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-2.5 text-xs font-medium text-slate-200 transition hover:bg-slate-800 sm:text-sm"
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
                hint="All drafts & published"
              />
            </StaggerItem>
            <StaggerItem>
              <StatCard
                label="Active (Published)"
                value={data.stats.activeEvents}
                icon={CalendarCheck2}
                accentClass="bg-gradient-to-br from-emerald-500 to-teal-600 text-white"
                hint="Open for public viewing"
              />
            </StaggerItem>
            <StaggerItem>
              <StatCard
                label="Total Registrations"
                value={data.stats.totalRegistrations}
                icon={Users}
                accentClass="bg-gradient-to-br from-sky-500 to-blue-600 text-white"
                hint="Verified attendee passes"
              />
            </StaggerItem>
            <StaggerItem>
              <StatCard
                label="Upcoming Events"
                value={data.stats.upcomingEventsCount}
                icon={CalendarClock}
                accentClass="bg-gradient-to-br from-violet-500 to-purple-600 text-white"
                hint="Scheduled ahead"
              />
            </StaggerItem>
          </StaggerContainer>

          {/* Upcoming Events */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Upcoming Events ({data.upcomingEvents.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Quick access to edit landing pages, forms, and ticket limits.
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
              <StaggerContainer className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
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
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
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
              <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs">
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
                          <tr key={reg.id} className="transition hover:bg-slate-50/80">
                            <td className="px-4 py-3.5 font-mono text-xs font-semibold text-indigo-700">
                              <span className="rounded-md bg-indigo-50 px-2 py-1">
                                {reg.registrationId}
                              </span>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2.5">
                                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                                  {initial}
                                </span>
                                <div>
                                  <p className="font-medium text-slate-900">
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
                              <span className="rounded-full border border-violet-200 bg-violet-50 px-2.5 py-0.5 text-xs font-medium text-violet-700">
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
