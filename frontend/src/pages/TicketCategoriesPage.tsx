import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Edit3, Loader2, Plus, Ticket, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useParams } from 'react-router-dom';
import { z } from 'zod';
import { AppLayout } from '../components/AppLayout';
import { EventWorkflowStepper } from '../components/events/EventWorkflowStepper';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { CardGridSkeleton } from '../components/ui/Skeleton';
import { useToast } from '../context/toastContextValue';
import { getApiErrorMessage } from '../services/authApi';
import { getEventById } from '../services/eventApi';
import {
  createTicketCategory,
  deleteTicketCategory,
  listTicketCategories,
  updateTicketCategory,
} from '../services/ticketApi';
import type { TicketCategoryItem } from '../types/ticket';

const ticketFormSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
    description: z.string().trim().max(500),
    quantity: z.coerce.number().int('Must be a whole number').min(1, 'Minimum 1 seat'),
    registrationStart: z.string().min(1, 'Start date & time required'),
    registrationEnd: z.string().min(1, 'End date & time required'),
    isActive: z.boolean(),
  })
  .refine(
    (data) => new Date(data.registrationEnd).getTime() > new Date(data.registrationStart).getTime(),
    {
      message: 'Registration end must be after start',
      path: ['registrationEnd'],
    }
  );

type TicketFormValues = z.infer<typeof ticketFormSchema>;

function toDateTimeLocal(isoString: string): string {
  const date = new Date(isoString);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 16);
}

