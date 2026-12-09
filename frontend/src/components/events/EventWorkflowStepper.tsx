import { ClipboardList, Edit3, ExternalLink, LayoutTemplate, Ticket, Users } from 'lucide-react';
import { Link, NavLink } from 'react-router-dom';
import type { EventStatus } from '../../types/event';

interface EventWorkflowStepperProps {
  eventId: string;
  slug?: string;
  status?: EventStatus;
}

export function EventWorkflowStepper({ eventId, slug, status }: EventWorkflowStepperProps) {
  const steps = [
    { to: `/events/${eventId}/edit`, label: '1. Event Details', icon: Edit3 },
    { to: `/events/${eventId}/landing-page`, label: '2. Landing Page', icon: LayoutTemplate },
    { to: `/events/${eventId}/form`, label: '3. Form Builder', icon: ClipboardList },
    { to: `/events/${eventId}/tickets`, label: '4. Ticket Tiers', icon: Ticket },
    { to: `/events/${eventId}/participants`, label: '5. Participants', icon: Users },
  ];

  return (
    <nav
      aria-label="Event configuration workflow"
      className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white p-2.5 shadow-xs"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {steps.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </NavLink>
        ))}
      </div>

      {slug && status === 'published' && (
        <Link
          to={`/event/${slug}`}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
        >
          Live Page
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      )}
    </nav>
  );
}
