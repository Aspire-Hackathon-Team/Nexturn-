import { create } from 'zustand';

interface UIState {
  activeBusinessId: string;
  sidebarOpen: boolean;
  walkInModalOpen: boolean;
  lastSyncedAt: string;
  setActiveBusinessId: (businessId: string) => void;
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  openWalkInModal: () => void;
  closeWalkInModal: () => void;
  markSynced: () => void;
}

/**
 * Pure client UI store (no duplicated React Query server data).
 */
export const useUIStore = create<UIState>((set) => ({
  activeBusinessId: 'biz_shifa_care',
  sidebarOpen: false,
  walkInModalOpen: false,
  lastSyncedAt: new Date().toISOString(),
  setActiveBusinessId: (businessId) => set({ activeBusinessId: businessId }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  openWalkInModal: () => set({ walkInModalOpen: true }),
  closeWalkInModal: () => set({ walkInModalOpen: false }),
  markSynced: () => set({ lastSyncedAt: new Date().toISOString() }),
}));
