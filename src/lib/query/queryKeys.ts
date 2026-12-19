import type { ListQueryParams } from '../api/types.ts';

/**
 * Strongly typed query key factories for every NexTurn feature.
 * Never include auth tokens, passwords, or secrets in query keys.
 */

export const authKeys = {
  all: ['auth'] as const,
  me: () => [...authKeys.all, 'me'] as const,
  profile: () => [...authKeys.all, 'profile'] as const,
};

export const businessKeys = {
  all: ['businesses'] as const,
  lists: () => [...businessKeys.all, 'list'] as const,
  list: (params?: ListQueryParams) => [...businessKeys.lists(), params ?? {}] as const,
  details: () => [...businessKeys.all, 'detail'] as const,
  detail: (businessId: string) => [...businessKeys.details(), businessId] as const,
  availability: (params: {
    businessId: string;
    serviceId?: string;
    staffId?: string;
    dateISO?: string;
    excludeAppointmentId?: string | null;
  }) => [...businessKeys.all, 'availability', params] as const,
};

export const serviceKeys = {
  all: ['services'] as const,
  lists: () => [...serviceKeys.all, 'list'] as const,
  list: (params?: ListQueryParams) => [...serviceKeys.lists(), params ?? {}] as const,
  byBusiness: (businessId: string) => [...serviceKeys.all, 'business', businessId] as const,
  detail: (serviceId: string) => [...serviceKeys.all, 'detail', serviceId] as const,
};

export const staffKeys = {
  all: ['staff'] as const,
  lists: () => [...staffKeys.all, 'list'] as const,
  list: (params?: ListQueryParams) => [...staffKeys.lists(), params ?? {}] as const,
  byBusiness: (businessId: string) => [...staffKeys.all, 'business', businessId] as const,
  detail: (staffId: string) => [...staffKeys.all, 'detail', staffId] as const,
};

export const customerKeys = {
  all: ['customers'] as const,
  lists: () => [...customerKeys.all, 'list'] as const,
  list: (params?: ListQueryParams) => [...customerKeys.lists(), params ?? {}] as const,
  detail: (customerId: string) => [...customerKeys.all, 'detail', customerId] as const,
};

export const appointmentKeys = {
  all: ['appointments'] as const,
  lists: () => [...appointmentKeys.all, 'list'] as const,
  list: (params?: ListQueryParams) => [...appointmentKeys.lists(), params ?? {}] as const,
  detail: (appointmentId: string) => [...appointmentKeys.all, 'detail', appointmentId] as const,
};

export const queueKeys = {
  all: ['queue'] as const,
  entries: () => [...queueKeys.all, 'entries'] as const,
  states: () => [...queueKeys.all, 'states'] as const,
  summary: (businessId: string) => [...queueKeys.all, 'summary', businessId] as const,
  track: (token: string) => [...queueKeys.all, 'track', token.trim().toUpperCase()] as const,
};

export const notificationKeys = {
  all: ['notifications'] as const,
  lists: () => [...notificationKeys.all, 'list'] as const,
  list: (params?: { businessId?: string; unreadOnly?: boolean }) =>
    [...notificationKeys.lists(), params ?? {}] as const,
  unreadCount: (businessId?: string) =>
    [...notificationKeys.all, 'unread-count', businessId ?? 'all'] as const,
};

export const reviewKeys = {
  all: ['reviews'] as const,
  lists: () => [...reviewKeys.all, 'list'] as const,
  list: (businessId?: string) => [...reviewKeys.lists(), { businessId: businessId ?? 'all' }] as const,
};

export const activityKeys = {
  all: ['activity-logs'] as const,
  lists: () => [...activityKeys.all, 'list'] as const,
  list: (businessId?: string) => [...activityKeys.lists(), { businessId: businessId ?? 'all' }] as const,
};

export const settingsKeys = {
  all: ['settings'] as const,
  demoPreferences: () => [...settingsKeys.all, 'demo-preferences'] as const,
  snapshot: () => [...settingsKeys.all, 'snapshot'] as const,
};

/** Feature-specific staleTimes aligned with real-time queue UX requirements. */
export const STALE_TIMES = {
  STATIC_CONFIG: 60 * 60 * 1000, // 60 min
  BUSINESSES: 5 * 60 * 1000, // 5 min
  SERVICES: 5 * 60 * 1000, // 5 min
  STAFF: 2 * 60 * 1000, // 2 min
  USER_PROFILE: 5 * 60 * 1000, // 5 min
  REVIEWS: 2 * 60 * 1000, // 2 min
  CUSTOMERS: 60 * 1000, // 1 min
  APPOINTMENTS: 30 * 1000, // 30 sec
  NOTIFICATIONS: 30 * 1000, // 30 sec
  AVAILABILITY: 15 * 1000, // 15 sec
  QUEUE: 10 * 1000, // 10 sec
} as const;
