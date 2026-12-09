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
    { to: `/events/${eventId}/edit`, step: '1', label: 'Details', icon: Edit3 },
    {
      to: `/events/${eventId}/landing-page`,
      step: '2',
      label: 'Landing Page',
      icon: LayoutTemplate,
    },
    { to: `/events/${eventId}/form`, step: '3', label: 'Reg. Form', icon: ClipboardList },
    { to: `/events/${eventId}/tickets`, step: '4', label: 'Ticket Tiers', icon: Ticket },
    { to: `/events/${eventId}/participants`, step: '5', label: 'Attendees & CSV', icon: Users },
  ];

  return (
    <nav
      aria-label="Event configuration workflow"
      className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-100 bg-white p-2.5 shadow-sm"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        {steps.map(({ to, step, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-600/20'
                  : 'text-slate-600 hover:bg-indigo-50/70 hover:text-indigo-700'
              }`
            }
          >
            <span className="inline-flex h-4.5 w-4.5 items-center justify-center rounded-full bg-current/15 text-[10px] font-bold">
              {step}
            </span>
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
          className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-100"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
          Open Public Page
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      )}
    </nav>
  );
}
