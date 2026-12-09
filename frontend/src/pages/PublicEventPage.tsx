import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, Building2, CalendarX2, Ticket } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DynamicRegistrationForm } from '../components/forms/DynamicRegistrationForm';
import { LandingPageRenderer } from '../components/landing/LandingPageRenderer';
import { CardGridSkeleton } from '../components/ui/Skeleton';
import { FadeInSection } from '../components/ui/MotionPrimitives';
import { getApiErrorMessage } from '../services/authApi';
import { resolveMediaUrl } from '../services/eventApi';
import { getPublicEventBySlug } from '../services/publicEventApi';
import { getConfirmationStorageKey, registerForEvent } from '../services/publicRegistrationApi';
import type { DynamicFormValues } from '../types/registrationForm';

export function PublicEventPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedTicketId, setSelectedTicketId] = useState<string>('');
  const [selectionError, setSelectionError] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery({
    queryKey: ['publicEvent', slug],
    queryFn: () => getPublicEventBySlug(slug),
    enabled: Boolean(slug),
    retry: false,
  });

  useEffect(() => {
    if (data && !selectedTicketId) {
      const firstAvailable = data.tickets.find((t) => t.isAvailable);
      if (firstAvailable) {
        setSelectedTicketId(firstAvailable.id);
      }
    }
  }, [data, selectedTicketId]);

  const registerMutation = useMutation({
    mutationFn: (values: DynamicFormValues) =>
      registerForEvent(slug, {
        ticketCategoryId: selectedTicketId,
        participantDetails: values,
      }),
    onSuccess: async (confirmation) => {
      try {
        sessionStorage.setItem(getConfirmationStorageKey(slug), JSON.stringify(confirmation));
      } catch {
        // Ignore storage quota errors; router state still carries confirmation
      }
      await queryClient.invalidateQueries({ queryKey: ['publicEvent', slug] });
      navigate(`/event/${slug}/confirmation`, { state: { confirmation } });
    },
  });

  const scrollToRegistration = (): void => {
    const el = document.getElementById('register-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (isLoading) {
    return (
      <main className="min-h-screen bg-slate-50 px-4 py-10">
        <div className="mx-auto max-w-5xl space-y-6">
          <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="h-4 w-32 rounded bg-slate-200" />
            <div className="mt-4 h-9 w-2/3 rounded bg-slate-200" />
            <div className="mt-3 h-4 w-1/2 rounded bg-slate-100" />
          </div>
          <CardGridSkeleton count={2} />
        </div>
      </main>
    );
  }

  if (isError || !data) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <CalendarX2 className="mx-auto h-12 w-12 text-slate-400" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">Event Not Found</h1>
          <p className="mt-2 text-sm text-slate-500">
            This event may not exist, may not be published yet, or is no longer available.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Back to Home
          </Link>
        </div>
      </main>
    );
  }

  const { event, organization, landingPage, form, tickets, registrationAvailability } = data;
  const orgLogoUrl = resolveMediaUrl(event.logo || organization.logo);

  const handlePublicSubmit = (values: DynamicFormValues): void => {
    if (!selectedTicketId) {
      setSelectionError('Please select an available ticket category first.');
      return;
    }
    setSelectionError(null);
    registerMutation.mutate(values);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Public Event Navbar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            {orgLogoUrl ? (
              <img
                src={orgLogoUrl}
                alt={organization.name}
                className="h-9 w-9 rounded-lg border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Building2 className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{event.name}</p>
              <p className="truncate text-xs text-slate-500">Hosted by {organization.name}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={scrollToRegistration}
            className="rounded-lg px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 sm:text-sm"
            style={{ backgroundColor: landingPage.theme.primaryColor }}
          >
            {registrationAvailability.canRegister ? 'Register Now' : 'View Tickets'}
          </button>
        </div>
      </header>

      {/* Dynamic Landing Page Sections */}
      <LandingPageRenderer
        event={event}
        template={landingPage.template}
        theme={landingPage.theme}
        sections={landingPage.sections}
        onRegisterCtaClick={scrollToRegistration}
      />

      {/* Ticket Categories & Dynamic Registration Form */}
      <section
        id="register-section"
        className="border-t border-slate-200 bg-slate-50 px-4 py-16 sm:px-6"
      >
        <FadeInSection className="mx-auto max-w-3xl space-y-8">
          <div className="text-center">
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">Event Registration</h2>
            <p className="mt-2 text-sm text-slate-600">
              All passes are free. Select a ticket category and complete the registration form.
            </p>
          </div>

          {!registrationAvailability.canRegister && registrationAvailability.reason && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Registration Unavailable</p>
                <p className="mt-0.5 text-amber-800">{registrationAvailability.reason}</p>
              </div>
            </div>
          )}

          {/* Ticket Categories */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold tracking-wide text-slate-700 uppercase">
              1. Select Ticket Category
            </h3>

            {tickets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                No ticket categories have been published for this event yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {tickets.map((ticket) => {
                  const isSelected = selectedTicketId === ticket.id;
                  const disabled = !ticket.isAvailable || !registrationAvailability.canRegister;

                  return (
                    <label
                      key={ticket.id}
                      className={`flex cursor-pointer flex-col justify-between rounded-xl border p-4 transition ${
                        disabled
                          ? 'cursor-not-allowed border-slate-200 bg-slate-100 opacity-70'
                          : isSelected
                            ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-100'
                            : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <input
                            type="radio"
                            name="ticketCategory"
                            value={ticket.id}
                            checked={isSelected}
                            disabled={disabled}
                            onChange={() => setSelectedTicketId(ticket.id)}
                            className="mt-1 text-indigo-600"
                          />
                          <div>
                            <p className="font-semibold text-slate-900">{ticket.name}</p>
                            {ticket.description && (
                              <p className="mt-0.5 text-xs text-slate-600">{ticket.description}</p>
                            )}
                          </div>
                        </div>
                        <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          Free
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-xs">
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <Ticket className="h-3.5 w-3.5" />
                          {ticket.isSoldOut ? (
                            <span className="font-medium text-rose-600">Sold Out</span>
                          ) : (
                            <span>{ticket.remainingSeats} seats remaining</span>
                          )}
                        </span>
                        <span className="text-slate-400">
                          Closes {new Date(ticket.registrationEnd).toLocaleDateString()}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dynamic Registration Form */}
          {registrationAvailability.canRegister && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
              <h3 className="mb-4 text-sm font-semibold tracking-wide text-slate-700 uppercase">
                2. Participant Details
              </h3>

              {(selectionError || registerMutation.isError) && (
                <div
                  role="alert"
                  className="mb-4 flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
                >
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {selectionError ??
                    getApiErrorMessage(registerMutation.error, 'Registration failed')}
                </div>
              )}

              <DynamicRegistrationForm
                fields={form.fields}
                submitLabel="Complete Free Registration"
                isSubmitting={registerMutation.isPending}
                onSubmitValues={handlePublicSubmit}
              />
            </div>
          )}
        </FadeInSection>
      </section>
    </div>
  );
}
