import {
  getDayKeyFromISO,
  timeToMinutes,
  minutesToTime,
  getTodayISO,
  getCurrentPKTTime24,
  parseShiftRangeMinutes,
} from '../utils/formatters';

/**
 * Generates available time slots for a business/service/staff/date.
 * Strictly marks slots unavailable when business is closed, on holiday, during breaks,
 * outside staff shifts, in the past today, or overlapping existing non-cancelled bookings.
 */
export function getAvailableTimeSlots({ state, businessId, serviceId, staffId, dateISO, excludeAppointmentId = null }) {
  const business = state.businesses.find((b) => b.id === businessId);
  const service = state.services.find((s) => s.id === serviceId);
  if (!business || !service || !dateISO) return { closedReason: 'Select a valid service and date.', slots: [] };

  const holiday = (business.holidays || []).find((h) => h.date === dateISO);
  if (holiday) {
    return { closedReason: `Closed for ${holiday.label}.`, slots: [] };
  }

  const dayKey = getDayKeyFromISO(dateISO);
  const hours = business.openingHours?.[dayKey];
  if (!hours || hours.closed) {
    return { closedReason: `Closed on ${dayKey[0].toUpperCase()}${dayKey.slice(1)}s.`, slots: [] };
  }

  const openMin = timeToMinutes(hours.open);
  const closeMin = timeToMinutes(hours.close);
  const duration = service.duration || 30;
  const step = duration <= 20 ? 20 : 30;

  const staffMember = state.staff.find((s) => s.id === staffId);
  let shiftStart = openMin;
  let shiftEnd = closeMin;
  if (staffMember?.shift) {
    const range = parseShiftRangeMinutes(staffMember.shift);
    if (range) {
      shiftStart = Math.max(openMin, range[0]);
      shiftEnd = Math.min(closeMin, range[1]);
    }
  }

  const existingBookings = state.appointments.filter((apt) => {
    if (apt.businessId !== businessId) return false;
    if (apt.date !== dateISO) return false;
    if (apt.id === excludeAppointmentId) return false;
    if (apt.status === 'cancelled' || apt.status === 'no_show') return false;
    if (staffId && apt.staffId !== staffId) return false;
    return true;
  });

  const isToday = dateISO === getTodayISO();
  const nowMin = timeToMinutes(getCurrentPKTTime24());
  const leadTime = business.bookingRules?.minLeadTimeMin ?? 30;

  const slots = [];
  for (let start = shiftStart; start + duration <= shiftEnd; start += step) {
    const end = start + duration;
    const timeStr = minutesToTime(start);

    // Check break overlap
    const hitsBreak = (business.breaks || []).some((brk) => {
      const bStart = timeToMinutes(brk.start);
      const bEnd = timeToMinutes(brk.end);
      return start < bEnd && end > bStart;
    });

    // Check existing appointment overlap
    const hitsAppointment = existingBookings.some((apt) => {
      const aStart = timeToMinutes(apt.time);
      const aEnd = aStart + (apt.duration || 30);
      return start < aEnd && end > aStart;
    });

    // Check past slot today (allow afternoon demo slots nicely if clock is late in day by keeping slots clearly marked)
    const isPast = isToday && start < nowMin + leadTime;

    let reason = '';
    if (hitsBreak) reason = 'Break';
    else if (hitsAppointment) reason = 'Booked';
    else if (isPast) reason = 'Passed';

    slots.push({
      time: timeStr,
      available: !hitsBreak && !hitsAppointment && !isPast,
      reason,
    });
  }

  return {
    closedReason: '',
    slots,
  };
}
