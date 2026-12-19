import { createContext, useContext, useEffect, useCallback, useMemo, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { loadAppState } from '../services/storageService';
import { getBusinessQueueSummary, getTokenTrackingDetails } from '../services/queueService';
import { appointmentApi } from '../features/appointments/api/appointment.api.ts';
import { businessApi } from '../features/businesses/api/business.api.ts';
import { customerApi } from '../features/customers/api/customer.api.ts';
import { notificationApi } from '../features/notifications/api/notification.api.ts';
import { queueApi } from '../features/queue/api/queue.api.ts';
import { reviewApi } from '../features/reviews/api/review.api.ts';
import { serviceApi } from '../features/services/api/service.api.ts';
import { settingsApi } from '../features/settings/api/settings.api.ts';
import { useAppSnapshot } from '../features/settings/hooks/useSettings.ts';
import { staffApi } from '../features/staff/api/staff.api.ts';
import {
  activityKeys,
  appointmentKeys,
  businessKeys,
  customerKeys,
  notificationKeys,
  queueKeys,
  reviewKeys,
  serviceKeys,
  settingsKeys,
  staffKeys,
} from '../lib/query/queryKeys.ts';
import { useUIStore } from '../stores/uiStore.ts';

const NexTurnContext = createContext(null);

/**
 * NexTurnProvider facade backed by TanStack React Query + centralized Axios feature APIs
 * + Zustand client UI store. Preserves the full useNexTurn() contract across all pages.
 */
export function NexTurnProvider({ children }) {
  const qc = useQueryClient();
  const initialSnapshotRef = useRef(null);
  if (!initialSnapshotRef.current) {
    initialSnapshotRef.current = loadAppState();
  }

  const { data: state } = useAppSnapshot(initialSnapshotRef.current);

  const activeBusinessId = useUIStore((s) => s.activeBusinessId);
  const setActiveBusinessId = useUIStore((s) => s.setActiveBusinessId);
  const lastSyncedAt = useUIStore((s) => s.lastSyncedAt);
  const markSynced = useUIStore((s) => s.markSynced);
  const walkInModalOpen = useUIStore((s) => s.walkInModalOpen);
  const openWalkInModal = useUIStore((s) => s.openWalkInModal);
  const closeWalkInModal = useUIStore((s) => s.closeWalkInModal);

  const syncKeys = useCallback(
    async (keys) => {
      markSynced();
      await Promise.all(keys.map((queryKey) => qc.invalidateQueries({ queryKey })));
      await qc.refetchQueries({ queryKey: settingsKeys.snapshot() });
    },
    [qc, markSynced]
  );

  // --- QUEUE ACTIONS ---
  const setQueueRunState = useCallback(
    (businessId, nextStatus, delayMessage = '') => {
      return queueApi
        .setRunState(businessId, nextStatus, delayMessage)
        .then(() => syncKeys([queueKeys.all, notificationKeys.all, activityKeys.all]));
    },
    [syncKeys]
  );

  const callNextToken = useCallback(
    async (businessId) => {
      const res = await queueApi.callNext(businessId);
      await syncKeys([queueKeys.all, appointmentKeys.all, notificationKeys.all, activityKeys.all]);
      return res?.calledToken ?? null;
    },
    [syncKeys]
  );

  const updateQueueEntryStatus = useCallback(
    (entryId, nextStatus, opts = {}) => {
      return queueApi
        .updateEntryStatus(entryId, nextStatus, opts.reason)
        .then(() => syncKeys([queueKeys.all, appointmentKeys.all, notificationKeys.all, activityKeys.all]));
    },
    [syncKeys]
  );

  const toggleQueuePriority = useCallback(
    (entryId, priorityReason = 'Authorized priority request') => {
      return queueApi
        .togglePriority(entryId, priorityReason)
        .then(() => syncKeys([queueKeys.all, notificationKeys.all, activityKeys.all]));
    },
    [syncKeys]
  );

  const addWalkInToken = useCallback(
    async (payload) => {
      const res = await queueApi.addWalkIn(payload);
      await syncKeys([
        queueKeys.all,
        appointmentKeys.all,
        customerKeys.all,
        notificationKeys.all,
        activityKeys.all,
      ]);
      return res;
    },
    [syncKeys]
  );

  const stepDemoSimulation = useCallback(
    (businessId) => {
      return queueApi
        .stepSimulation(businessId)
        .then(() => syncKeys([queueKeys.all, appointmentKeys.all, notificationKeys.all, activityKeys.all]));
    },
    [syncKeys]
  );

  useEffect(() => {
    if (!state?.demoPreferences?.simulationEnabled) return undefined;
    const ms = Math.max(8, state.demoPreferences?.tickSeconds || 18) * 1000;
    const timer = setInterval(() => {
      void stepDemoSimulation(activeBusinessId);
    }, ms);
    return () => clearInterval(timer);
  }, [
    state?.demoPreferences?.simulationEnabled,
    state?.demoPreferences?.tickSeconds,
    activeBusinessId,
    stepDemoSimulation,
  ]);

  // --- APPOINTMENTS CRUD ---
  const createAppointment = useCallback(
    async (payload) => {
      const created = await appointmentApi.create(payload);
      await syncKeys([
        appointmentKeys.all,
        queueKeys.all,
        customerKeys.all,
        businessKeys.all,
        notificationKeys.all,
        activityKeys.all,
      ]);
      return created;
    },
    [syncKeys]
  );

  const updateAppointment = useCallback(
    (appointmentId, updates, actor = 'Admin Console') => {
      return appointmentApi
        .update(appointmentId, updates, actor)
        .then(() =>
          syncKeys([
            appointmentKeys.all,
            queueKeys.all,
            businessKeys.all,
            notificationKeys.all,
            activityKeys.all,
          ])
        );
    },
    [syncKeys]
  );

  // --- ENTITIES ---
  const saveCustomer = useCallback(
    (customer) => {
      const req = customer.id ? customerApi.update(customer.id, customer) : customerApi.create(customer);
      return req.then(() => syncKeys([customerKeys.all]));
    },
    [syncKeys]
  );

  const saveStaffMember = useCallback(
    (member) => {
      const req = member.id ? staffApi.update(member.id, member) : staffApi.create(member);
      return req.then(() => syncKeys([staffKeys.all]));
    },
    [syncKeys]
  );

  const deleteStaffMember = useCallback(
    (staffId) => {
      return staffApi.remove(staffId).then(() => syncKeys([staffKeys.all]));
    },
    [syncKeys]
  );

  const saveService = useCallback(
    (service) => {
      const req = service.id ? serviceApi.update(service.id, service) : serviceApi.create(service);
      return req.then(() => syncKeys([serviceKeys.all, staffKeys.all]));
    },
    [syncKeys]
  );

  const deleteService = useCallback(
    (serviceId) => {
      return serviceApi.remove(serviceId).then(() => syncKeys([serviceKeys.all]));
    },
    [syncKeys]
  );

  const updateBusiness = useCallback(
    (businessId, updates) => {
      return businessApi.update(businessId, updates).then(() => syncKeys([businessKeys.all]));
    },
    [syncKeys]
  );

  const updateDemoPreferences = useCallback(
    (updates) => {
      return settingsApi.updateDemoPreferences(updates).then(() => syncKeys([settingsKeys.demoPreferences()]));
    },
    [syncKeys]
  );

  const addReview = useCallback(
    (review) => {
      return reviewApi.create(review).then(() => syncKeys([reviewKeys.all, businessKeys.all]));
    },
    [syncKeys]
  );

  // --- NOTIFICATIONS (with optimistic read updates & rollback) ---
  const sendDemoChannelNotification = useCallback(
    (payload) => {
      if (!payload?.channel || payload.channel === 'none') return Promise.resolve();
      return notificationApi
        .sendDemoChannel(payload)
        .then(() => syncKeys([notificationKeys.all, activityKeys.all]));
    },
    [syncKeys]
  );

  const markNotificationRead = useCallback(
    (notifId) => {
      const prev = qc.getQueryData(settingsKeys.snapshot());
      if (prev && Array.isArray(prev.notifications)) {
        qc.setQueryData(settingsKeys.snapshot(), {
          ...prev,
          notifications: prev.notifications.map((n) => (n.id === notifId ? { ...n, read: true } : n)),
        });
      }
      return notificationApi
        .markRead(notifId)
        .then(() => syncKeys([notificationKeys.all]))
        .catch(() => {
          if (prev) qc.setQueryData(settingsKeys.snapshot(), prev);
        });
    },
    [qc, syncKeys]
  );

  const markAllNotificationsRead = useCallback(
    (businessId = null) => {
      const prev = qc.getQueryData(settingsKeys.snapshot());
      if (prev && Array.isArray(prev.notifications)) {
        qc.setQueryData(settingsKeys.snapshot(), {
          ...prev,
          notifications: prev.notifications.map((n) =>
            !businessId || n.businessId === businessId ? { ...n, read: true } : n
          ),
        });
      }
      return notificationApi
        .markAllRead(businessId)
        .then(() => syncKeys([notificationKeys.all]))
        .catch(() => {
          if (prev) qc.setQueryData(settingsKeys.snapshot(), prev);
        });
    },
    [qc, syncKeys]
  );

  const resetDemoData = useCallback(async () => {
    const fresh = await settingsApi.resetDemoData();
    qc.setQueryData(settingsKeys.snapshot(), fresh);
    markSynced();
    const firstId = Array.isArray(fresh?.businesses) && fresh.businesses[0]?.id
      ? fresh.businesses[0].id
      : 'biz_shifa_care';
    setActiveBusinessId(firstId);
    await qc.invalidateQueries();
  }, [qc, markSynced, setActiveBusinessId]);

  const activeBusiness = useMemo(
    () => state?.businesses?.find((b) => b.id === activeBusinessId) || state?.businesses?.[0],
    [state?.businesses, activeBusinessId]
  );

  const getQueueSummary = useCallback(
    (businessId) => getBusinessQueueSummary(state, businessId),
    [state]
  );

  const trackToken = useCallback(
    (token) => getTokenTrackingDetails(state, token),
    [state]
  );

  const value = {
    state,
    activeBusinessId,
    activeBusiness,
    setActiveBusinessId,
    lastSyncedAt,
    walkInModalOpen,
    openWalkInModal,
    closeWalkInModal,
    getQueueSummary,
    trackToken,
    setQueueRunState,
    callNextToken,
    updateQueueEntryStatus,
    toggleQueuePriority,
    addWalkInToken,
    stepDemoSimulation,
    createAppointment,
    updateAppointment,
    saveCustomer,
    saveStaffMember,
    deleteStaffMember,
    saveService,
    deleteService,
    updateBusiness,
    updateDemoPreferences,
    addReview,
    sendDemoChannelNotification,
    markNotificationRead,
    markAllNotificationsRead,
    resetDemoData,
  };

  return <NexTurnContext.Provider value={value}>{children}</NexTurnContext.Provider>;
}

export function useNexTurn() {
  const ctx = useContext(NexTurnContext);
  if (!ctx) throw new Error('useNexTurn must be used within NexTurnProvider');
  return ctx;
}
