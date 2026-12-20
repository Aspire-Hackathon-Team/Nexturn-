/**
 * The API sends moments with their offset ("2027-01-04T05:00:00Z"). They are always shown in the
 * time zone of the business, not of the visitor.
 */
const part = (value, timeZone, options, locale = 'en-US') =>
  new Intl.DateTimeFormat(locale, { timeZone, ...options }).format(new Date(value));

/** The local date of a moment as YYYY-MM-DD. */
export const dateIn = (value, timeZone) =>
  part(value, timeZone, { year: 'numeric', month: '2-digit', day: '2-digit' }, 'en-CA');

export const todayIn = (timeZone) => dateIn(Date.now(), timeZone);

/** "PKT" for Pakistan, otherwise what the browser knows, such as "GMT+4". */
export function zoneLabel(timeZone) {
  if (timeZone === 'Asia/Karachi') return 'PKT';
  return (
    new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'short' })
      .formatToParts(new Date())
      .find((item) => item.type === 'timeZoneName')?.value ?? ''
  );
}

/** "3:30 PM" */
export const formatTime = (value, timeZone) =>
  value ? part(value, timeZone, { hour: 'numeric', minute: '2-digit' }) : '—';

/** YYYY-MM-DD to DD-MM-YYYY */
export const formatDate = (date) => (date ? date.split('-').reverse().join('-') : '—');

export const weekdayOf = (date, style = 'short') =>
  part(`${date}T12:00:00Z`, 'UTC', { weekday: style });

/** "04-01-2027 · 3:30 PM PKT" */
export const formatDateTime = (value, timeZone) =>
  value
    ? `${formatDate(dateIn(value, timeZone))} · ${formatTime(value, timeZone)} ${zoneLabel(timeZone)}`
    : '—';

/** When a visit takes place. Walk-ins have a date but no appointment time. */
export const formatVisitTime = (visit, timeZone) =>
  visit.starts_at ? formatDateTime(visit.starts_at, timeZone) : `${formatDate(visit.date)} · Walk-in`;

export function formatMoney(amount, currency = 'PKR') {
  if (amount === null || amount === undefined || amount === '') return 'Price on request';
  const value = Number(amount);
  const digits = value % 1 === 0 ? 0 : 2;
  const number = new Intl.NumberFormat('en-PK', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
  return currency === 'PKR' ? `Rs. ${number}` : `${currency} ${number}`;
}

/** The API sends an estimate as { min_minutes, max_minutes }, or null when there is none. */
export function formatWait(wait) {
  if (!wait) return '—';
  if (wait.max_minutes <= 0) return 'No wait';
  if (wait.min_minutes >= 120) return `~${Math.round(wait.min_minutes / 60)} hours`;
  if (wait.min_minutes === wait.max_minutes) return `~${wait.min_minutes} min`;
  return `${wait.min_minutes}–${wait.max_minutes} min`;
}

export const minutesSince = (value) =>
  value ? Math.max(0, Math.round((Date.now() - new Date(value)) / 60_000)) : 0;

export function formatRelative(value) {
  const minutes = minutesSince(value);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.floor(hours / 24)} d ago`;
}

/** Shifts of one professional as text: "Mon–Fri 9:00 AM – 5:00 PM" */
export function formatShifts(shifts = []) {
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const groups = new Map();
  for (const { weekday, starts_at, ends_at } of shifts) {
    const hours = `${formatTime12h(starts_at)} – ${formatTime12h(ends_at)}`;
    groups.set(hours, [...(groups.get(hours) ?? []), weekday]);
  }
  return [...groups]
    .map(([hours, list]) => {
      const sorted = [...list].sort();
      const inRow = sorted.length > 2 && sorted.at(-1) - sorted[0] === sorted.length - 1;
      const label = inRow
        ? `${days[sorted[0]]}–${days[sorted.at(-1)]}`
        : sorted.map((day) => days[day]).join(', ');
      return `${label} ${hours}`;
    })
    .join('; ');
}

/** The page of this website behind a full tracking link from the API. */
export const trackingPath = (url) => new URL(url).pathname;

export function addDaysISO(baseISO, offset) {
  const [y, m, d] = baseISO.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + offset));
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatDayMonth(isoDate) {
  if (!isoDate) return '—';
  const match = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[3]}-${match[2]}`;
  }
  return String(isoDate);
}

