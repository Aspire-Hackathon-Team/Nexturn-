/**
 * Centralized, typed REST endpoint definitions for NexTurn.
 *
 * NOTE: NexTurn currently ships as a frontend-only Vite SPA without a live backend server.
 * These endpoint contracts align 1:1 with the existing domain operations inside the app
 * and are served by the mock API adapter (and MSW handlers) until VITE_API_URL points
 * to a live backend service.
 */

export const AUTH_ENDPOINTS = {
  LOGIN_CUSTOMER: '/auth/customer/login',
  REGISTER_CUSTOMER: '/auth/customer/register',
  LOGOUT_CUSTOMER: '/auth/customer/logout',
  LOGIN_ADMIN: '/auth/admin/login',
  LOGOUT_ADMIN: '/auth/admin/logout',
  REFRESH: '/auth/refresh',
  ME: '/auth/me',
  PROFILE: '/auth/profile',
  SAVED_BUSINESSES: (businessId: string) => `/auth/saved-businesses/${encodeURIComponent(businessId)}`,
} as const;

export const BUSINESS_ENDPOINTS = {
  LIST: '/businesses',
  DETAILS: (businessId: string) => `/businesses/${encodeURIComponent(businessId)}`,
  UPDATE: (businessId: string) => `/businesses/${encodeURIComponent(businessId)}`,
  AVAILABILITY: (businessId: string) => `/businesses/${encodeURIComponent(businessId)}/availability`,
} as const;

export const SERVICE_ENDPOINTS = {
  LIST: '/services',
  BY_BUSINESS: (businessId: string) => `/businesses/${encodeURIComponent(businessId)}/services`,
  CREATE: '/services',
  DETAILS: (serviceId: string) => `/services/${encodeURIComponent(serviceId)}`,
  UPDATE: (serviceId: string) => `/services/${encodeURIComponent(serviceId)}`,
  DELETE: (serviceId: string) => `/services/${encodeURIComponent(serviceId)}`,
} as const;

export const STAFF_ENDPOINTS = {
  LIST: '/staff',
  BY_BUSINESS: (businessId: string) => `/businesses/${encodeURIComponent(businessId)}/staff`,
  CREATE: '/staff',
  DETAILS: (staffId: string) => `/staff/${encodeURIComponent(staffId)}`,
  UPDATE: (staffId: string) => `/staff/${encodeURIComponent(staffId)}`,
  DELETE: (staffId: string) => `/staff/${encodeURIComponent(staffId)}`,
} as const;

export const CUSTOMER_ENDPOINTS = {
  LIST: '/customers',
  CREATE: '/customers',
  DETAILS: (customerId: string) => `/customers/${encodeURIComponent(customerId)}`,
  UPDATE: (customerId: string) => `/customers/${encodeURIComponent(customerId)}`,
} as const;

export const APPOINTMENT_ENDPOINTS = {
  LIST: '/appointments',
  CREATE: '/appointments',
  DETAILS: (appointmentId: string) => `/appointments/${encodeURIComponent(appointmentId)}`,
  UPDATE: (appointmentId: string) => `/appointments/${encodeURIComponent(appointmentId)}`,
  CANCEL: (appointmentId: string) => `/appointments/${encodeURIComponent(appointmentId)}/cancel`,
} as const;

export const QUEUE_ENDPOINTS = {
  ENTRIES: '/queue/entries',
  STATES: '/queue/states',
  SUMMARY: (businessId: string) => `/queue/businesses/${encodeURIComponent(businessId)}/summary`,
  STATE: (businessId: string) => `/queue/businesses/${encodeURIComponent(businessId)}/state`,
  CALL_NEXT: (businessId: string) => `/queue/businesses/${encodeURIComponent(businessId)}/call-next`,
  WALK_IN: (businessId: string) => `/queue/businesses/${encodeURIComponent(businessId)}/walk-in`,
  STEP_SIMULATION: (businessId: string) => `/queue/businesses/${encodeURIComponent(businessId)}/simulate-step`,
  ENTRY_STATUS: (entryId: string) => `/queue/entries/${encodeURIComponent(entryId)}/status`,
  ENTRY_PRIORITY: (entryId: string) => `/queue/entries/${encodeURIComponent(entryId)}/priority`,
  TRACK_TOKEN: (token: string) => `/queue/track/${encodeURIComponent(token)}`,
} as const;

export const NOTIFICATION_ENDPOINTS = {
  LIST: '/notifications',
  MARK_READ: (notificationId: string) => `/notifications/${encodeURIComponent(notificationId)}/read`,
  MARK_ALL_READ: '/notifications/read-all',
  SEND_DEMO_CHANNEL: '/notifications/demo-dispatch',
} as const;

export const REVIEW_ENDPOINTS = {
  LIST: '/reviews',
  CREATE: '/reviews',
} as const;

export const ACTIVITY_ENDPOINTS = {
  LIST: '/activity-logs',
} as const;

export const SETTINGS_ENDPOINTS = {
  DEMO_PREFERENCES: '/settings/demo-preferences',
  RESET_DEMO_DATA: '/settings/reset-demo',
  STATE_SNAPSHOT: '/settings/snapshot',
} as const;

export const UPLOAD_ENDPOINTS = {
  SINGLE: '/uploads',
  MULTIPLE: '/uploads/batch',
} as const;
