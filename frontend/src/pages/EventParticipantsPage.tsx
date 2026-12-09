import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Download, Eye, Loader2, Lock, LockOpen, Search, Users, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AppLayout } from '../components/AppLayout';
import { EventWorkflowStepper } from '../components/events/EventWorkflowStepper';
import { TableSkeleton } from '../components/ui/Skeleton';
import { useToast } from '../context/toastContextValue';
import { getApiErrorMessage } from '../services/authApi';
import { getEventById, updateEvent } from '../services/eventApi';
import { downloadParticipantsCsv, listEventParticipants } from '../services/participantApi';
import type { ParticipantItem } from '../types/participant';

export function EventParticipantsPage() {
  const { id: eventId = '' } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();

  const [search, setSearch] = useState('');
  const [ticketCategoryId, setTicketCategoryId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedParticipant, setSelectedParticipant] = useState<ParticipantItem | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  const eventQuery = useQuery({
    queryKey: ['events', eventId],
    queryFn: () => getEventById(eventId),
    enabled: Boolean(eventId),
  });

  const participantsQuery = useQuery({
    queryKey: ['participants', eventId, search, ticketCategoryId, startDate, endDate],
    queryFn: () =>
      listEventParticipants(eventId, {
        search,
        ticketCategoryId,
        startDate,
        endDate,
      }),
    enabled: Boolean(eventId),
  });

  const toggleRegistrationMutation = useMutation({
    mutationFn: (isRegistrationClosed: boolean) => updateEvent(eventId, { isRegistrationClosed }),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['events', eventId] });
      await queryClient.invalidateQueries({ queryKey: ['events'] });
      showSuccess(
        updated.isRegistrationClosed
          ? 'Registrations closed for this event.'
          : 'Registrations reopened for this event.'
      );
    },
    onError: (err) => {
      showError(getApiErrorMessage(err, 'Failed to update registration status'));
    },
  });

  const handleExportCsv = async (): Promise<void> => {
    setExportError(null);
    setExporting(true);
    try {
      await downloadParticipantsCsv(eventId, eventQuery.data?.slug ?? 'event', {
        search,
        ticketCategoryId,
        startDate,
        endDate,
      });
      showSuccess('Participants CSV downloaded.');
    } catch (err: unknown) {
      const message = getApiErrorMessage(err, 'Failed to export CSV');
      setExportError(message);
      showError(message);
    } finally {
      setExporting(false);
    }
  };

  const clearFilters = (): void => {
    setSearch('');
    setTicketCategoryId('');
    setStartDate('');
    setEndDate('');
  };

  const summary = participantsQuery.data?.summary;
  const participants = participantsQuery.data?.participants ?? [];
  const event = eventQuery.data;

  return (
    <AppLayout
      title={`Participants — ${event?.name ?? 'Event'}`}
      subtitle="Search attendees, filter by ticket tier or date, inspect form answers, and export CSV."
      actions={
        <>
          <Link
            to="/events"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
            Events
          </Link>
          {event && (
            <button
              type="button"
              disabled={toggleRegistrationMutation.isPending}
              onClick={() => toggleRegistrationMutation.mutate(!event.isRegistrationClosed)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-sm font-medium transition ${
                event.isRegistrationClosed
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                  : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              {event.isRegistrationClosed ? (
                <>
                  <LockOpen className="h-4 w-4" /> Reopen Registrations
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" /> Close Registrations
                </>
              )}
            </button>
          )}
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-indigo-600/20 transition hover:brightness-110 disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4" />
            )}
            Export CSV
          </button>
        </>
      }
    >
      <EventWorkflowStepper eventId={eventId} slug={event?.slug} status={event?.status} />
      {/* Per-event stats */}
      {summary && (
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">Total Registrations</p>
            <p className="mt-1 text-2xl font-bold text-slate-900">
              {summary.totalRegistrations}
              {summary.maxRegistrations ? (
                <span className="text-sm font-normal text-slate-500">
                  {' '}
                  / {summary.maxRegistrations}
                </span>
              ) : null}
            </p>
          </div>
          {summary.ticketCategories.map((ticket) => (
            <div
              key={ticket.id}
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
            >
              <p className="truncate text-xs font-medium text-slate-500">{ticket.name}</p>
              <p className="mt-1 text-2xl font-bold text-slate-900">
                {ticket.registeredCount}{' '}
                <span className="text-sm font-normal text-slate-500">/ {ticket.quantity}</span>
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{ticket.remainingSeats} seats left</p>
            </div>
          ))}
        </div>
      )}

      {exportError && (
        <div
          role="alert"
          className="mb-4 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {exportError}
        </div>
      )}

      {/* Search & Filters */}
      <div className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone, reg ID..."
            className="w-full rounded-lg border border-slate-300 py-2 pr-3 pl-9 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>

        <div className="md:col-span-3">
          <select
            value={ticketCategoryId}
            onChange={(e) => setTicketCategoryId(e.target.value)}
            aria-label="Filter by ticket category"
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          >
            <option value="">All Ticket Categories</option>
            {summary?.ticketCategories.map((ticket) => (
              <option key={ticket.id} value={ticket.id}>
                {ticket.name}
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            aria-label="Filter from date"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <div className="md:col-span-2">
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            aria-label="Filter to date"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-indigo-500"
          />
        </div>

        <div className="flex items-center md:col-span-1">
          <button
            type="button"
            onClick={clearFilters}
            className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Participants Table */}
      {participantsQuery.isLoading ? (
        <TableSkeleton rows={5} />
      ) : participantsQuery.isError ? (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {getApiErrorMessage(participantsQuery.error, 'Failed to load participants')}
        </div>
      ) : participants.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
          <Users className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No participants found</h2>
          <p className="mt-1 text-sm text-slate-500">
            Adjust your filters or share your public event link to collect registrations.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold text-slate-600 uppercase">
                <tr>
                  <th className="px-4 py-3">Reg ID</th>
                  <th className="px-4 py-3">Participant</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Ticket Tier</th>
                  <th className="px-4 py-3">Registered At</th>
                  <th className="px-4 py-3 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {participants.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-indigo-700">
                      {p.registrationId}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{p.participantName}</p>
                      {p.participantEmail && (
                        <p className="text-xs text-slate-500">{p.participantEmail}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{p.participantPhone || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {p.ticketCategoryName}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(p.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedParticipant(p)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Participant Full Details Modal */}
      {selectedParticipant && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <p className="font-mono text-xs font-semibold text-indigo-600">
                  {selectedParticipant.registrationId}
                </p>
                <h2 className="mt-0.5 text-lg font-bold text-slate-900">
                  {selectedParticipant.participantName}
                </h2>
                <p className="text-xs text-slate-500">
                  {selectedParticipant.ticketCategoryName} • Registered{' '}
                  {new Date(selectedParticipant.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close details modal"
                onClick={() => setSelectedParticipant(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="mt-4 max-h-80 space-y-3 overflow-y-auto text-sm">
              {Object.entries(selectedParticipant.participantDetails).map(([key, value]) => (
                <div key={key} className="rounded-lg bg-slate-50 px-3.5 py-2.5">
                  <dt className="text-xs font-medium text-slate-500">{key}</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {Array.isArray(value) ? value.join(', ') : String(value)}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedParticipant(null)}
                className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  );
}
