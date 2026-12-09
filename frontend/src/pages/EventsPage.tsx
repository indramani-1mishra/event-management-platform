import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  Calendar,
  ClipboardList,
  Copy,
  Edit3,
  ExternalLink,
  Globe,
  LayoutTemplate,
  MapPin,
  Plus,
  Search,
  Ticket,
  Trash2,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { CardGridSkeleton } from '../components/ui/Skeleton';
import { useToast } from '../context/toastContextValue';
import { getApiErrorMessage } from '../services/authApi';
import { deleteEvent, listEvents, resolveMediaUrl, updateEvent } from '../services/eventApi';
import type { EventItem, EventStatus } from '../types/event';

const STATUS_BADGES: Record<EventStatus, string> = {
  draft: 'bg-amber-100 text-amber-800',
  published: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800',
};

export function EventsPage() {
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  const [statusFilter, setStatusFilter] = useState<'all' | EventStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [eventToDelete, setEventToDelete] = useState<EventItem | null>(null);
  const [eventToCancel, setEventToCancel] = useState<EventItem | null>(null);

  const {
    data: events = [],
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['events', statusFilter, searchQuery],
    queryFn: () =>
      listEvents({
        status: statusFilter === 'all' ? undefined : statusFilter,
        search: searchQuery.trim() || undefined,
      }),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: EventStatus }) =>
      updateEvent(id, { status }),
    onSuccess: async (updated) => {
      setActionError(null);
      setEventToCancel(null);
      showSuccess(`Event "${updated.name}" marked as ${updated.status}.`);
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => {
      const msg = getApiErrorMessage(err, 'Failed to update event status');
      setActionError(msg);
      showError(msg);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteEvent,
    onSuccess: async () => {
      setActionError(null);
      setEventToDelete(null);
      showSuccess('Event deleted successfully.');
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => {
      const msg = getApiErrorMessage(err, 'Failed to delete event');
      setActionError(msg);
      showError(msg);
    },
  });

  const registrationToggleMutation = useMutation({
    mutationFn: ({ id, isRegistrationClosed }: { id: string; isRegistrationClosed: boolean }) =>
      updateEvent(id, { isRegistrationClosed }),
    onSuccess: async (updated) => {
      setActionError(null);
      showSuccess(
        updated.isRegistrationClosed
          ? `Registrations closed for "${updated.name}".`
          : `Registrations reopened for "${updated.name}".`
      );
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      await queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
    onError: (err) => {
      const msg = getApiErrorMessage(err, 'Failed to update registration state');
      setActionError(msg);
      showError(msg);
    },
  });

  const copyPublicLink = async (slug: string): Promise<void> => {
    const url = `${window.location.origin}/event/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      showSuccess('Public event link copied to clipboard.');
    } catch {
      showError('Could not copy link automatically.');
    }
  };

  return (
    <AppLayout
      title="Events"
      subtitle="Create, configure, publish, and manage your organization's events."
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
      {/* Filters */}
      <div className="mb-6 flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5">
          {(['all', 'draft', 'published', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                statusFilter === tab
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, category, slug..."
            className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      </div>

      {actionError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {actionError}
        </div>
      )}

      {isLoading ? (
        <CardGridSkeleton count={4} />
      ) : isError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {getApiErrorMessage(error, 'Failed to load events')}
        </div>
      ) : events.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Calendar className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No events found</h2>
          <p className="mt-1 text-sm text-slate-500">Get started by creating your first event.</p>
          <Link
            to="/events/new"
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            Create Event
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 2xl:grid-cols-3">
          {events.map((event) => (
            <motion.article
              key={event.id}
              whileHover={{ y: -3 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:border-indigo-200 hover:shadow-md"
            >
              <div>
                <div className="relative h-40 w-full overflow-hidden bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500">
                  {event.banner && (
                    <img
                      src={resolveMediaUrl(event.banner)}
                      alt={event.name}
                      className="h-full w-full object-cover opacity-90"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
                  <div className="absolute inset-x-4 top-3 flex items-center justify-between gap-2">
                    <span className="rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 shadow-xs">
                      {event.category}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize shadow-xs ${STATUS_BADGES[event.status]}`}
                    >
                      {event.status}
                    </span>
                  </div>
                </div>

                <div className="p-5 pb-3">
                  <h2 className="text-lg font-bold text-slate-900">{event.name}</h2>

                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">{event.description}</p>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-500">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        {new Date(event.eventDate).toLocaleDateString()} • {event.startTime} –{' '}
                        {event.endTime}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {event.locationType === 'online' ? (
                        <Globe className="h-3.5 w-3.5 text-slate-400" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      )}
                      <span className="capitalize">
                        {event.locationType}
                        {event.venue?.city ? ` • ${event.venue.city}` : ''}
                      </span>
                    </div>
                    <p className="font-mono text-[11px] text-slate-400">/event/{event.slug}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3 border-t border-slate-100 bg-slate-50/70 p-4">
                <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
                  <Link
                    to={`/events/${event.id}/edit`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Edit3 className="h-3.5 w-3.5 text-slate-500" />
                    Edit
                  </Link>

                  <Link
                    to={`/events/${event.id}/landing-page`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                  >
                    <LayoutTemplate className="h-3.5 w-3.5" />
                    Page
                  </Link>

                  <Link
                    to={`/events/${event.id}/form`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700 hover:bg-sky-100"
                  >
                    <ClipboardList className="h-3.5 w-3.5" />
                    Form
                  </Link>

                  <Link
                    to={`/events/${event.id}/tickets`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100"
                  >
                    <Ticket className="h-3.5 w-3.5" />
                    Tickets
                  </Link>

                  <Link
                    to={`/events/${event.id}/participants`}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                  >
                    <Users className="h-3.5 w-3.5" />
                    Attendees
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-2.5">
                  {event.status === 'published' && (
                    <>
                      <Link
                        to={`/event/${event.slug}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Public Link
                      </Link>
                      <button
                        type="button"
                        onClick={() => void copyPublicLink(event.slug)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </button>
                    </>
                  )}

                  {event.status !== 'published' && (
                    <button
                      type="button"
                      disabled={statusMutation.isPending}
                      onClick={() => statusMutation.mutate({ id: event.id, status: 'published' })}
                      className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      Publish
                    </button>
                  )}

                  {event.status === 'published' && (
                    <>
                      <button
                        type="button"
                        disabled={statusMutation.isPending}
                        onClick={() => statusMutation.mutate({ id: event.id, status: 'draft' })}
                        className="rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-600 disabled:opacity-60"
                      >
                        Unpublish
                      </button>
                      <button
                        type="button"
                        disabled={registrationToggleMutation.isPending}
                        onClick={() =>
                          registrationToggleMutation.mutate({
                            id: event.id,
                            isRegistrationClosed: !event.isRegistrationClosed,
                          })
                        }
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-60 ${
                          event.isRegistrationClosed
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                        }`}
                      >
                        {event.isRegistrationClosed ? 'Reopen Reg' : 'Close Reg'}
                      </button>
                    </>
                  )}

                  {event.status !== 'cancelled' && (
                    <button
                      type="button"
                      disabled={statusMutation.isPending}
                      onClick={() => setEventToCancel(event)}
                      className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                    >
                      Cancel
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={deleteMutation.isPending}
                    onClick={() => setEventToDelete(event)}
                    className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(eventToDelete)}
        title="Delete Event"
        description={`Are you sure you want to permanently delete "${eventToDelete?.name ?? ''}"? This action cannot be undone.`}
        confirmLabel="Delete Event"
        isConfirming={deleteMutation.isPending}
        onConfirm={() => {
          if (eventToDelete) {
            deleteMutation.mutate(eventToDelete.id);
          }
        }}
        onCancel={() => setEventToDelete(null)}
      />

      <ConfirmDialog
        open={Boolean(eventToCancel)}
        title="Cancel Event"
        description={`Cancel "${eventToCancel?.name ?? ''}"? Its public registration page will become unavailable.`}
        confirmLabel="Cancel Event"
        isConfirming={statusMutation.isPending}
        onConfirm={() => {
          if (eventToCancel) {
            statusMutation.mutate({ id: eventToCancel.id, status: 'cancelled' });
          }
        }}
        onCancel={() => setEventToCancel(null)}
      />
    </AppLayout>
  );
}
