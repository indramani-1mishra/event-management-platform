import { Calendar, ExternalLink, Globe, MapPin, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EventItem, EventStatus } from '../../types/event';

const STATUS_BADGE: Record<EventStatus, string> = {
  draft: 'bg-amber-100 text-amber-800',
  published: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-rose-100 text-rose-800',
};

interface DashboardEventCardProps {
  event: EventItem;
}

export function DashboardEventCard({ event }: DashboardEventCardProps) {
  return (
    <article className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="text-xs font-medium text-indigo-600">{event.category}</span>
            <h3 className="truncate text-base font-semibold text-slate-900">{event.name}</h3>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${STATUS_BADGE[event.status]}`}
          >
            {event.status}
          </span>
        </div>

        <div className="mt-3 space-y-1 text-xs text-slate-500">
          <div className="flex items-center gap-1.5">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <span>
              {new Date(event.eventDate).toLocaleDateString()} • {event.startTime}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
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
          <div className="flex items-center gap-1.5">
            <Users className="h-3.5 w-3.5 text-slate-400" />
            <span>
              {event.registeredCount}
              {event.maxRegistrations ? ` / ${event.maxRegistrations}` : ''} registrations
            </span>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
        <Link
          to={`/events/${event.id}/edit`}
          className="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Manage
        </Link>
        <Link
          to={`/events/${event.id}/landing-page`}
          className="rounded-md border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100"
        >
          Page
        </Link>
        <Link
          to={`/events/${event.id}/tickets`}
          className="rounded-md border border-violet-200 bg-violet-50 px-2.5 py-1 text-xs font-medium text-violet-700 hover:bg-violet-100"
        >
          Tickets
        </Link>
        <Link
          to={`/events/${event.id}/participants`}
          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
        >
          Participants
        </Link>
        {event.status === 'published' && (
          <Link
            to={`/event/${event.slug}`}
            target="_blank"
            rel="noreferrer"
            className="ml-auto inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:underline"
          >
            Live <ExternalLink className="h-3 w-3" />
          </Link>
        )}
      </div>
    </article>
  );
}
