import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Download,
  Mail,
  MapPin,
  Printer,
  QrCode,
  Ticket,
} from 'lucide-react';
import { QRCodeCanvas } from 'qrcode.react';
import { useRef } from 'react';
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
  const qrCanvasWrapperRef = useRef<HTMLDivElement | null>(null);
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

  const qrPayload = JSON.stringify({
    registrationId: confirmation.registrationId,
    eventSlug: confirmation.eventSlug,
    eventName: confirmation.eventName,
    ticketTier: confirmation.ticketCategoryName,
    participant: confirmation.participantName,
  });

  const handleDownloadTicketPng = (): void => {
    const qrCanvas = qrCanvasWrapperRef.current?.querySelector('canvas');
    if (!qrCanvas) {
      return;
    }

    const passCanvas = document.createElement('canvas');
    passCanvas.width = 720;
    passCanvas.height = 360;
    const ctx = passCanvas.getContext('2d');
    if (!ctx) {
      return;
    }

    // Background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, passCanvas.width, passCanvas.height);

    // Top accent bar
    ctx.fillStyle = '#4f46e5';
    ctx.fillRect(0, 0, passCanvas.width, 14);

    // Border
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, passCanvas.width - 2, passCanvas.height - 2);

    // Left pass details
    ctx.fillStyle = '#4f46e5';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText('EVENTCRAFT FREE ENTRY PASS', 36, 56);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText(confirmation.eventName.slice(0, 32), 36, 98);

    ctx.fillStyle = '#475569';
    ctx.font = '16px sans-serif';
    ctx.fillText(`Attendee: ${confirmation.participantName || 'Registered Guest'}`, 36, 144);
    ctx.fillText(`Ticket Tier: ${confirmation.ticketCategoryName} (Free)`, 36, 174);
    ctx.fillText(
      `Date: ${new Date(confirmation.eventDate).toLocaleDateString()} • ${confirmation.startTime}`,
      36,
      204
    );
    ctx.fillText(`Venue: ${confirmation.locationLabel.slice(0, 40)}`, 36, 234);

    ctx.fillStyle = '#312e81';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(confirmation.registrationId, 36, 294);

    ctx.fillStyle = '#64748b';
    ctx.font = '12px sans-serif';
    ctx.fillText('Present this QR pass at event check-in', 36, 322);

    // Right QR code panel
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(492, 42, 192, 276);
    ctx.drawImage(qrCanvas, 513, 66, 150, 150);

    ctx.fillStyle = '#475569';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(confirmation.registrationId, 588, 250);

    const dataUrl = passCanvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${confirmation.registrationId}-ticket.png`;
    link.click();
  };

  return (
    <main className="bg-grid-pattern min-h-screen bg-slate-50 px-4 py-12">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-3xl overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-lg"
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
          </div>

          {/* QR Code E-Ticket Pass */}
          <div className="mt-8 grid grid-cols-1 items-center gap-6 rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 via-white to-slate-50 p-5 sm:grid-cols-12 sm:p-6">
            <div className="space-y-2.5 sm:col-span-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-[11px] font-bold tracking-wide text-indigo-700 uppercase">
                <QrCode className="h-3.5 w-3.5" />
                Digital Entry Pass
              </span>
              <div>
                <p className="text-xs font-medium text-slate-500">Registration ID</p>
                <p className="font-mono text-xl font-extrabold text-indigo-950">
                  {confirmation.registrationId}
                </p>
              </div>
              <p className="text-xs leading-relaxed text-slate-600">
                Save or print this QR pass and present it at the check-in desk for{' '}
                <strong>{confirmation.ticketCategoryName}</strong>.
              </p>
            </div>

            <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:col-span-5">
              <div ref={qrCanvasWrapperRef}>
                <QRCodeCanvas
                  value={qrPayload}
                  size={136}
                  level="M"
                  bgColor="#ffffff"
                  fgColor="#0f172a"
                />
              </div>
              <span className="mt-2 font-mono text-[11px] font-semibold text-slate-500">
                {confirmation.registrationId}
              </span>
            </div>
          </div>

          <div className="mt-6 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm">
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
              className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Event Page
            </Link>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleDownloadTicketPng}
                className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
              >
                <Download className="h-4 w-4" />
                Download QR Ticket (PNG)
              </button>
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
        </div>
      </motion.div>
    </main>
  );
}
