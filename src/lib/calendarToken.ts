/**
 * Google Calendar access, kept on this computer so closing and reopening the
 * app doesn't disconnect it. Google ends the access after an hour anyway, and
 * signing out or disconnecting removes it.
 */
const KEY = 'questline_gcal_access';
const LIFETIME_MS = 55 * 60 * 1000;

interface SavedAccess {
  uid: string;
  token: string;
  expiresAt: number;
}

let current: SavedAccess | null = null;

export function keepCalendarToken(uid: string, token: string): void {
  current = { uid, token, expiresAt: Date.now() + LIFETIME_MS };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // It still works until the app closes.
  }
}

export function readCalendarToken(uid: string | undefined): string | null {
  if (!uid) return null;
  if (!current) {
    try {
      current = JSON.parse(window.localStorage.getItem(KEY) ?? 'null');
    } catch {
      current = null;
    }
  }
  if (!current) return null;
  if (current.uid !== uid || !(current.expiresAt > Date.now())) {
    dropCalendarToken();
    return null;
  }
  return current.token;
}

export function dropCalendarToken(): void {
  current = null;
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // Nothing was stored.
  }
}
