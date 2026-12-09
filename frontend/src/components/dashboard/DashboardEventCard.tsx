import { motion } from 'framer-motion';
import {
  Calendar,
  ClipboardList,
  Edit3,
  ExternalLink,
  Globe,
  LayoutTemplate,
  MapPin,
  Ticket,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { resolveMediaUrl } from '../../services/eventApi';
import type { EventItem, EventStatus } from '../../types/event';

const STATUS_BADGE: Record<EventStatus, { pill: string; dot: string }> = {
  draft: {
    pill: 'border-amber-200 bg-amber-50 text-amber-800',
    dot: 'bg-amber-500',
  },
  published: {
    pill: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    dot: 'bg-emerald-500',
  },
  cancelled: {
    pill: 'border-rose-200 bg-rose-50 text-rose-800',
    dot: 'bg-rose-500',
  },
};

interface DashboardEventCardProps {
  event: EventItem;
}

export function DashboardEventCard({ event }: DashboardEventCardProps) {
  const badge = STATUS_BADGE[event.status];
  const bannerUrl = resolveMediaUrl(event.banner);
  const capacityPct =
    event.maxRegistrations && event.maxRegistrations > 0
      ? Math.min(100, Math.round((event.registeredCount / event.maxRegistrations) * 100))
      : null;

  return (
    <motion.article
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm transition hover:border-indigo-200 hover:shadow-md"
    >
      {/* Visual Cover Strip */}
      <div>
        <div className="relative h-20 w-full overflow-hidden bg-gradient-to-r from-indigo-600 via-violet-600 to-sky-500">
          {bannerUrl && (
            <img
              src={bannerUrl}
              alt={event.name}
              className="h-full w-full object-cover opacity-85"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent" />
          <div className="absolute inset-x-4 top-3 flex items-center justify-between gap-2">
            <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 shadow-xs backdrop-blur-xs">
              {event.category}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold capitalize shadow-xs ${badge.pill}`}
            >
              <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
              {event.status}
            </span>
          </div>
        </div>

        <div className="p-4 pb-3">
          <h3 className="truncate text-base font-bold text-slate-900">{event.name}</h3>

          <div className="mt-3 space-y-1.5 text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 text-indigo-500" />
              <span>
                {new Date(event.eventDate).toLocaleDateString()} • {event.startTime}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {event.locationType === 'online' ? (
                <Globe className="h-3.5 w-3.5 text-sky-500" />
              ) : (
                <MapPin className="h-3.5 w-3.5 text-violet-500" />
              )}
              <span className="truncate capitalize">
                {event.locationType}
                {event.venue?.city ? ` • ${event.venue.city}` : ''}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Users className="h-3.5 w-3.5 text-emerald-500" />
              <span>
                <strong className="font-semibold text-slate-900">{event.registeredCount}</strong>
                {event.maxRegistrations ? ` / ${event.maxRegistrations}` : ''} registrations
              </span>
            </div>
          </div>

          {capacityPct !== null && (
            <div className="mt-3">
              <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400 transition-all"
                  style={{ width: `${capacityPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Symmetrical 3x2 Studio Action Grid */}
      <div className="grid grid-cols-3 gap-1.5 border-t border-slate-100 bg-slate-50/70 p-3">
        <Link
          to={`/events/${event.id}/edit`}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
        >
          <Edit3 className="h-3 w-3 text-slate-500" />
          Edit
        </Link>
        <Link
          to={`/events/${event.id}/landing-page`}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 py-1.5 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100"
        >
          <LayoutTemplate className="h-3 w-3" />
          Page
        </Link>
        <Link
          to={`/events/${event.id}/form`}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2 py-1.5 text-[11px] font-semibold text-sky-700 transition hover:bg-sky-100"
        >
          <ClipboardList className="h-3 w-3" />
          Form
        </Link>
        <Link
          to={`/events/${event.id}/tickets`}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-violet-200 bg-violet-50 px-2 py-1.5 text-[11px] font-semibold text-violet-700 transition hover:bg-violet-100"
        >
          <Ticket className="h-3 w-3" />
          Tickets
        </Link>
        <Link
          to={`/events/${event.id}/participants`}
          className="inline-flex items-center justify-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] font-semibold text-amber-800 transition hover:bg-amber-100"
        >
          <Users className="h-3 w-3" />
          Attendees
        </Link>
        {event.status === 'published' ? (
          <Link
            to={`/event/${event.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2 py-1.5 text-[11px] font-semibold text-emerald-700 transition hover:bg-emerald-100"
          >
            Live
            <ExternalLink className="h-3 w-3" />
          </Link>
        ) : (
          <span className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-100 px-2 py-1.5 text-[11px] font-medium text-slate-400">
            Not Live
          </span>
        )}
      </div>
    </motion.article>
  );
}
