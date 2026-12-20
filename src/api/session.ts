import { create } from 'zustand';

/**
 * The sign-in of this browser.
 *
 * - The access token (15 minutes) lives in memory only.
 * - The refresh token (14 days, works once) is kept in localStorage, so a page reload or a second
 *   tab stays signed in. The server issues a new one on every refresh.
 */
const KEY = 'nexturn_session';

interface Stored {
  refresh: string;
  userId: number;
}

let accessToken: string | null = null;

function read(): Stored | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null;
  }
}

export const useSession = create<{ signedIn: boolean }>(() => ({ signedIn: Boolean(read()) }));

export const getAccessToken = () => accessToken;
export const getRefreshToken = () => read()?.refresh ?? null;

export function startSession(tokens: { access: string; refresh: string }, userId: number) {
  accessToken = tokens.access;
  localStorage.setItem(KEY, JSON.stringify({ refresh: tokens.refresh, userId }));
  useSession.setState({ signedIn: true });
}

export function replaceTokens(tokens: { access: string; refresh: string }) {
  const current = read();
  if (current) startSession(tokens, current.userId);
}

export function endSession() {
  accessToken = null;
  localStorage.removeItem(KEY);
  useSession.setState({ signedIn: false });
}

/** Another tab signed out, or signed in as somebody else: start again with clean data. */
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY) return;
    const before = JSON.parse(event.oldValue ?? 'null')?.userId;
    const after = JSON.parse(event.newValue ?? 'null')?.userId;
    if (before !== after) window.location.reload();
  });
}
