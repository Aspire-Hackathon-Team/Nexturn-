/**
 * Deterministic queue computation helpers.
 * Ensures admin live queue and customer queue tracker always derive from the same state.
 */

export function sortWaitingQueue(entries) {
  return [...entries].sort((a, b) => {
    if (Boolean(a.priority) !== Boolean(b.priority)) {
      return a.priority ? -1 : 1;
    }
    return (a.positionOrder ?? 0) - (b.positionOrder ?? 0);
  });
}

export function getBusinessQueueSummary(state, businessId) {
  const business = state.businesses.find((b) => b.id === businessId);
  const queueState = state.queueStates[businessId] || {
    status: 'idle',
    lastUpdatedAt: new Date().toISOString(),
    delayMessage: '',
  };

  const entries = state.queueEntries.filter((e) => e.businessId === businessId);
  const serving = entries.find((e) => e.status === 'in_service') || null;
  const called = entries.find((e) => e.status === 'called') || null;
  const activeCurrent = serving || called || null;

  const waiting = sortWaitingQueue(entries.filter((e) => e.status === 'waiting'));
  const skipped = entries.filter((e) => e.status === 'skipped');
  const completed = entries
    .filter((e) => e.status === 'completed')
    .sort((a, b) => new Date(b.completedAt || 0) - new Date(a.completedAt || 0));
  const noShow = entries.filter((e) => e.status === 'no_show');
  const cancelled = entries.filter((e) => e.status === 'cancelled');

  const avgStaffCount = Math.max(
    1,
    state.staff.filter((s) => s.businessId === businessId && s.available).length
  );
  const buffer = business?.queueRules?.avgServiceBufferMin ?? 3;
  const delayAdd = queueState.status === 'delayed' ? Math.max(5, business?.queueRules?.delayNoticeMin || 10) : 0;

  const avgServiceMin =
    waiting.length > 0
      ? Math.round(waiting.reduce((acc, e) => acc + (e.estimatedDurationMin || 20), 0) / waiting.length)
      : 20;

  const nextMinWait = waiting.length === 0 ? 0 : Math.max(3, Math.round((avgServiceMin * 0.65) / avgStaffCount) + delayAdd);
  const nextMaxWait = waiting.length === 0 ? 0 : Math.max(nextMinWait + 5, Math.round((avgServiceMin + buffer) / avgStaffCount) + delayAdd + 5);

  const avgWaitAll =
    completed.length > 0
      ? Math.round(
          completed.reduce((acc, e) => {
            const start = new Date(e.serviceStartedAt || e.calledAt || e.completedAt || Date.now()).getTime();
            const joined = new Date(e.joinedAt || Date.now()).getTime();
            return acc + Math.max(2, (start - joined) / 60000);
          }, 0) / completed.length
        )
      : Math.round((nextMinWait + nextMaxWait) / 2);

  const waitingOnlineCount = waiting.filter((e) => (e.source || 'online') === 'online').length;
  const waitingWalkInCount = waiting.filter((e) => e.source === 'walk_in').length;
  const totalOnline = entries.filter((e) => (e.source || 'online') === 'online').length;
  const totalWalkIn = entries.filter((e) => e.source === 'walk_in').length;

  return {
    business,
    queueState,
    serving,
    called,
    activeCurrent,
    waiting,
    skipped,
    completed,
    noShow,
    cancelled,
    totalActive: waiting.length + (activeCurrent ? 1 : 0),
    waitingOnlineCount,
    waitingWalkInCount,
    totalOnline,
    totalWalkIn,
    avgWaitMin: avgWaitAll,
    nextWaitRange: { min: nextMinWait, max: nextMaxWait },
  };
}

export function getTokenTrackingDetails(state, token) {
  const normalized = decodeURIComponent(token || '').trim().toUpperCase();
  const entry = state.queueEntries.find((e) => e.token.toUpperCase() === normalized);

  if (!entry) {
    // Also check if an appointment exists with that token (e.g. future booking)
    const apt = state.appointments.find((a) => (a.token || '').toUpperCase() === normalized);
    if (!apt) return null;
    const summary = getBusinessQueueSummary(state, apt.businessId);
    const service = state.services.find((s) => s.id === apt.serviceId);
    const staffMember = state.staff.find((s) => s.id === apt.staffId);
    return {
      foundInQueue: false,
      appointment: apt,
      entry: {
        token: apt.token,
        source: apt.source || 'online',
        customerName: apt.customerName,
        customerPhone: apt.customerPhone || '',
        businessId: apt.businessId,
        serviceId: apt.serviceId,
        staffId: apt.staffId,
        status: apt.status === 'cancelled' ? 'cancelled' : apt.status === 'completed' ? 'completed' : 'waiting',
        joinedAt: apt.date,
        priority: false,
        estimatedDurationMin: apt.duration,
      },
      business: summary.business,
      service,
      staffMember,
      summary,
      peopleAhead: summary.waiting.length,
      waitRange: summary.nextWaitRange,
      progressPct: apt.status === 'completed' ? 100 : 12,
    };
  }

  const summary = getBusinessQueueSummary(state, entry.businessId);
  const service = state.services.find((s) => s.id === entry.serviceId);
  const staffMember = state.staff.find((s) => s.id === entry.staffId);
  const appointment = state.appointments.find((a) => a.id === entry.appointmentId) || null;

  let peopleAhead = 0;
  let progressPct = 0;
  const activeStaffCount = Math.max(
    1,
    state.staff.filter((s) => s.businessId === entry.businessId && s.available).length
  );
  const buffer = summary.business?.queueRules?.avgServiceBufferMin ?? 3;
  const delayAdd =
    summary.queueState.status === 'delayed'
      ? Math.max(5, summary.business?.queueRules?.delayNoticeMin || 10)
      : 0;

  let waitMin = 0;
  let waitMax = 0;

  if (entry.status === 'waiting') {
    const idx = summary.waiting.findIndex((w) => w.id === entry.id);
    peopleAhead = Math.max(0, idx);
    const minutesBefore = summary.waiting
      .slice(0, idx)
      .reduce((acc, item) => acc + (item.estimatedDurationMin || 20) + buffer, 0);
    const currentRemaining = summary.activeCurrent ? Math.round((summary.activeCurrent.estimatedDurationMin || 20) * 0.45) : 0;
    const rawTotal = Math.round((minutesBefore + currentRemaining) / activeStaffCount) + delayAdd;
    waitMin = Math.max(0, Math.round(rawTotal * 0.78));
    waitMax = Math.max(waitMin + 6, Math.round(rawTotal * 1.18) + 3);
    const totalQueueSpan = Math.max(1, summary.waiting.length + 1);
    progressPct = Math.min(82, Math.max(14, Math.round(((totalQueueSpan - peopleAhead) / totalQueueSpan) * 78)));
  } else if (entry.status === 'called') {
    peopleAhead = 0;
    waitMin = 0;
    waitMax = 3;
    progressPct = 88;
  } else if (entry.status === 'in_service') {
    peopleAhead = 0;
    waitMin = 0;
    waitMax = 0;
    progressPct = 94;
  } else if (entry.status === 'completed') {
    peopleAhead = 0;
    waitMin = 0;
    waitMax = 0;
    progressPct = 100;
  } else {
    peopleAhead = summary.waiting.length;
    waitMin = 0;
    waitMax = 0;
    progressPct = 0;
  }

  return {
    foundInQueue: true,
    appointment,
    entry,
    business: summary.business,
    service,
    staffMember,
    summary,
    peopleAhead,
    waitRange: { min: waitMin, max: waitMax },
    progressPct,
  };
}
