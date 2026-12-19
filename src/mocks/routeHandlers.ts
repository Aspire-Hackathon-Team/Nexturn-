import { loadAppState, saveAppState, resetAppStateStorage } from '../services/storageService.js';
import {
  sortWaitingQueue,
  getBusinessQueueSummary,
  getTokenTrackingDetails,
} from '../services/queueService.js';
import { getAvailableTimeSlots } from '../services/bookingService.js';
import {
  generateId,
  generateBookingRef,
  getTodayISO,
  getCurrentPKTTime24,
  formatPakistanPhone,
  formatDisplayDate,
  formatTime12h,
} from '../utils/formatters.js';
import { DEFAULT_CUSTOMER_USER, useAuthStore } from '../stores/authStore.ts';
import type { ApiResponse, UploadResponse } from '../lib/api/types.ts';

export interface MockDispatchRequest {
  method: string;
  path: string;
  params?: Record<string, string | string[]>;
  body?: unknown;
  headers?: Record<string, string>;
}

export interface MockDispatchResult {
  status: number;
  body: unknown;
  headers?: Record<string, string>;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyState = Record<string, any>;

function makeResponse<T>(data: T, message?: string, requestId?: string): ApiResponse<T> {
  return {
    success: true,
    data,
    ...(message ? { message } : {}),
    requestId,
    timestamp: new Date().toISOString(),
  };
}

function makeError(
  status: number,
  code: string,
  message: string,
  errors?: Record<string, string[]>,
  requestId?: string
): MockDispatchResult {
  return {
    status,
    headers: requestId ? { 'x-request-id': requestId } : undefined,
    body: {
      success: false,
      code,
      message,
      ...(errors ? { errors } : {}),
      requestId,
      timestamp: new Date().toISOString(),
    },
  };
}

function readState(): AnyState {
  return loadAppState() as AnyState;
}

function writeState(next: AnyState): AnyState {
  saveAppState(next);
  return next;
}

function asObj(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function firstParam(params: Record<string, string | string[]> | undefined, key: string): string {
  const raw = params?.[key];
  if (Array.isArray(raw)) return raw[0] ?? '';
  return raw ?? '';
}

function appendActivityAndNotif(
  prev: AnyState,
  opts: {
    businessId: string;
    activityMsg?: string;
    actor?: string;
    notif?: Record<string, unknown>;
  }
) {
  const nowIso = new Date().toISOString();
  const activityLogs = opts.activityMsg
    ? [
        {
          id: generateId('act'),
          businessId: opts.businessId,
          message: opts.activityMsg,
          timestamp: nowIso,
          actor: opts.actor || 'Admin Console',
        },
        ...(prev.activityLogs || []),
      ].slice(0, 60)
    : prev.activityLogs || [];

  const notifications = opts.notif
    ? [
        {
          id: generateId('not'),
          businessId: opts.businessId,
          createdAt: nowIso,
          read: false,
          channel: opts.notif.channel || 'in_app',
          audience: opts.notif.audience || 'both',
          ...opts.notif,
        },
        ...(prev.notifications || []),
      ].slice(0, 80)
    : prev.notifications || [];

  return { activityLogs, notifications };
}

function stripBasePrefix(rawPath: string): string {
  const pathOnly = rawPath.split('?')[0] || '/';
  // Strip optional /api/v1 prefix so both Axios relative paths and MSW full URLs match cleanly
  return pathOnly.replace(/^\/api\/v\d+(?=\/|$)/, '') || '/';
}

function matchPath(pattern: string, path: string): Record<string, string> | null {
  const pParts = pattern.split('/').filter(Boolean);
  const uParts = path.split('/').filter(Boolean);
  if (pParts.length !== uParts.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < pParts.length; i += 1) {
    const p = pParts[i];
    const u = decodeURIComponent(uParts[i]);
    if (p.startsWith(':')) {
      params[p.slice(1)] = u;
    } else if (p !== u) {
      return null;
    }
  }
  return params;
}

function paginate<T>(items: T[], params?: Record<string, string | string[]>) {
  const pageRaw = Number(firstParam(params, 'page'));
  const limitRaw = Number(firstParam(params, 'limit'));
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;
  const limit = Number.isFinite(limitRaw) && limitRaw >= 1 ? Math.min(Math.floor(limitRaw), 200) : Math.max(items.length, 50);
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;
  const sliced = items.slice(start, start + limit);
  return {
    items: sliced,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
      nextCursor: page < totalPages ? String(page + 1) : null,
    },
  };
}

/**
 * Pure mock REST router serving NexTurn's client-side demo state.
 * Shared by both the in-process Axios mock adapter and MSW v2 handlers.
 */
export function dispatchMockRequest(req: MockDispatchRequest): MockDispatchResult {
  const method = req.method.toUpperCase();
  const path = stripBasePrefix(req.path);
  const requestId = req.headers?.['x-request-id'] || req.headers?.['X-Request-Id'];
  const body = asObj(req.body);
  const ok = <T>(data: T, status = 200, message?: string): MockDispatchResult => ({
    status,
    headers: requestId ? { 'x-request-id': requestId } : undefined,
    body: makeResponse(data, message, requestId),
  });

  // --- AUTH ---
  if (method === 'POST' && path === '/auth/admin/login') {
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    if (!email || !email.includes('@') || password.length < 4) {
      return makeError(
        422,
        'VALIDATION_ERROR',
        'Enter a valid email and password (demo accepts any 4+ character password).',
        { email: !email.includes('@') ? ['Enter a valid email address'] : [], password: password.length < 4 ? ['Minimum 4 characters required'] : [] },
        requestId
      );
    }
    const adminUser = {
      id: 'adm_demo_1',
      name:
        email === 'ops@shifacare.pk'
          ? 'Tariq Mehmood'
          : email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) || 'Tariq Mehmood',
      email,
      role: 'admin' as const,
      title: 'Operations Director',
    };
    return ok({
      user: adminUser,
      accessToken: `demo_adm_${Date.now().toString(36)}`,
      refreshToken: `demo_adm_ref_${Date.now().toString(36)}`,
    });
  }

  if (method === 'POST' && path === '/auth/admin/logout') {
    return ok({ loggedOut: true });
  }

