import { motion } from 'framer-motion';
import { Calendar, ExternalLink, Globe, MapPin, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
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
  const capacityPct =
    event.maxRegistrations && event.maxRegistrations > 0
      ? Math.min(100, Math.round((event.registeredCount / event.maxRegistrations) * 100))
      : null;

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-md"
    >
      <div>
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0">
            <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
              {event.category}
            </span>
            <h3 className="mt-1.5 truncate text-base font-semibold text-slate-900">{event.name}</h3>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${badge.pill}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
            {event.status}
          </span>
        </div>

        <div className="mt-3.5 space-y-1.5 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span>
              {new Date(event.eventDate).toLocaleDateString()} • {event.startTime}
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
          <div className="flex items-center gap-2">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            <span>
              <strong className="font-semibold text-slate-700">{event.registeredCount}</strong>
              {event.maxRegistrations ? ` / ${event.maxRegistrations}` : ''} registrations
            </span>
          </div>
        </div>

        {capacityPct !== null && (
          <div className="mt-3">
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all"
                style={{ width: `${capacityPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3.5">
        <Link
          to={`/events/${event.id}/edit`}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          Manage
        </Link>
        <Link
          to={`/events/${event.id}/landing-page`}
          className="rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100"
        >
          Page
        </Link>
        <Link
          to={`/events/${event.id}/tickets`}
          className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700 transition hover:bg-violet-100"
        >
          Tickets
        </Link>
        <Link
          to={`/events/${event.id}/participants`}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
        >
          Attendees
        </Link>
        {event.status === 'published' && (
          <Link
            to={`/event/${event.slug}`}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
          >
            Live <ExternalLink className="h-3 w-3" />
          </Link>
        )}
      </div>
    </motion.article>
  );
}