export function TicketCategoriesPage() {
  const { id: eventId = '' } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const { showSuccess, showError } = useToast();
  const [editingTicket, setEditingTicket] = useState<TicketCategoryItem | null>(null);
  const [ticketToDelete, setTicketToDelete] = useState<TicketCategoryItem | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const eventQuery = useQuery({
    queryKey: ['events', eventId],
    queryFn: () => getEventById(eventId),
    enabled: Boolean(eventId),
  });

  const ticketsQuery = useQuery({
    queryKey: ['tickets', eventId],
    queryFn: () => listTicketCategories(eventId),
    enabled: Boolean(eventId),
  });

  const defaultStart = toDateTimeLocal(new Date().toISOString());
  const defaultEnd = toDateTimeLocal(new Date(Date.now() + 7 * 86_400_000).toISOString());

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TicketFormValues>({
    resolver: zodResolver(ticketFormSchema),
    defaultValues: {
      name: '',
      description: '',
      quantity: 100,
      registrationStart: defaultStart,
      registrationEnd: defaultEnd,
      isActive: true,
    },
  });

  const saveMutation = useMutation({
    mutationFn: async (values: TicketFormValues) => {
      const payload = {
        name: values.name,
        description: values.description || undefined,
        quantity: values.quantity,
        registrationStart: new Date(values.registrationStart).toISOString(),
        registrationEnd: new Date(values.registrationEnd).toISOString(),
        isActive: values.isActive,
      };

      if (editingTicket) {
        return updateTicketCategory(eventId, editingTicket.id, payload);
      }
      return createTicketCategory(eventId, payload);
    },
    onSuccess: async () => {
      const wasEditing = Boolean(editingTicket);
      setActionError(null);
      setEditingTicket(null);
      reset({
        name: '',
        description: '',
        quantity: 100,
        registrationStart: defaultStart,
        registrationEnd: defaultEnd,
        isActive: true,
      });
      await queryClient.invalidateQueries({ queryKey: ['tickets', eventId] });
      showSuccess(wasEditing ? 'Ticket category updated.' : 'Ticket category created.');
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, 'Failed to save ticket category');
      setActionError(message);
      showError(message);
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ ticketId, isActive }: { ticketId: string; isActive: boolean }) =>
      updateTicketCategory(eventId, ticketId, { isActive }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tickets', eventId] });
      showSuccess('Ticket category status updated.');
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, 'Failed to update status');
      setActionError(message);
      showError(message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (ticketId: string) => deleteTicketCategory(eventId, ticketId),
    onSuccess: async () => {
      setActionError(null);
      setTicketToDelete(null);
      await queryClient.invalidateQueries({ queryKey: ['tickets', eventId] });
      showSuccess('Ticket category deleted.');
    },
    onError: (err) => {
      const message = getApiErrorMessage(err, 'Failed to delete ticket category');
      setActionError(message);
      showError(message);
    },
  });

  const startEdit = (ticket: TicketCategoryItem): void => {
    setEditingTicket(ticket);
    setActionError(null);
    reset({
      name: ticket.name,
      description: ticket.description,
      quantity: ticket.quantity,
      registrationStart: toDateTimeLocal(ticket.registrationStart),
      registrationEnd: toDateTimeLocal(ticket.registrationEnd),
      isActive: ticket.isActive,
    });
  };

  const cancelEdit = (): void => {
    setEditingTicket(null);
    reset({
      name: '',
      description: '',
      quantity: 100,
      registrationStart: defaultStart,
      registrationEnd: defaultEnd,
      isActive: true,
    });
  };

  const tickets = ticketsQuery.data ?? [];

  return (
    <AppLayout
      title={`Tickets & Capacity — ${eventQuery.data?.name ?? 'Event'}`}
      subtitle="All registrations are free. Configure ticket tiers, seat quantities, and registration windows."
      actions={
        <Link
          to="/events"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Events
        </Link>
      }
    >
      <EventWorkflowStepper
        eventId={eventId}
        slug={eventQuery.data?.slug}
        status={eventQuery.data?.status}
      />
      {eventQuery.data?.maxRegistrations && (
        <div className="mb-5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-800">
          Event maximum registration limit: <strong>{eventQuery.data.maxRegistrations}</strong>{' '}
          seats ({eventQuery.data.registeredCount} registered so far).
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
        >
          {actionError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Create / Edit Form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">
            {editingTicket ? `Edit "${editingTicket.name}"` : 'Add Ticket Category'}
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Free pass tier with automated capacity enforcement.
          </p>

          <form
            onSubmit={handleSubmit((values) => saveMutation.mutate(values))}
            className="mt-5 space-y-4"
            noValidate
          >
            <div>
              <label htmlFor="ticket-name" className="block text-sm font-medium text-slate-700">
                Category Name <span className="text-rose-500">*</span>
              </label>
              <input
                id="ticket-name"
                type="text"
                placeholder="General Pass, Student Pass, VIP Pass"
                {...register('name')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name.message}</p>}
            </div>

            <div>
              <label htmlFor="ticket-desc" className="block text-sm font-medium text-slate-700">
                Description
              </label>
              <textarea
                id="ticket-desc"
                rows={2}
                placeholder="Who is this pass for?"
                {...register('description')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label htmlFor="ticket-qty" className="block text-sm font-medium text-slate-700">
                Seat Quantity <span className="text-rose-500">*</span>
              </label>
              <input
                id="ticket-qty"
                type="number"
                min={1}
                {...register('quantity')}
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
              {errors.quantity && (
                <p className="mt-1 text-xs text-rose-600">{errors.quantity.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-start" className="block text-sm font-medium text-slate-700">
                  Registration Opens <span className="text-rose-500">*</span>
                </label>
                <input
                  id="reg-start"
                  type="datetime-local"
                  {...register('registrationStart')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                {errors.registrationStart && (
                  <p className="mt-1 text-xs text-rose-600">{errors.registrationStart.message}</p>
                )}
              </div>

              <div>
                <label htmlFor="reg-end" className="block text-sm font-medium text-slate-700">
                  Registration Closes <span className="text-rose-500">*</span>
                </label>
                <input
                  id="reg-end"
                  type="datetime-local"
                  {...register('registrationEnd')}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                {errors.registrationEnd && (
                  <p className="mt-1 text-xs text-rose-600">{errors.registrationEnd.message}</p>
                )}
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                {...register('isActive')}
                className="rounded border-slate-300 text-indigo-600"
              />
              Active for registration
            </label>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                disabled={saveMutation.isPending}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {saveMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                {editingTicket ? 'Update Category' : 'Add Category'}
              </button>
              {editingTicket && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Categories List */}
        <section className="space-y-4 lg:col-span-7">
          {ticketsQuery.isLoading ? (
            <CardGridSkeleton count={2} />
          ) : tickets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
              <Ticket className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                No ticket categories yet
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                Add at least one free pass tier so attendees can register.
              </p>
            </div>
          ) : (
            tickets.map((ticket) => {
              const fillPercent = Math.min(
                100,
                Math.round((ticket.registeredCount / ticket.quantity) * 100)
              );

              return (
                <article
                  key={ticket.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-base font-semibold text-slate-900">{ticket.name}</h3>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                          Free
                        </span>
                      </div>
                      {ticket.description && (
                        <p className="mt-1 text-sm text-slate-600">{ticket.description}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {ticket.isSoldOut ? (
                        <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-medium text-rose-700">
                          Sold Out
                        </span>
                      ) : !ticket.isActive ? (
                        <span className="rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                          Paused
                        </span>
                      ) : ticket.isWindowOpen ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                          Open
                        </span>
                      ) : (
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          Closed Window
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="mb-1 flex justify-between text-xs text-slate-600">
                      <span>
                        {ticket.registeredCount} / {ticket.quantity} claimed
                      </span>
                      <span className="font-medium text-slate-900">
                        {ticket.remainingSeats} seats left
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-indigo-600 transition-all"
                        style={{ width: `${fillPercent}%` }}
                      />
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-slate-500">
                    Window: {new Date(ticket.registrationStart).toLocaleString()} –{' '}
                    {new Date(ticket.registrationEnd).toLocaleString()}
                  </p>

                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      onClick={() => startEdit(ticket)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        toggleActiveMutation.mutate({
                          ticketId: ticket.id,
                          isActive: !ticket.isActive,
                        })
                      }
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {ticket.isActive ? 'Pause' : 'Activate'}
                    </button>

                    <button
                      type="button"
                      onClick={() => setTicketToDelete(ticket)}
                      className="ml-auto inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>
      </div>

      <ConfirmDialog
        open={Boolean(ticketToDelete)}
        title="Delete ticket category?"
        description={`Remove "${ticketToDelete?.name ?? ''}" permanently? This only succeeds if no registrations depend on it.`}
        confirmLabel="Delete Category"
        variant="danger"
        isConfirming={deleteMutation.isPending}
        onCancel={() => setTicketToDelete(null)}
        onConfirm={() => {
          if (ticketToDelete) {
            deleteMutation.mutate(ticketToDelete.id);
          }
        }}
      />
    </AppLayout>
  );
}
