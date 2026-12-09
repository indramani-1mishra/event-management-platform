import { useQuery } from '@tanstack/react-query';
import { Calendar, CalendarCheck2, CalendarClock, Loader2, Plus, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { DashboardEventCard } from '../components/dashboard/DashboardEventCard';
import { StatCard } from '../components/dashboard/StatCard';
import { getApiErrorMessage } from '../services/authApi';
import { getOrganizationDashboard } from '../services/dashboardApi';

export function DashboardPage() {
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['dashboard'],
    queryFn: getOrganizationDashboard,
  });

  return (
    <AppLayout
      title="Dashboard"
      subtitle="Overview of your organization's events and participant registrations."
      actions={
        <Link
          to="/events/new"
          className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Create Event
        </Link>
      }
    >
      {isLoading ? (
        <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-20">
          <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
        </div>
      ) : isError || !data ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {getApiErrorMessage(error, 'Failed to load dashboard data')}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Summary Stats */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total Events"
              value={data.stats.totalEvents}
              icon={Calendar}
              accentClass="bg-indigo-50 text-indigo-600"
            />
            <StatCard
              label="Active (Published)"
              value={data.stats.activeEvents}
              icon={CalendarCheck2}
              accentClass="bg-emerald-50 text-emerald-600"
            />
            <StatCard
              label="Total Registrations"
              value={data.stats.totalRegistrations}
              icon={Users}
              accentClass="bg-sky-50 text-sky-600"
            />
            <StatCard
              label="Upcoming Events"
              value={data.stats.upcomingEventsCount}
              icon={CalendarClock}
              accentClass="bg-violet-50 text-violet-600"
            />
          </div>

          {/* Upcoming Events */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                Upcoming Events ({data.upcomingEvents.length})
              </h2>
              <Link to="/events" className="text-xs font-medium text-indigo-600 hover:underline">
                View all events
              </Link>
            </div>

            {data.upcomingEvents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No upcoming events scheduled.{' '}
                <Link to="/events/new" className="font-medium text-indigo-600 hover:underline">
                  Create one now
                </Link>
                .
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {data.upcomingEvents.map((event) => (
                  <DashboardEventCard key={event.id} event={event} />
                ))}
              </div>
            )}
          </section>

          {/* Past Events */}
          <section className="space-y-3">
            <h2 className="text-lg font-semibold text-slate-900">
              Past Events ({data.pastEvents.length})
            </h2>

            {data.pastEvents.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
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
            <h2 className="text-lg font-semibold text-slate-900">Recent Registrations</h2>

            {data.recentRegistrations.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
                No participant registrations yet. Publish an event to start collecting
                registrations.
              </div>
            ) : (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                      <tr>
                        <th className="px-4 py-3">Reg ID</th>
                        <th className="px-4 py-3">Participant</th>
                        <th className="px-4 py-3">Event</th>
                        <th className="px-4 py-3">Ticket Tier</th>
                        <th className="px-4 py-3">Registered</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {data.recentRegistrations.map((reg) => (
                        <tr key={reg.id} className="hover:bg-slate-50/70">
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                            {reg.registrationId}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-slate-900">{reg.participantName}</p>
                            {reg.participantEmail && (
                              <p className="text-xs text-slate-500">{reg.participantEmail}</p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-slate-700">{reg.eventName}</td>
                          <td className="px-4 py-3">
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                              {reg.ticketCategoryName}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {new Date(reg.createdAt).toLocaleString()}
                          </td>
                        </tr>
                      ))}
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
