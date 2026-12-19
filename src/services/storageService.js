import { STORAGE_KEY } from '../utils/constants';
import { createSeedData } from '../data/seedData';

export function loadAppState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createSeedData();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.businesses) || !Array.isArray(parsed.queueEntries)) {
      return createSeedData();
    }
    return parsed;
  } catch {
    return createSeedData();
  }
}

export function saveAppState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted preview sessions
  }
}

export function resetAppStateStorage() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  return createSeedData();
}
