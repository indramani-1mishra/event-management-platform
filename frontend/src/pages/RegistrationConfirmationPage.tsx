import { motion } from 'framer-motion';
import { ArrowLeft, Calendar, CheckCircle2, Mail, MapPin, Printer, Ticket } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { getConfirmationStorageKey } from '../services/publicRegistrationApi';
import type { RegistrationConfirmation } from '../types/registration';

function readStoredConfirmation(slug: string): RegistrationConfirmation | null {
  try {
    const raw = sessionStorage.getItem(getConfirmationStorageKey(slug));
    if (!raw) {
      return null;
    }
    return JSON.parse(raw) as RegistrationConfirmation;
  } catch {
    return null;
  }
}

export function RegistrationConfirmationPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const location = useLocation();
  const stateConfirmation = (location.state as { confirmation?: RegistrationConfirmation } | null)
    ?.confirmation;

  const confirmation = stateConfirmation ?? readStoredConfirmation(slug);

  if (!confirmation) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <h1 className="text-xl font-bold text-slate-900">Confirmation Not Found</h1>
          <p className="mt-2 text-sm text-slate-500">
            No recent registration details were found in this browser session.
          </p>
          <Link
            to={`/event/${slug}`}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-indigo-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Event Page
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="bg-grid-pattern min-h-screen bg-slate-50 px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-2xl overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-lg"
      >
        <div className="h-2 bg-gradient-to-r from-indigo-600 via-violet-600 to-emerald-500" />
        <div className="p-6 sm:p-10">
          <div className="text-center">
            <motion.div
              initial={{ scale: 0.6 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
              className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600 shadow-xs"
            >
              <CheckCircle2 className="h-9 w-9" />
            </motion.div>
            <h1 className="mt-4 text-2xl font-bold text-slate-900">Registration Confirmed!</h1>
            <p className="mt-1 text-sm text-slate-600">
              You are registered for <strong>{confirmation.eventName}</strong>.
            </p>

            <div className="mt-5 inline-block rounded-xl border border-indigo-200 bg-indigo-50 px-5 py-3">
              <p className="text-xs font-medium tracking-wide text-indigo-600 uppercase">
                Registration ID
              </p>
              <p className="mt-0.5 font-mono text-lg font-bold text-indigo-900">
                {confirmation.registrationId}
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm">
            <div className="flex items-center gap-2.5 text-slate-700">
              <Ticket className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                <strong>Ticket Tier:</strong> {confirmation.ticketCategoryName} (Free Pass)
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <Calendar className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                <strong>Date &amp; Time:</strong>{' '}
                {new Date(confirmation.eventDate).toLocaleDateString()} • {confirmation.startTime} –{' '}
                {confirmation.endTime}
              </span>
            </div>
            <div className="flex items-center gap-2.5 text-slate-700">
              <MapPin className="h-4 w-4 shrink-0 text-indigo-600" />
              <span>
                <strong>Location:</strong> {confirmation.locationLabel}
              </span>
            </div>
            {confirmation.participantEmail && (
              <div className="flex items-center gap-2.5 text-slate-700">
                <Mail className="h-4 w-4 shrink-0 text-indigo-600" />
                <span>
                  {confirmation.emailSent
                    ? `Confirmation sent to ${confirmation.participantEmail}`
                    : `Registered with ${confirmation.participantEmail}`}
                </span>
              </div>
            )}
          </div>

          <div className="mt-6 rounded-xl border border-slate-200 p-5">
            <h2 className="text-sm font-semibold text-slate-900">Submitted Participant Details</h2>
            <dl className="mt-3 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              {Object.entries(confirmation.participantDetails).map(([key, value]) => (
                <div key={key}>
                  <dt className="text-xs font-medium text-slate-500">{key}</dt>
                  <dd className="mt-0.5 font-medium text-slate-900">
                    {Array.isArray(value) ? value.join(', ') : String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
            <Link
              to={`/event/${confirmation.eventSlug}`}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Event Page
            </Link>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:brightness-110"
            >
              <Printer className="h-4 w-4" />
              Print Confirmation
            </button>
          </div>
        </div>
      </motion.div>
    </main>
  );
}
