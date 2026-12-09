import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Building2,
  CalendarCheck2,
  CalendarX2,
  CheckCircle2,
  Clock,
  Share2,
  Ticket,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { DynamicRegistrationForm } from '../components/forms/DynamicRegistrationForm';
import { LandingPageRenderer } from '../components/landing/LandingPageRenderer';
import { FadeInSection } from '../components/ui/MotionPrimitives';
import { CardGridSkeleton } from '../components/ui/Skeleton';
import { getApiErrorMessage } from '../services/authApi';
import { resolveMediaUrl } from '../services/eventApi';
import { getPublicEventBySlug } from '../services/publicEventApi';
import { getConfirmationStorageKey, registerForEvent } from '../services/publicRegistrationApi';
import type { DynamicFormValues } from '../types/registrationForm';
import type { TicketCategoryItem } from '../types/ticket';

function getTicketStatusBadge(ticket: TicketCategoryItem): {
  label: string;
  classes: string;
} {
  if (ticket.isSoldOut) {
    return { label: 'Sold Out', classes: 'border-rose-200 bg-rose-50 text-rose-700' };
  }
  if (!ticket.isActive) {
    return { label: 'Paused', classes: 'border-slate-200 bg-slate-100 text-slate-600' };
  }

  const now = Date.now();
  const startMs = new Date(ticket.registrationStart).getTime();
  const endMs = new Date(ticket.registrationEnd).getTime();

  if (now < startMs) {
    return {
      label: `Opens ${new Date(ticket.registrationStart).toLocaleDateString()}`,
      classes: 'border-amber-200 bg-amber-50 text-amber-800',
    };
  }
  if (now > endMs) {
    return { label: 'Window Closed', classes: 'border-slate-200 bg-slate-100 text-slate-600' };
  }
  return { label: 'Available', classes: 'border-emerald-200 bg-emerald-50 text-emerald-700' };
}

