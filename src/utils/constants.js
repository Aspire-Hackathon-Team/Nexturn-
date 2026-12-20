/** Suggestions for the city filter and forms. Any other city can be typed in forms. */
export const PK_CITIES = [
  'Karachi', 'Lahore', 'Islamabad', 'Rawalpindi', 'Multan', 'Faisalabad', 'Peshawar', 'Quetta', 'Abbottabad',
];

export const PK_PHONE_HINT = 'PK mobile: +92 300 1234567 or 0300-1234567';

export const BOOKING_SOURCES = {
  ONLINE: { label: 'Online', fullLabel: 'Online booking' },
  RECEPTION: { label: 'Reception', fullLabel: 'Booked by reception' },
  WALK_IN: { label: 'Walk-in', fullLabel: 'Walk-in visit' },
};

/** Every status a visit can have, as sent by the API. */
export const VISIT_STATUSES = {
  PENDING: { label: 'Pending', tone: 'amber' },
  CONFIRMED: { label: 'Confirmed', tone: 'indigo' },
  CHECKED_IN: { label: 'Waiting', tone: 'amber' },
  CALLED: { label: 'Called', tone: 'indigo' },
  IN_SERVICE: { label: 'In service', tone: 'navy' },
  SKIPPED: { label: 'Skipped', tone: 'rose' },
  COMPLETED: { label: 'Completed', tone: 'emerald' },
  CANCELLED: { label: 'Cancelled', tone: 'rose' },
  REJECTED: { label: 'Not accepted', tone: 'rose' },
  NO_SHOW: { label: 'No show', tone: 'slate' },
};

export const QUEUE_STATES = {
  NOT_STARTED: { label: 'Not started', tone: 'slate' },
  OPEN: { label: 'Active', tone: 'emerald' },
  PAUSED: { label: 'Paused', tone: 'amber' },
  CLOSED: { label: 'Closed', tone: 'slate' },
};

export const ROLES = { OWNER: 'Owner', RECEPTION: 'Reception', STAFF: 'Staff' };

/** The API counts weekdays from 0 = Monday. */
export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export const NOTIFICATION_EVENTS = {
  BOOKING_RECEIVED: 'Booking received',
  BOOKING_CONFIRMED: 'Booking confirmed',
  BOOKING_REJECTED: 'Booking rejected',
  RESCHEDULED: 'Rescheduled',
  CANCELLED: 'Cancelled',
  QUEUE_JOINED: 'Joined the queue',
  QUEUE_POSITION: 'Position updated',
  TURN_APPROACHING: 'Turn approaching',
  TOKEN_CALLED: 'Token called',
};
