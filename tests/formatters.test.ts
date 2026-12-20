import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  dateIn, formatDateTime, formatMoney, formatPakistanPhone, formatShifts, formatVisitTime, formatWait,
  isValidPakistanPhone, trackingPath,
} from '../src/utils/formatters.js';

const KARACHI = 'Asia/Karachi';

test('times are shown in the time zone of the business', () => {
  // 20:30 UTC is already the next day in Karachi.
  assert.equal(dateIn('2027-01-04T20:30:00Z', KARACHI), '2027-01-05');
  assert.equal(formatDateTime('2027-01-04T20:30:00Z', KARACHI), '05-01-2027 · 1:30 AM PKT');
});

test('a walk-in has no appointment time', () => {
  assert.equal(formatVisitTime({ starts_at: null, date: '2027-01-04' }, KARACHI), '04-01-2027 · Walk-in');
});

test('money uses the currency of the business', () => {
  assert.equal(formatMoney('1500.00', 'PKR'), 'Rs. 1,500');
  assert.equal(formatMoney('12.50', 'USD'), 'USD 12.50');
});

test('waiting times are ranges', () => {
  assert.equal(formatWait(null), '—');
  assert.equal(formatWait({ min_minutes: 0, max_minutes: 0 }), 'No wait');
  assert.equal(formatWait({ min_minutes: 1185, max_minutes: 1190 }), '~20 hours');
  assert.equal(formatWait({ min_minutes: 10, max_minutes: 20 }), '10–20 min');
});

test('days with the same shift are grouped', () => {
  const shift = (weekday: number) => ({ weekday, starts_at: '09:00:00', ends_at: '17:00:00' });
  assert.equal(formatShifts([0, 1, 2, 3, 4].map(shift)), 'Mon–Fri 9:00 AM – 5:00 PM');
  assert.equal(formatShifts([shift(0), shift(2)]), 'Mon, Wed 9:00 AM – 5:00 PM');
});

test('Pakistani mobile numbers are recognised', () => {
  assert.equal(isValidPakistanPhone('0300-1234567'), true);
  assert.equal(isValidPakistanPhone('12345'), false);
  assert.equal(formatPakistanPhone('0300-1234567').replace(/\s/g, ''), '+923001234567');
});

test('a tracking link opens inside this website', () => {
  assert.equal(trackingPath('https://nexturn.example/track/abc123'), '/track/abc123');
});
