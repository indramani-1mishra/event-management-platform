import type { EventItem } from './event';

export interface DashboardStats {
  totalEvents: number;
  activeEvents: number;
  totalRegistrations: number;
  upcomingEventsCount: number;
  pastEventsCount: number;
}

export interface RecentRegistrationItem {
  id: string;
  registrationId: string;
  participantName: string;
  participantEmail: string;
  eventId: string;
  eventName: string;
  eventSlug: string;
  ticketCategoryName: string;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
}

export interface OrganizationDashboardData {
  stats: DashboardStats;
  upcomingEvents: EventItem[];
  pastEvents: EventItem[];
  recentRegistrations: RecentRegistrationItem[];
}