export function formatTime12h(time24) {
  if (!time24) return '—';
  const str = String(time24).trim();
  if (/\b(AM|PM)\b/i.test(str)) return str.toUpperCase();
  const [hStr, mStr] = str.split(':');
  let h = Number(hStr);
  if (Number.isNaN(h)) return str;
  const m = String(mStr || '00').padStart(2, '0');
  const suffix = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${suffix}`;
}

export function formatDuration(minutes) {
  const mins = Number(minutes || 0);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${h} hr` : `${h} hr ${rem} min`;
}

/**
 * Pakistani mobile number validation.
 * Accepts: +92 3XX XXXXXXX, +923XXXXXXXXX, 923XXXXXXXXX, 03XX-XXXXXXX, 03XXXXXXXXX
 */
export function isValidPakistanPhone(value, { allowLandline = false } = {}) {
  if (!value) return false;
  const cleaned = String(value).replace(/[\s\-()]/g, '');
  if (/^(?:\+92|92|0)3\d{9}$/.test(cleaned)) return true;
  if (allowLandline && /^(?:\+92|92|0)(?:21|42|51|61|41|91|81|22|24|48|52|55|71)\d{7,8}$/.test(cleaned)) {
    return true;
  }
  return false;
}

/**
 * Normalizes a valid Pakistani mobile number to +92 3XX XXXXXXX.
 * Preserves input if it cannot be normalized cleanly.
 */
export function formatPakistanPhone(value) {
  if (!value) return '';
  const cleaned = String(value).replace(/[\s\-()]/g, '');
  let national = '';
  if (cleaned.startsWith('+923') && cleaned.length === 13) {
    national = cleaned.slice(3);
  } else if (cleaned.startsWith('923') && cleaned.length === 12) {
    national = cleaned.slice(2);
  } else if (cleaned.startsWith('03') && cleaned.length === 11) {
    national = cleaned.slice(1);
  }
  if (national.length === 10 && national.startsWith('3')) {
    return `+92 ${national.slice(0, 3)} ${national.slice(3)}`;
  }
  return String(value).trim();
}

/**
 * Returns a safe https://wa.me/92... URL for WhatsApp contact.
 */
export function getWhatsAppUrl(phone, text = '') {
  if (!phone) return '';
  const cleaned = String(phone).replace(/\D/g, '');
  let intl = cleaned;
  if (cleaned.startsWith('03') && cleaned.length === 11) {
    intl = `92${cleaned.slice(1)}`;
  } else if (cleaned.startsWith('3') && cleaned.length === 10) {
    intl = `92${cleaned}`;
  } else if (cleaned.startsWith('0') && cleaned.length >= 10) {
    intl = `92${cleaned.slice(1)}`;
  }
  if (!intl.startsWith('92') || intl.length < 11) return '';
  const query = text ? `?text=${encodeURIComponent(text)}` : '';
  return `https://wa.me/${intl}${query}`;
}

export function getTelUrl(phone) {
  if (!phone) return '';
  const cleaned = String(phone).replace(/[^\d+]/g, '');
  return cleaned ? `tel:${cleaned}` : '';
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}

/** Figures in reports are null when there is nothing to measure. */
export const formatMinutes = (minutes) => (minutes === null || minutes === undefined ? '—' : `${Math.round(minutes)} min`);

/** 14 becomes "2 PM" */
export const formatHour = (hour) => `${hour % 12 || 12} ${hour < 12 ? 'AM' : 'PM'}`;