export function PublicEventPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [selectedTicketId, setSelectedTicketId] = useState<string>('');
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  const handleShareLink = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // Ignore clipboard failures in restricted browser contexts
    }
  };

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
      <main className="bg-saas-canvas min-h-screen px-4 py-10">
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
      <main className="bg-saas-canvas flex min-h-screen items-center justify-center px-4">
        <div className="max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <CalendarX2 className="mx-auto h-12 w-12 text-slate-400" />
          <h1 className="mt-4 text-xl font-bold text-slate-900">Event Not Found</h1>
          <p className="mt-2 text-sm text-slate-500">
            This event may not exist, may not be published yet, or is no longer available.
          </p>
          <Link
            to="/"
            className="mt-6 inline-block rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:brightness-110"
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
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            {orgLogoUrl ? (
              <img
                src={orgLogoUrl}
                alt={organization.name}
                className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 object-cover shadow-2xs"
              />
            ) : (
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-2xs"
                style={{ backgroundColor: landingPage.theme.primaryColor }}
              >
                <Building2 className="h-5 w-5" />
              </div>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-slate-900">{event.name}</p>
              <p className="truncate text-xs text-slate-500">Hosted by {organization.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleShareLink()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Share2 className="h-3.5 w-3.5" />
              {copiedLink ? 'Copied!' : 'Share'}
            </button>
            <button
              type="button"
              onClick={scrollToRegistration}
              className="shrink-0 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:brightness-110 sm:text-sm"
              style={{
                background: `linear-gradient(135deg, ${landingPage.theme.primaryColor}, ${landingPage.theme.secondaryColor})`,
              }}
            >
              {registrationAvailability.canRegister ? 'Register Now' : 'View Tickets'}
            </button>
          </div>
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
        className="bg-saas-canvas border-t border-slate-200/80 px-4 py-16 sm:px-6"
      >
        <FadeInSection className="mx-auto max-w-4xl space-y-8">
          <div className="text-center">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{
                backgroundColor: `${landingPage.theme.primaryColor}16`,
                color: landingPage.theme.primaryColor,
              }}
            >
              <Ticket className="h-3.5 w-3.5" />
              Free Event Passes
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              Event Registration
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              All passes are free. Select an open ticket category and complete the registration
              form.
            </p>
          </div>

          {!registrationAvailability.canRegister && registrationAvailability.reason && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 p-4 text-sm text-amber-900 shadow-xs"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-bold">Registration Currently Unavailable</p>
                <p className="mt-0.5 text-amber-800">{registrationAvailability.reason}</p>
              </div>
            </div>
          )}

          {/* Ticket Categories */}
          <div className="space-y-3.5">
            <h3 className="text-xs font-bold tracking-wider text-slate-600 uppercase">
              1. Select Ticket Category
            </h3>

            {tickets.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
                No ticket categories have been published for this event yet.
              </div>
            ) : (
              <div
                className={`grid grid-cols-1 gap-4 ${
                  tickets.length === 1 ? 'mx-auto max-w-xl' : 'sm:grid-cols-2'
                }`}
              >
                {tickets.map((ticket) => {
                  const isSelected = selectedTicketId === ticket.id;
                  const disabled = !ticket.isAvailable || !registrationAvailability.canRegister;
                  const statusBadge = getTicketStatusBadge(ticket);
                  const fillPct =
                    ticket.quantity > 0
                      ? Math.min(100, Math.round((ticket.registeredCount / ticket.quantity) * 100))
                      : 0;

                  return (
                    <motion.label
                      key={ticket.id}
                      whileHover={disabled ? undefined : { y: -2 }}
                      transition={{ duration: 0.18 }}
                      className={`flex flex-col justify-between rounded-2xl border p-5 shadow-xs transition ${
                        disabled
                          ? 'cursor-not-allowed border-slate-200 bg-white/70 opacity-80'
                          : isSelected
                            ? 'cursor-pointer border-indigo-600 bg-white ring-2 ring-indigo-500/20'
                            : 'cursor-pointer border-slate-200 bg-white hover:border-indigo-300'
                      }`}
                      style={
                        isSelected && !disabled
                          ? { borderColor: landingPage.theme.primaryColor }
                          : undefined
                      }
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2.5">
                          <div className="flex items-start gap-3">
                            <input
                              type="radio"
                              name="ticketCategory"
                              value={ticket.id}
                              checked={isSelected}
                              disabled={disabled}
                              onChange={() => setSelectedTicketId(ticket.id)}
                              className="mt-1 h-4 w-4 text-indigo-600"
                            />
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold text-slate-900">{ticket.name}</p>
                                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                                  Free
                                </span>
                              </div>
                              {ticket.description && (
                                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                                  {ticket.description}
                                </p>
                              )}
                            </div>
                          </div>
                          <span
                            className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadge.classes}`}
                          >
                            {ticket.isAvailable && <CheckCircle2 className="h-3 w-3" />}
                            {statusBadge.label}
                          </span>
                        </div>

                        <div className="mt-4">
                          <div className="mb-1.5 flex items-center justify-between text-xs">
                            <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                              <Ticket className="h-3.5 w-3.5 text-indigo-500" />
                              {ticket.isSoldOut ? (
                                <span className="font-semibold text-rose-600">Sold Out</span>
                              ) : (
                                <span>
                                  {ticket.remainingSeats} of {ticket.quantity} seats remaining
                                </span>
                              )}
                            </span>
                          </div>
                          <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${fillPct}%`,
                                backgroundColor: landingPage.theme.primaryColor,
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-400" />
                          Starts {new Date(ticket.registrationStart).toLocaleString()}
                        </span>
                        <span>Closes {new Date(ticket.registrationEnd).toLocaleString()}</span>
                      </div>
                    </motion.label>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dynamic Registration Form */}
          {registrationAvailability.canRegister && (
            <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-md">
              <div
                className="h-1.5 w-full"
                style={{
                  background: `linear-gradient(90deg, ${landingPage.theme.primaryColor}, ${landingPage.theme.secondaryColor})`,
                }}
              />
              <div className="p-6 sm:p-8">
                <h3 className="mb-5 text-xs font-bold tracking-wider text-slate-600 uppercase">
                  2. Participant Details
                </h3>

                {(selectionError || registerMutation.isError) && (
                  <div
                    role="alert"
                    className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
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
            </div>
          )}
        </FadeInSection>
      </section>

      <footer className="border-t border-slate-200 bg-white px-4 py-5 text-center text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <CalendarCheck2 className="h-3.5 w-3.5 text-indigo-500" />
          Powered by <strong className="font-semibold text-slate-700">EventCraft</strong> • Hosted
          by {organization.name}
        </span>
      </footer>
    </div>
  );
}