  if (method === 'POST' && path === '/auth/customer/login') {
    const email = String(body.email ?? '').trim().toLowerCase();
    const password = String(body.password ?? '');
    if (!email || !email.includes('@') || password.length < 4) {
      return makeError(422, 'VALIDATION_ERROR', 'Please enter your email and password.', undefined, requestId);
    }
    const isDefault = email === 'tehzeeb.fatima@nexturn.pk' || email === 'fatima.zahra@nexturn.pk';
    const customerUser = {
      ...DEFAULT_CUSTOMER_USER,
      id: isDefault ? 'cus_1' : `cus_${Date.now().toString(36)}`,
      name: isDefault
        ? 'Tehzeeb Fatima'
        : email.split('@')[0].replace(/[._]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      email,
      savedBusinessIds: isDefault ? ['biz_shifa_care', 'biz_saffron_salon'] : ['biz_shifa_care'],
    };
    return ok({
      user: customerUser,
      accessToken: `demo_cus_${Date.now().toString(36)}`,
      refreshToken: `demo_cus_ref_${Date.now().toString(36)}`,
    });
  }

  if (method === 'POST' && path === '/auth/customer/register') {
    const name = String(body.name ?? '').trim();
    const email = String(body.email ?? '').trim().toLowerCase();
    const phone = String(body.phone ?? '').trim();
    const password = String(body.password ?? '');
    if (!name || !email || !password) {
      return makeError(422, 'VALIDATION_ERROR', 'All required fields must be completed.', undefined, requestId);
    }
    const customerUser = {
      id: `cus_${Date.now().toString(36)}`,
      name,
      email,
      phone,
      role: 'customer' as const,
      savedBusinessIds: [],
      notificationPrefs: {
        inApp: true,
        smsFuture: false,
        whatsappFuture: false,
        pushFuture: false,
      },
    };
    return ok(
      {
        user: customerUser,
        accessToken: `demo_cus_${Date.now().toString(36)}`,
        refreshToken: `demo_cus_ref_${Date.now().toString(36)}`,
      },
      201
    );
  }

  if (method === 'POST' && path === '/auth/customer/logout') {
    return ok({ loggedOut: true });
  }

  if (method === 'POST' && path === '/auth/refresh') {
    return ok({
      accessToken: `demo_refreshed_${Date.now().toString(36)}`,
      refreshToken: `demo_ref_${Date.now().toString(36)}`,
    });
  }

  if (method === 'GET' && path === '/auth/me') {
    const authState = useAuthStore.getState();
    return ok({
      customerUser: authState.customerUser,
      adminUser: authState.adminUser,
    });
  }

  if (method === 'PATCH' && path === '/auth/profile') {
    const authState = useAuthStore.getState();
    if (!authState.customerUser) {
      return makeError(401, 'UNAUTHORIZED', 'Please sign in to update your profile.', undefined, requestId);
    }
    const updated = { ...authState.customerUser, ...body };
    return ok(updated);
  }

  const savedBizMatch = matchPath('/auth/saved-businesses/:businessId', path);
  if (method === 'POST' && savedBizMatch) {
    const authState = useAuthStore.getState();
    if (!authState.customerUser) {
      return makeError(401, 'UNAUTHORIZED', 'Sign in to save businesses.', undefined, requestId);
    }
    const existing = authState.customerUser.savedBusinessIds || [];
    const exists = existing.includes(savedBizMatch.businessId);
    const savedBusinessIds = exists
      ? existing.filter((id) => id !== savedBizMatch.businessId)
      : [...existing, savedBizMatch.businessId];
    return ok({ savedBusinessIds, saved: !exists });
  }

  // --- SNAPSHOT & SETTINGS ---
  if (method === 'GET' && path === '/settings/snapshot') {
    const state = readState();
    return ok(state);
  }

  if (method === 'GET' && path === '/settings/demo-preferences') {
    const state = readState();
    return ok(state.demoPreferences || { simulationEnabled: false, tickSeconds: 18 });
  }

  if (method === 'PATCH' && path === '/settings/demo-preferences') {
    const state = readState();
    const demoPreferences = { ...(state.demoPreferences || {}), ...body };
    writeState({ ...state, demoPreferences });
    return ok(demoPreferences);
  }

  if (method === 'POST' && path === '/settings/reset-demo') {
    const fresh = resetAppStateStorage() as AnyState;
    return ok(fresh, 200, 'Demo data restored.');
  }

  // --- BUSINESSES ---
  if (method === 'GET' && path === '/businesses') {
    const state = readState();
    let list = [...(state.businesses || [])];
    const search = firstParam(req.params, 'search').trim().toLowerCase();
    const category = firstParam(req.params, 'category').trim().toLowerCase();
    const city = firstParam(req.params, 'city').trim().toLowerCase();
    if (category && category !== 'all') list = list.filter((b) => String(b.category).toLowerCase() === category);
    if (city && city !== 'all') list = list.filter((b) => String(b.city).toLowerCase() === city);
    if (search) {
      list = list.filter((b) =>
        `${b.name} ${b.subcategory} ${b.city} ${b.location}`.toLowerCase().includes(search)
      );
    }
    return ok(paginate(list, req.params));
  }

  const bizAvailMatch = matchPath('/businesses/:businessId/availability', path);
  if (method === 'GET' && bizAvailMatch) {
    const state = readState();
    const result = getAvailableTimeSlots({
      state,
      businessId: bizAvailMatch.businessId,
      serviceId: firstParam(req.params, 'serviceId'),
      staffId: firstParam(req.params, 'staffId'),
      dateISO: firstParam(req.params, 'dateISO'),
      excludeAppointmentId: (firstParam(req.params, 'excludeAppointmentId') || undefined) as null | undefined,
    });
    return ok(result);
  }

  const bizServicesMatch = matchPath('/businesses/:businessId/services', path);
  if (method === 'GET' && bizServicesMatch) {
    const state = readState();
    const items = (state.services || []).filter((s: AnyState) => s.businessId === bizServicesMatch.businessId);
    return ok(items);
  }

  const bizStaffMatch = matchPath('/businesses/:businessId/staff', path);
  if (method === 'GET' && bizStaffMatch) {
    const state = readState();
    const items = (state.staff || []).filter((s: AnyState) => s.businessId === bizStaffMatch.businessId);
    return ok(items);
  }

  const bizMatch = matchPath('/businesses/:businessId', path);
  if (bizMatch) {
    const state = readState();
    const target = (state.businesses || []).find((b: AnyState) => b.id === bizMatch.businessId);
    if (!target) return makeError(404, 'NOT_FOUND', 'Business not found.', undefined, requestId);
    if (method === 'GET') return ok(target);
    if (method === 'PATCH' || method === 'PUT') {
      const updated = { ...target, ...body };
      const businesses = state.businesses.map((b: AnyState) => (b.id === bizMatch.businessId ? updated : b));
      writeState({ ...state, businesses });
      return ok(updated);
    }
  }

  // --- SERVICES ---
  if (method === 'GET' && path === '/services') {
    const state = readState();
    const businessId = firstParam(req.params, 'businessId');
    const items = businessId
      ? (state.services || []).filter((s: AnyState) => s.businessId === businessId)
      : state.services || [];
    return ok(items);
  }

  if (method === 'POST' && path === '/services') {
    const state = readState();
    const targetId = typeof body.id === 'string' && body.id ? body.id : generateId('srv');
    const newService = { active: true, ...body, id: targetId };
    const services = [...(state.services || []), newService];
    let staff = state.staff || [];
    if (Array.isArray(body.assignedStaffIds)) {
      const ids = body.assignedStaffIds as string[];
      staff = staff.map((stf: AnyState) => {
        if (stf.businessId !== body.businessId) return stf;
        const shouldHave = ids.includes(stf.id);
        const has = (stf.serviceIds || []).includes(targetId);
        if (shouldHave && !has) return { ...stf, serviceIds: [...(stf.serviceIds || []), targetId] };
        if (!shouldHave && has) return { ...stf, serviceIds: stf.serviceIds.filter((id: string) => id !== targetId) };
        return stf;
      });
    }
    writeState({ ...state, services, staff });
    return ok(newService, 201);
  }

  const srvMatch = matchPath('/services/:serviceId', path);
  if (srvMatch) {
    const state = readState();
    const existing = (state.services || []).find((s: AnyState) => s.id === srvMatch.serviceId);
    if (!existing) return makeError(404, 'NOT_FOUND', 'Service not found.', undefined, requestId);
    if (method === 'GET') return ok(existing);
    if (method === 'PATCH' || method === 'PUT') {
      const updated = { ...existing, ...body, id: srvMatch.serviceId };
      const services = state.services.map((s: AnyState) => (s.id === srvMatch.serviceId ? updated : s));
      let staff = state.staff || [];
      if (Array.isArray(body.assignedStaffIds)) {
        const ids = body.assignedStaffIds as string[];
        staff = staff.map((stf: AnyState) => {
          if (stf.businessId !== updated.businessId) return stf;
          const shouldHave = ids.includes(stf.id);
          const has = (stf.serviceIds || []).includes(srvMatch.serviceId);
          if (shouldHave && !has) return { ...stf, serviceIds: [...(stf.serviceIds || []), srvMatch.serviceId] };
          if (!shouldHave && has) return { ...stf, serviceIds: stf.serviceIds.filter((id: string) => id !== srvMatch.serviceId) };
          return stf;
        });
      }
      writeState({ ...state, services, staff });
      return ok(updated);
    }
    if (method === 'DELETE') {
      const services = state.services.filter((s: AnyState) => s.id !== srvMatch.serviceId);
      writeState({ ...state, services });
      return ok({ deleted: true, id: srvMatch.serviceId });
    }
  }

  // --- STAFF ---
  if (method === 'GET' && path === '/staff') {
    const state = readState();
    const businessId = firstParam(req.params, 'businessId');
    const items = businessId
      ? (state.staff || []).filter((s: AnyState) => s.businessId === businessId)
      : state.staff || [];
    return ok(items);
  }

  if (method === 'POST' && path === '/staff') {
    const state = readState();
    const created = {
      id: generateId('stf'),
      completedToday: 0,
      avgRating: 4.8,
      avgDurationMin: 25,
      available: true,
      serviceIds: [],
      ...body,
    };
    writeState({ ...state, staff: [...(state.staff || []), created] });
    return ok(created, 201);
  }

  const stfMatch = matchPath('/staff/:staffId', path);
  if (stfMatch) {
    const state = readState();
    const existing = (state.staff || []).find((s: AnyState) => s.id === stfMatch.staffId);
    if (!existing) return makeError(404, 'NOT_FOUND', 'Staff member not found.', undefined, requestId);
    if (method === 'GET') return ok(existing);
    if (method === 'PATCH' || method === 'PUT') {
      const updated = { ...existing, ...body, id: stfMatch.staffId };
      writeState({
        ...state,
        staff: state.staff.map((s: AnyState) => (s.id === stfMatch.staffId ? updated : s)),
      });
      return ok(updated);
    }
    if (method === 'DELETE') {
      writeState({
        ...state,
        staff: state.staff.filter((s: AnyState) => s.id !== stfMatch.staffId),
      });
      return ok({ deleted: true, id: stfMatch.staffId });
    }
  }

  // --- CUSTOMERS ---
  if (method === 'GET' && path === '/customers') {
    const state = readState();
    let list = [...(state.customers || [])];
    const search = firstParam(req.params, 'search').trim().toLowerCase();
    if (search) {
      list = list.filter((c) => `${c.name} ${c.email} ${c.phone}`.toLowerCase().includes(search));
    }
    return ok(list);
  }

  if (method === 'POST' && path === '/customers') {
    const state = readState();
    const created = {
      id: generateId('cus'),
      totalVisits: 0,
      noShows: 0,
      status: 'active',
      lastVisit: '',
      ...body,
    };
    writeState({ ...state, customers: [created, ...(state.customers || [])] });
    return ok(created, 201);
  }

  const cusMatch = matchPath('/customers/:customerId', path);
  if (cusMatch) {
    const state = readState();
    const existing = (state.customers || []).find((c: AnyState) => c.id === cusMatch.customerId);
    if (!existing) return makeError(404, 'NOT_FOUND', 'Customer not found.', undefined, requestId);
    if (method === 'GET') return ok(existing);
    if (method === 'PATCH' || method === 'PUT') {
      const updated = { ...existing, ...body, id: cusMatch.customerId };
      writeState({
        ...state,
        customers: state.customers.map((c: AnyState) => (c.id === cusMatch.customerId ? updated : c)),
      });
      return ok(updated);
    }
  }

  // --- APPOINTMENTS ---
  if (method === 'GET' && path === '/appointments') {
    const state = readState();
    let list = [...(state.appointments || [])];
    const businessId = firstParam(req.params, 'businessId');
    const status = firstParam(req.params, 'status');
    const source = firstParam(req.params, 'source');
    const search = firstParam(req.params, 'search').trim().toLowerCase();
    if (businessId) list = list.filter((a) => a.businessId === businessId);
    if (status && status !== 'all') list = list.filter((a) => a.status === status);
    if (source && source !== 'all') list = list.filter((a) => (a.source || 'online') === source);
    if (search) {
      list = list.filter((a) =>
        `${a.ref} ${a.token} ${a.customerName} ${a.customerPhone}`.toLowerCase().includes(search)
      );
    }
    return ok(list);
  }

  if (method === 'POST' && path === '/appointments') {
    const prev = readState();
    const businessId = String(body.businessId ?? '');
    const serviceId = String(body.serviceId ?? '');
    const business = (prev.businesses || []).find((b: AnyState) => b.id === businessId);
    const service = (prev.services || []).find((s: AnyState) => s.id === serviceId);
    if (!business || !service) {
      return makeError(422, 'VALIDATION_ERROR', 'Select a valid business and service.', undefined, requestId);
    }

    const nextNum = (prev.tokenCounters?.[businessId] || 100) + 1;
    const token = `${business.tokenPrefix || 'T'}-${nextNum}`;
    const source = body.source === 'walk_in' ? 'walk_in' : 'online';
    const ref = generateBookingRef(source === 'walk_in' ? 'WLK' : 'NXT');
    const aptId = generateId('apt');
    const status = String(body.status || (business.bookingRules?.autoConfirm ? 'confirmed' : 'pending'));
    const customerName = String(body.customerName ?? '').trim();
    const customerEmail = String(body.customerEmail ?? '').trim();
    const formattedPhone = formatPakistanPhone(String(body.customerPhone ?? ''));
    const phoneDigits = formattedPhone.replace(/\D/g, '');
    const date = String(body.date ?? getTodayISO());
    const time = String(body.time ?? getCurrentPKTTime24());

    const existingCustomer = (prev.customers || []).find(
      (c: AnyState) =>
        (customerEmail && c.email && c.email.toLowerCase() === customerEmail.toLowerCase()) ||
        (phoneDigits && c.phone && c.phone.replace(/\D/g, '') === phoneDigits)
    );
    const customerId = existingCustomer?.id || generateId('cus');
    const customers = existingCustomer
      ? prev.customers.map((c: AnyState) =>
          c.id === existingCustomer.id ? { ...c, totalVisits: (c.totalVisits || 0) + 1, lastVisit: date } : c
        )
      : [
          {
            id: customerId,
            name: customerName,
            email: customerEmail,
            phone: formattedPhone,
            status: 'active',
            totalVisits: 1,
            noShows: 0,
            lastVisit: date,
            notes: '',
          },
          ...(prev.customers || []),
        ];

    const appointment = {
      id: aptId,
      ref,
      source,
      businessId,
      customerId,
      customerName,
      customerEmail,
      customerPhone: formattedPhone,
      serviceId,
      staffId: String(body.staffId ?? ''),
      date,
      time,
      duration: Number(body.duration) || service.duration || 30,
      token,
      status,
      notes: String(body.notes ?? ''),
    };

    let queueEntries = prev.queueEntries || [];
    if (date === getTodayISO()) {
      const maxOrder = queueEntries
        .filter((e: AnyState) => e.businessId === businessId)
        .reduce((acc: number, e: AnyState) => Math.max(acc, e.positionOrder || 0), 0);
      queueEntries = [
        ...queueEntries,
        {
          id: generateId('q'),
          token,
          source,
          appointmentId: aptId,
          businessId,
          customerName,
          customerPhone: formattedPhone,
          serviceId,
          staffId: String(body.staffId ?? ''),
          status: 'waiting',
          priority: false,
          joinedAt: new Date().toISOString(),
          calledAt: null,
          serviceStartedAt: null,
          completedAt: null,
          positionOrder: maxOrder + 1,
          estimatedDurationMin: service.duration || 30,
        },
      ];
    }

    const demoChannel =
      business.notificationPrefs?.whatsappDemoEnabled && formattedPhone
        ? 'whatsapp_demo'
        : business.notificationPrefs?.smsDemoEnabled && formattedPhone
          ? 'sms_demo'
          : 'in_app';
    const channelNote =
      demoChannel === 'whatsapp_demo'
        ? ' · Sent via WhatsApp (Demo)'
        : demoChannel === 'sms_demo'
          ? ' · Sent via SMS (Demo)'
          : '';

    const extras = appendActivityAndNotif(prev, {
      businessId,
      actor: String(body.actor || (source === 'walk_in' ? 'Front Desk' : 'Customer Portal')),
      activityMsg: `New ${source === 'walk_in' ? 'walk-in' : 'online'} booking ${ref} (${token}) for ${customerName}`,
      notif: {
        type: 'booking_confirmed',
        channel: demoChannel,
        recipientPhone: formattedPhone,
        source,
        title: `Booking confirmed: ${ref}`,
        message: `${customerName} booked ${service.name} on ${formatDisplayDate(date)} at ${formatTime12h(time)} PKT. Token ${token}${channelNote}.`,
        token,
      },
    });

    writeState({
      ...prev,
      customers,
      appointments: [appointment, ...(prev.appointments || [])],
      queueEntries,
      tokenCounters: { ...(prev.tokenCounters || {}), [businessId]: nextNum },
      ...extras,
    });

    return ok(appointment, 201);
  }

  const aptMatch = matchPath('/appointments/:appointmentId', path);
  if (aptMatch) {
    const prev = readState();
    const target = (prev.appointments || []).find((a: AnyState) => a.id === aptMatch.appointmentId);
    if (!target) return makeError(404, 'NOT_FOUND', 'Appointment not found.', undefined, requestId);
    if (method === 'GET') return ok(target);
    if (method === 'PATCH' || method === 'PUT') {
      const updates = asObj(body.updates ?? body);
      const actor = String(body.actor ?? 'Admin Console');
      const updated = { ...target, ...updates };
      const appointments = prev.appointments.map((a: AnyState) => (a.id === aptMatch.appointmentId ? updated : a));

      let queueEntries = prev.queueEntries || [];
      if (updates.status === 'cancelled' || updates.status === 'no_show' || updates.status === 'completed') {
        queueEntries = queueEntries.map((q: AnyState) =>
          q.appointmentId === aptMatch.appointmentId
            ? {
                ...q,
                status: updates.status,
                ...(updates.status === 'completed' ? { completedAt: new Date().toISOString() } : {}),
              }
            : q
        );
      }

      const notifType =
        updates.status === 'cancelled'
          ? 'cancelled'
          : updates.date || updates.time
            ? 'rescheduled'
            : 'queue_updated';

      const extras = appendActivityAndNotif(prev, {
        businessId: target.businessId,
        actor,
        activityMsg:
          updates.status === 'cancelled'
            ? `Cancelled appointment ${target.ref} (${target.customerName})`
            : updates.date || updates.time
              ? `Rescheduled ${target.ref} to ${formatDisplayDate(updated.date)} ${formatTime12h(updated.time)} PKT`
              : `Updated appointment ${target.ref}`,
        notif: {
          type: notifType,
          title:
            updates.status === 'cancelled'
              ? `Cancelled: ${target.ref}`
              : updates.date || updates.time
                ? `Rescheduled: ${target.ref}`
                : `Updated: ${target.ref}`,
          message: `${target.customerName} — ${formatDisplayDate(updated.date)} at ${formatTime12h(updated.time)} PKT (${String(updated.status).replace('_', ' ')}).`,
          token: target.token,
        },
      });

      writeState({ ...prev, appointments, queueEntries, ...extras });
      return ok(updated);
    }
  }

  // --- QUEUE ---
  if (method === 'GET' && path === '/queue/entries') {
    const state = readState();
    return ok(state.queueEntries || []);
  }

  if (method === 'GET' && path === '/queue/states') {
    const state = readState();
    return ok(state.queueStates || {});
  }

  const qSummaryMatch = matchPath('/queue/businesses/:businessId/summary', path);
  if (method === 'GET' && qSummaryMatch) {
    const state = readState();
    return ok(getBusinessQueueSummary(state, qSummaryMatch.businessId));
  }

  const qTrackMatch = matchPath('/queue/track/:token', path);
  if (method === 'GET' && qTrackMatch) {
    const state = readState();
    const details = getTokenTrackingDetails(state, qTrackMatch.token);
    if (!details) return makeError(404, 'NOT_FOUND', 'Token not found.', undefined, requestId);
    return ok(details);
  }

  const qStateMatch = matchPath('/queue/businesses/:businessId/state', path);
  if ((method === 'PATCH' || method === 'PUT') && qStateMatch) {
    const prev = readState();
    const businessId = qStateMatch.businessId;
    const nextStatus = String(body.status ?? 'active');
    const delayMessage = String(body.delayMessage ?? '');
    const nowIso = new Date().toISOString();
    const labelMap: Record<string, string> = {
      active: 'Queue started / resumed',
      paused: 'Queue paused',
      delayed: 'Queue marked delayed',
      idle: 'Queue set to standby',
    };
    const nextQueueState = {
      status: nextStatus,
      lastUpdatedAt: nowIso,
      delayMessage: nextStatus === 'delayed' ? delayMessage || 'Running slightly behind schedule.' : '',
    };
    const extras = appendActivityAndNotif(prev, {
      businessId,
      activityMsg: `${labelMap[nextStatus] || 'Queue updated'}${delayMessage ? `: ${delayMessage}` : ''}`,
      notif: {
        type: 'queue_updated',
        title: labelMap[nextStatus] || 'Queue status updated',
        message: delayMessage || 'Wait-time estimates have been refreshed across customer trackers.',
        audience: 'both',
      },
    });
    writeState({
      ...prev,
      queueStates: { ...(prev.queueStates || {}), [businessId]: nextQueueState },
      ...extras,
    });
    return ok(nextQueueState);
  }

  const qCallNextMatch = matchPath('/queue/businesses/:businessId/call-next', path);
  if (method === 'POST' && qCallNextMatch) {
    const prev = readState();
    const businessId = qCallNextMatch.businessId;
    const nowIso = new Date().toISOString();
    const bizEntries = (prev.queueEntries || []).filter((e: AnyState) => e.businessId === businessId);
    const waiting = sortWaitingQueue(bizEntries.filter((e: AnyState) => e.status === 'waiting'));
    if (waiting.length === 0) return ok({ calledToken: null });

    const next = waiting[0] as AnyState;
    const currentServing = bizEntries.find((e: AnyState) => e.status === 'in_service');
    const currentCalled = bizEntries.find((e: AnyState) => e.status === 'called');

    const queueEntries = prev.queueEntries.map((e: AnyState) => {
      if (currentServing && e.id === currentServing.id) {
        return { ...e, status: 'completed', completedAt: nowIso };
      }
      if (currentCalled && e.id === currentCalled.id) {
        return { ...e, status: 'waiting', calledAt: null };
      }
      if (e.id === next.id) {
        return { ...e, status: 'called', calledAt: nowIso };
      }
      return e;
    });

    const appointments = (prev.appointments || []).map((apt: AnyState) => {
      if (currentServing && apt.id === currentServing.appointmentId) return { ...apt, status: 'completed' };
      if (apt.id === next.appointmentId) return { ...apt, status: 'checked_in' };
      return apt;
    });

    const nextAfter = waiting[1] as AnyState | undefined;
    const biz = (prev.businesses || []).find((b: AnyState) => b.id === businessId);
    const demoChannel =
      biz?.notificationPrefs?.whatsappDemoEnabled && next.customerPhone
        ? 'whatsapp_demo'
        : biz?.notificationPrefs?.smsDemoEnabled && next.customerPhone
          ? 'sms_demo'
          : 'in_app';
    const channelPrefix =
      demoChannel === 'whatsapp_demo' ? 'WhatsApp (Demo) · ' : demoChannel === 'sms_demo' ? 'SMS (Demo) · ' : '';

    const extras = appendActivityAndNotif(prev, {
      businessId,
      activityMsg: `Called token ${next.token} (${next.customerName})${currentServing ? ` · Completed ${currentServing.token}` : ''}`,
      notif: {
        type: 'called',
        channel: demoChannel,
        recipientPhone: next.customerPhone || '',
        source: next.source || 'online',
        title: `Token ${next.token} called`,
        message: nextAfter
          ? `${channelPrefix}${next.customerName}, please proceed to the desk. ${nextAfter.token} is up next.`
          : `${channelPrefix}${next.customerName}, please proceed to the service desk now.`,
        token: next.token,
      },
    });

    writeState({
      ...prev,
      queueEntries,
      appointments,
      queueStates: {
        ...(prev.queueStates || {}),
        [businessId]: {
          ...(prev.queueStates?.[businessId] || {}),
          status: 'active',
          lastUpdatedAt: nowIso,
        },
      },
      ...extras,
    });
    return ok({ calledToken: next.token });
  }

  const qWalkInMatch = matchPath('/queue/businesses/:businessId/walk-in', path);
  if (method === 'POST' && qWalkInMatch) {
    const prev = readState();
    const businessId = qWalkInMatch.businessId;
    const business = (prev.businesses || []).find((b: AnyState) => b.id === businessId);
    const serviceId = String(body.serviceId ?? '');
    const service = (prev.services || []).find((s: AnyState) => s.id === serviceId);
    if (!business) return makeError(404, 'NOT_FOUND', 'Business not found.', undefined, requestId);

    const nowIso = new Date().toISOString();
    const today = getTodayISO();
    const currentHHMM = getCurrentPKTTime24();
    const nextNum = (prev.tokenCounters?.[businessId] || 100) + 1;
    const token = `${business.tokenPrefix || 'T'}-${nextNum}`;
    const ref = generateBookingRef('WLK');
    const aptId = generateId('apt');
    const trimmedName = String(body.customerName ?? '').trim();
    const trimmedPhone = formatPakistanPhone(String(body.customerPhone ?? '').trim());
    const normalizedPhone = trimmedPhone.replace(/\D/g, '');
    const priority = Boolean(body.priority);
    const priorityReason = String(body.priorityReason ?? '');
    const notifyChannel = String(body.notifyChannel ?? 'none');
    const notes = String(body.notes ?? '');

    const existingCustomer = (prev.customers || []).find((c: AnyState) => {
      const cDigits = (c.phone || '').replace(/\D/g, '');
      if (normalizedPhone && cDigits && cDigits === normalizedPhone) return true;
      return c.name.trim().toLowerCase() === trimmedName.toLowerCase();
    });
    const customerId = existingCustomer?.id || generateId('cus');
    const customers = existingCustomer
      ? prev.customers.map((c: AnyState) =>
          c.id === existingCustomer.id
            ? { ...c, phone: trimmedPhone || c.phone, totalVisits: (c.totalVisits || 0) + 1, lastVisit: today }
            : c
        )
      : [
          {
            id: customerId,
            name: trimmedName,
            email: '',
            phone: trimmedPhone,
            status: 'active',
            totalVisits: 1,
            noShows: 0,
            lastVisit: today,
            notes: 'Registered as walk-in at front desk.',
          },
          ...(prev.customers || []),
        ];

    const appointment = {
      id: aptId,
      ref,
      source: 'walk_in',
      businessId,
      customerId,
      customerName: trimmedName,
      customerEmail: existingCustomer?.email || '',
      customerPhone: trimmedPhone,
      serviceId,
      staffId: String(body.staffId ?? ''),
      date: today,
      time: currentHHMM,
      duration: service?.duration || 20,
      token,
      status: 'checked_in',
      notes: notes || 'Walk-in customer registered by front desk.',
    };

    const maxOrder = (prev.queueEntries || [])
      .filter((e: AnyState) => e.businessId === businessId)
      .reduce((acc: number, e: AnyState) => Math.max(acc, e.positionOrder || 0), 0);

    const entry = {
      id: generateId('q'),
      token,
      source: 'walk_in',
      appointmentId: aptId,
      businessId,
      customerName: trimmedName,
      customerPhone: trimmedPhone,
      serviceId,
      staffId: String(body.staffId ?? ''),
      status: 'waiting',
      priority,
      priorityReason,
      joinedAt: nowIso,
      calledAt: null,
      serviceStartedAt: null,
      completedAt: null,
      positionOrder: maxOrder + 1,
      estimatedDurationMin: service?.duration || 20,
    };

    const channelMode =
      notifyChannel === 'whatsapp'
        ? 'whatsapp_demo'
        : notifyChannel === 'sms'
          ? 'sms_demo'
          : 'in_app';
    const channelNote =
      channelMode === 'whatsapp_demo'
        ? ' · Tracking link sent via WhatsApp (Demo)'
        : channelMode === 'sms_demo'
          ? ' · Tracking link sent via SMS (Demo)'
          : '';

    const extras = appendActivityAndNotif(prev, {
      businessId,
      actor: 'Front Desk',
      activityMsg: `Registered walk-in ${token} (${trimmedName})${channelNote}`,
      notif: {
        type: 'booking_confirmed',
        channel: channelMode,
        recipientPhone: trimmedPhone,
        source: 'walk_in',
        title: `Walk-in token ${token} issued`,
        message: `${trimmedName} joined the unified live queue for ${service?.name || 'Service'}${channelNote}.`,
        token,
      },
    });

    writeState({
      ...prev,
      customers,
      appointments: [appointment, ...(prev.appointments || [])],
      queueEntries: [...(prev.queueEntries || []), entry],
      tokenCounters: { ...(prev.tokenCounters || {}), [businessId]: nextNum },
      ...extras,
    });

    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    return ok(
      {
        entry,
        appointment,
        trackingUrl: `${origin}/queue/${encodeURIComponent(token)}`,
      },
      201
    );
  }

  const qSimMatch = matchPath('/queue/businesses/:businessId/simulate-step', path);
  if (method === 'POST' && qSimMatch) {
    const prev = readState();
    const businessId = qSimMatch.businessId;
    const qState = prev.queueStates?.[businessId];
    if (!qState || qState.status === 'paused' || qState.status === 'idle') {
      return ok({ stepped: false });
    }
    const bizEntries = (prev.queueEntries || []).filter((e: AnyState) => e.businessId === businessId);
    const serving = bizEntries.find((e: AnyState) => e.status === 'in_service');
    const called = bizEntries.find((e: AnyState) => e.status === 'called');
    const waiting = sortWaitingQueue(bizEntries.filter((e: AnyState) => e.status === 'waiting'));
    const nowIso = new Date().toISOString();

    if (called) {
      const queueEntries = prev.queueEntries.map((e: AnyState) =>
        e.id === called.id ? { ...e, status: 'in_service', serviceStartedAt: nowIso } : e
      );
      const extras = appendActivityAndNotif(prev, {
        businessId,
        actor: 'Demo Simulation',
        activityMsg: `Simulation: ${called.token} entered service`,
        notif: {
          type: 'queue_updated',
          title: `${called.token} is now in service`,
          message: 'Queue positions ahead updated automatically.',
          token: called.token,
        },
      });
      writeState({
        ...prev,
        queueEntries,
        queueStates: { ...prev.queueStates, [businessId]: { ...qState, lastUpdatedAt: nowIso } },
        ...extras,
      });
      return ok({ stepped: true, token: called.token });
    }

    if (serving && waiting.length > 0) {
      const next = waiting[0] as AnyState;
      const queueEntries = prev.queueEntries.map((e: AnyState) => {
        if (e.id === serving.id) return { ...e, status: 'completed', completedAt: nowIso };
        if (e.id === next.id) return { ...e, status: 'called', calledAt: nowIso };
        return e;
      });
      const appointments = prev.appointments.map((apt: AnyState) =>
        apt.id === serving.appointmentId ? { ...apt, status: 'completed' } : apt
      );
      const extras = appendActivityAndNotif(prev, {
        businessId,
        actor: 'Demo Simulation',
        activityMsg: `Simulation: Completed ${serving.token}, called ${next.token}`,
        notif: {
          type: 'called',
          title: `Token ${next.token} called`,
          message: `${next.customerName}, your turn is ready now.`,
          token: next.token,
        },
      });
      writeState({
        ...prev,
        queueEntries,
        appointments,
        queueStates: { ...prev.queueStates, [businessId]: { ...qState, lastUpdatedAt: nowIso } },
        ...extras,
      });
      return ok({ stepped: true, token: next.token });
    }

    return ok({ stepped: false });
  }

  const qEntryStatusMatch = matchPath('/queue/entries/:entryId/status', path);
  if ((method === 'PATCH' || method === 'PUT') && qEntryStatusMatch) {
    const prev = readState();
    const entryId = qEntryStatusMatch.entryId;
    const nextStatus = String(body.status ?? 'waiting');
    const reason = typeof body.reason === 'string' ? body.reason : undefined;
    const target = (prev.queueEntries || []).find((e: AnyState) => e.id === entryId);
    if (!target) return makeError(404, 'NOT_FOUND', 'Queue entry not found.', undefined, requestId);

    const nowIso = new Date().toISOString();
    const queueEntries = prev.queueEntries.map((e: AnyState) => {
      if (e.id === entryId) {
        return {
          ...e,
          status: nextStatus,
          ...(nextStatus === 'called' ? { calledAt: nowIso } : {}),
          ...(nextStatus === 'in_service' ? { serviceStartedAt: nowIso, calledAt: e.calledAt || nowIso } : {}),
          ...(nextStatus === 'completed' ? { completedAt: nowIso } : {}),
        };
      }
      if (nextStatus === 'in_service' && e.businessId === target.businessId && e.status === 'in_service') {
        return { ...e, status: 'completed', completedAt: nowIso };
      }
      return e;
    });

    const aptStatusMap: Record<string, string> = {
      in_service: 'in_service',
      completed: 'completed',
      no_show: 'no_show',
      cancelled: 'cancelled',
      waiting: 'checked_in',
      called: 'checked_in',
      skipped: 'checked_in',
    };
    const appointments = (prev.appointments || []).map((apt: AnyState) =>
      apt.id === target.appointmentId && aptStatusMap[nextStatus]
        ? { ...apt, status: aptStatusMap[nextStatus] }
        : apt
    );

    const verbs: Record<string, string> = {
      in_service: 'Marked in service',
      completed: 'Completed',
      skipped: 'Skipped',
      no_show: 'Marked no-show',
      waiting: 'Recalled to waiting queue',
      called: 'Recalled token',
      cancelled: 'Cancelled token',
    };

    const biz = (prev.businesses || []).find((b: AnyState) => b.id === target.businessId);
    const shouldTagDemo = (nextStatus === 'called' || nextStatus === 'in_service') && target.customerPhone;
    const demoChannel =
      shouldTagDemo && biz?.notificationPrefs?.whatsappDemoEnabled
        ? 'whatsapp_demo'
        : shouldTagDemo && biz?.notificationPrefs?.smsDemoEnabled
          ? 'sms_demo'
          : 'in_app';

    const extras = appendActivityAndNotif(prev, {
      businessId: target.businessId,
      activityMsg: `${verbs[nextStatus] || 'Updated'} ${target.token} (${target.customerName})`,
      notif: {
        type: nextStatus === 'called' ? 'called' : nextStatus === 'cancelled' ? 'cancelled' : 'queue_updated',
        channel: demoChannel,
        recipientPhone: target.customerPhone || '',
        source: target.source || 'online',
        title: `${target.token}: ${verbs[nextStatus] || 'Updated'}`,
        message: reason || `${target.customerName}'s queue status is now ${nextStatus.replace('_', ' ')}.`,
        token: target.token,
      },
    });

    writeState({
      ...prev,
      queueEntries,
      appointments,
      queueStates: {
        ...(prev.queueStates || {}),
        [target.businessId]: {
          ...(prev.queueStates?.[target.businessId] || { status: 'active' }),
          lastUpdatedAt: nowIso,
        },
      },
      ...extras,
    });
    return ok({ entryId, status: nextStatus });
  }

  const qPriorityMatch = matchPath('/queue/entries/:entryId/priority', path);
  if ((method === 'PATCH' || method === 'PUT') && qPriorityMatch) {
    const prev = readState();
    const entryId = qPriorityMatch.entryId;
    const target = (prev.queueEntries || []).find((e: AnyState) => e.id === entryId);
    if (!target) return makeError(404, 'NOT_FOUND', 'Queue entry not found.', undefined, requestId);

    const priorityReason = String(body.priorityReason || 'Authorized priority request');
    const nextPriority = !target.priority;
    const queueEntries = prev.queueEntries.map((e: AnyState) =>
      e.id === entryId ? { ...e, priority: nextPriority, priorityReason: nextPriority ? priorityReason : '' } : e
    );
    const extras = appendActivityAndNotif(prev, {
      businessId: target.businessId,
      activityMsg: `${nextPriority ? 'Applied priority to' : 'Removed priority from'} ${target.token} (${target.customerName})`,
      notif: {
        type: 'queue_updated',
        title: `${target.token} ${nextPriority ? 'prioritized' : 'standard order'}`,
        message: nextPriority ? priorityReason : 'Returned to standard FIFO queue order.',
        token: target.token,
      },
    });
    writeState({ ...prev, queueEntries, ...extras });
    return ok({ entryId, priority: nextPriority });
  }

  // --- NOTIFICATIONS ---
  if (method === 'GET' && path === '/notifications') {
    const state = readState();
    let list = [...(state.notifications || [])];
    const businessId = firstParam(req.params, 'businessId');
    if (businessId) list = list.filter((n) => n.businessId === businessId);
    return ok(list);
  }

  if (method === 'POST' && path === '/notifications/read-all') {
    const prev = readState();
    const businessId = typeof body.businessId === 'string' && body.businessId ? body.businessId : null;
    const notifications = (prev.notifications || []).map((n: AnyState) =>
      !businessId || n.businessId === businessId ? { ...n, read: true } : n
    );
    writeState({ ...prev, notifications });
    return ok({ updated: true });
  }

  if (method === 'POST' && path === '/notifications/demo-dispatch') {
    const prev = readState();
    const channel = String(body.channel ?? 'none');
    if (channel === 'none') return ok({ dispatched: false });
    const isWhatsApp = channel === 'whatsapp' || channel === 'whatsapp_demo';
    const normChannel = isWhatsApp ? 'whatsapp_demo' : 'sms_demo';
    const channelLabel = isWhatsApp ? 'WhatsApp (Demo)' : 'SMS (Demo)';
    const token = String(body.token ?? '');
    const phone = String(body.phone ?? '');
    const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';
    const extras = appendActivityAndNotif(prev, {
      businessId: String(body.businessId ?? ''),
      actor: channelLabel,
      activityMsg: `Sent ${channelLabel} update for ${token}${phone ? ` to ${phone}` : ''}`,
      notif: {
        type: 'queue_updated',
        channel: normChannel,
        recipientPhone: phone,
        source: String(body.source ?? 'online'),
        token,
        audience: 'both',
        title: String(body.title || `${channelLabel} sent for ${token}`),
        message: String(
          body.message ||
            `${channelLabel} → ${phone ? `${phone}: ` : ''}Track your live turn at ${origin}/queue/${encodeURIComponent(token)} (no account required).`
        ),
      },
    });
    writeState({ ...prev, ...extras });
    return ok({ dispatched: true, channel: normChannel });
  }

  const notifReadMatch = matchPath('/notifications/:notificationId/read', path);
  if ((method === 'PATCH' || method === 'POST') && notifReadMatch) {
    const prev = readState();
    const notifications = (prev.notifications || []).map((n: AnyState) =>
      n.id === notifReadMatch.notificationId ? { ...n, read: true } : n
    );
    writeState({ ...prev, notifications });
    return ok({ id: notifReadMatch.notificationId, read: true });
  }

  // --- REVIEWS ---
  if (method === 'GET' && path === '/reviews') {
    const state = readState();
    const businessId = firstParam(req.params, 'businessId');
    const items = businessId
      ? (state.reviews || []).filter((r: AnyState) => r.businessId === businessId)
      : state.reviews || [];
    return ok(items);
  }

  if (method === 'POST' && path === '/reviews') {
    const prev = readState();
    const created = {
      id: generateId('rev'),
      date: getTodayISO(),
      role: 'Verified client',
      ...body,
    };
    const nextReviews = [created, ...(prev.reviews || [])];
    const bizReviews = nextReviews.filter((r: AnyState) => r.businessId === body.businessId);
    const avg = bizReviews.reduce((acc: number, r: AnyState) => acc + Number(r.rating || 0), 0) / Math.max(1, bizReviews.length);
    const businesses = (prev.businesses || []).map((b: AnyState) =>
      b.id === body.businessId ? { ...b, rating: Number(avg.toFixed(1)), reviewCount: (b.reviewCount || 0) + 1 } : b
    );
    writeState({ ...prev, reviews: nextReviews, businesses });
    return ok(created, 201);
  }

  // --- ACTIVITY LOGS ---
  if (method === 'GET' && path === '/activity-logs') {
    const state = readState();
    const businessId = firstParam(req.params, 'businessId');
    const items = businessId
      ? (state.activityLogs || []).filter((a: AnyState) => a.businessId === businessId)
      : state.activityLogs || [];
    return ok(items);
  }

  // --- UPLOADS (Simulated) ---
  if (method === 'POST' && (path === '/uploads' || path === '/uploads/batch')) {
    const now = new Date().toISOString();
    const makeUpload = (name: string, mime: string, size: number): UploadResponse => ({
      id: generateId('upl'),
      url: `mock://uploads/${encodeURIComponent(name)}`,
      filename: name,
      mimeType: mime,
      sizeBytes: size,
      uploadedAt: now,
    });
    if (typeof FormData !== 'undefined' && req.body instanceof FormData) {
      const files: UploadResponse[] = [];
      for (const value of req.body.values()) {
        if (typeof File !== 'undefined' && value instanceof File) {
          files.push(makeUpload(value.name, value.type || 'application/octet-stream', value.size));
        }
      }
      return ok(path === '/uploads/batch' ? files : files[0] ?? makeUpload('file', 'application/octet-stream', 0), 201);
    }
    return ok(
      path === '/uploads/batch' ? [makeUpload('upload.png', 'image/png', 1024)] : makeUpload('upload.png', 'image/png', 1024),
      201
    );
  }

  return makeError(404, 'NOT_FOUND', `Mock route not found: ${method} ${path}`, undefined, requestId);
}
