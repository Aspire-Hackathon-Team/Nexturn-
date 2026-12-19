export const STORAGE_KEY = 'nexturn_demo_state_v5';
export const AUTH_STORAGE_KEY = 'nexturn_demo_auth_v2';

export const TIMEZONE = 'Asia/Karachi';
export const TIMEZONE_LABEL = 'PKT';
export const TIMEZONE_OFFSET_LABEL = 'PKT (UTC+5)';

export const PK_CITIES = [
  'Karachi',
  'Lahore',
  'Islamabad',
  'Rawalpindi',
  'Multan',
  'Faisalabad',
  'Peshawar',
  'Quetta',
];

export const PK_PHONE_HINT = 'PK mobile: +92 300 1234567 or 0300-1234567';

export const BOOKING_SOURCES = {
  online: { label: 'Online', fullLabel: 'Online Booking', tone: 'indigo' },
  walk_in: { label: 'Walk-in', fullLabel: 'Walk-in Visit', tone: 'amber' },
};

export const BUSINESS_CATEGORIES = [
  {
    id: 'clinics',
    label: 'Doctors & Clinics',
    shortLabel: 'Clinics',
    description: 'Clinics, hospital OPDs, dental practices, dermatology, and specialist care.',
  },
  {
    id: 'salons',
    label: 'Salons & Beauty',
    shortLabel: 'Salons',
    description: 'Hair salons, beauty parlours, skincare studios, and grooming lounges.',
  },
];

export const APPOINTMENT_STATUSES = {
  pending: { label: 'Pending', tone: 'amber', description: 'Awaiting confirmation' },
  confirmed: { label: 'Confirmed', tone: 'indigo', description: 'Scheduled and confirmed' },
  checked_in: { label: 'Checked In', tone: 'navy', description: 'In queue for service' },
  in_service: { label: 'In Service', tone: 'indigo', description: 'Currently being served' },
  completed: { label: 'Completed', tone: 'emerald', description: 'Visit completed' },
  cancelled: { label: 'Cancelled', tone: 'rose', description: 'Appointment cancelled' },
  no_show: { label: 'No Show', tone: 'slate', description: 'Customer did not arrive' },
};

export const QUEUE_STATUSES = {
  waiting: { label: 'Waiting', tone: 'amber' },
  called: { label: 'Called', tone: 'indigo' },
  in_service: { label: 'In Service', tone: 'navy' },
  completed: { label: 'Completed', tone: 'emerald' },
  skipped: { label: 'Skipped', tone: 'rose' },
  no_show: { label: 'No Show', tone: 'slate' },
  cancelled: { label: 'Cancelled', tone: 'rose' },
};

export const QUEUE_RUN_STATES = {
  idle: { label: 'Not Started', tone: 'slate' },
  active: { label: 'Active', tone: 'emerald' },
  paused: { label: 'Paused', tone: 'amber' },
  delayed: { label: 'Delayed', tone: 'rose' },
};

export const DAYS_OF_WEEK = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

export const DAY_LABELS = {
  monday: 'Monday',
  tuesday: 'Tuesday',
  wednesday: 'Wednesday',
  thursday: 'Thursday',
  friday: 'Friday',
  saturday: 'Saturday',
  sunday: 'Sunday',
};

export const NOTIFICATION_TYPES = {
  booking_confirmed: 'Booking Confirmed',
  queue_updated: 'Queue Position Updated',
  turn_approaching: 'Turn Approaching',
  called: 'Token Called',
  rescheduled: 'Rescheduled',
  cancelled: 'Cancelled',
};
