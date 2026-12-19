import { TIMEZONE, TIMEZONE_LABEL } from './constants';

export function getTodayISO() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

export function getCurrentPKTTime24() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(new Date());
  const hh = parts.find((p) => p.type === 'hour')?.value || '00';
  const mm = parts.find((p) => p.type === 'minute')?.value || '00';
  return `${hh === '24' ? '00' : hh}:${mm}`;
}

export function formatDateISO(date) {
  const d = date instanceof Date ? date : new Date(date);
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(d);
}

export function addDaysISO(baseISO, offset) {
  const [y, m, d] = baseISO.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + offset));
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Displays dates strictly in DD-MM-YYYY format.
 * Pass { weekday: true } for optional weekday prefix (e.g. "Sat, 19-12-2026").
 */
export function formatDisplayDate(isoDate, options = {}) {
  if (!isoDate) return '—';
  const match = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const [, y, m, d] = match;
    const base = `${d}-${m}-${y}`;
    if (options.weekday) {
      const date = new Date(Date.UTC(Number(y), Number(m) - 1, Number(d), 12, 0, 0));
      const wd = new Intl.DateTimeFormat('en-GB', {
        timeZone: TIMEZONE,
        weekday: typeof options.weekday === 'string' ? options.weekday : 'short',
      }).format(date);
      return `${wd}, ${base}`;
    }
    return base;
  }
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return String(isoDate);
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).formatToParts(parsed);
  const day = parts.find((p) => p.type === 'day')?.value || '01';
  const month = parts.find((p) => p.type === 'month')?.value || '01';
  const year = parts.find((p) => p.type === 'year')?.value || '2026';
  return `${day}-${month}-${year}`;
}

export function formatDayMonth(isoDate) {
  if (!isoDate) return '—';
  const match = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    return `${match[3]}-${match[2]}`;
  }
  return String(isoDate);
}

export function formatWeekdayShort(isoDate) {
  if (!isoDate) return '—';
  const match = String(isoDate).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return '—';
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]), 12, 0, 0));
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TIMEZONE,
    weekday: 'short',
  }).format(date);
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

export function formatShift12h(shift) {
  if (!shift) return '—';
  const match = String(shift).match(/^(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})$/);
  if (match) {
    return `${formatTime12h(match[1])} – ${formatTime12h(match[2])}`;
  }
  return String(shift);
}

/**
 * Parses either 24h ("09:00 – 17:00") or 12h ("9:00 AM – 5:00 PM") shift strings
 * into [startMinutes, endMinutes] for slot generation.
 */
export function parseShiftRangeMinutes(shift) {
  if (!shift) return null;
  const parts = String(shift).split(/\s*[–-]\s*/);
  if (parts.length !== 2) return null;
  const start = parseAnyTimeToMinutes(parts[0]);
  const end = parseAnyTimeToMinutes(parts[1]);
  if (start === null || end === null) return null;
  return [start, end];
}

function parseAnyTimeToMinutes(raw) {
  const s = String(raw || '').trim();
  const ampmMatch = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (ampmMatch) {
    let h = Number(ampmMatch[1]);
    const m = Number(ampmMatch[2]);
    const suffix = ampmMatch[3].toUpperCase();
    if (suffix === 'PM' && h < 12) h += 12;
    if (suffix === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  }
  const match24 = s.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    return Number(match24[1]) * 60 + Number(match24[2]);
  }
  return null;
}

/**
 * Formats currency in Pakistani Rupees (PKR), e.g., Rs. 1,500
 */
export function formatCurrency(amount) {
  const value = Number(amount || 0);
  const formatted = new Intl.NumberFormat('en-PK', {
    minimumFractionDigits: value % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
  return `Rs. ${formatted}`;
}

export function formatDuration(minutes) {
  const mins = Number(minutes || 0);
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${h} hr` : `${h} hr ${rem} min`;
}

export function formatTimestampTime(isoString, includeZone = false) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  const timeStr = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(date);
  return includeZone ? `${timeStr} ${TIMEZONE_LABEL}` : timeStr;
}

export function formatTimestampDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return `${formatDisplayDate(isoString)}, ${formatTimestampTime(isoString, true)}`;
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

export function formatRelativeMinutes(isoString, nowMs = Date.now()) {
  if (!isoString) return '—';
  const diffMs = Math.max(0, nowMs - new Date(isoString).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'Just now';
  if (mins === 1) return '1 min ago';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.floor(mins / 60);
  return `${hours}h ${mins % 60}m ago`;
}

export function getMinutesWaiting(joinedAtISO, nowMs = Date.now()) {
  if (!joinedAtISO) return 0;
  const diffMs = Math.max(0, nowMs - new Date(joinedAtISO).getTime());
  return Math.max(0, Math.round(diffMs / 60000));
}

export function formatWaitRange(minMins, maxMins) {
  if (maxMins <= 0) return 'Up next';
  if (minMins === maxMins) return `~${minMins} min`;
  return `${minMins}–${maxMins} min`;
}

export function timeToMinutes(time24) {
  const [h, m] = time24.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(totalMinutes) {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getDayKeyFromISO(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const wd = new Intl.DateTimeFormat('en-US', {
    timeZone: TIMEZONE,
    weekday: 'long',
  })
    .format(date)
    .toLowerCase();
  return wd;
}

export function generateId(prefix = 'id') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function generateBookingRef(prefix = 'NXT') {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `${prefix}-${code}`;
}

export function exportRowsToCSV(filename, columns, rows) {
  const escape = (val) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const header = columns.map((c) => escape(c.label)).join(',');
  const lines = rows.map((row) => columns.map((c) => escape(c.value(row))).join(','));
  const csv = [header, ...lines].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');
}
