import type { SyncedGoogleEvent } from './googleCalendar';

/**
 * The last Google Calendar events that were loaded, kept on this computer so
 * the calendar still shows them offline or before Google is reconnected.
 * Holds events only, never the Google access token.
 */
export interface SavedGoogleEvents {
  savedAt: number;
  events: SyncedGoogleEvent[];
}

const keyFor = (uid: string) => `questline_gcal_events_${uid}`;

export function readGoogleEvents(uid: string): SavedGoogleEvents | null {
  try {
    const saved = JSON.parse(window.localStorage.getItem(keyFor(uid)) ?? 'null');
    return saved && typeof saved.savedAt === 'number' && Array.isArray(saved.events) ? saved : null;
  } catch {
    return null;
  }
}

export function writeGoogleEvents(uid: string, saved: SavedGoogleEvents): void {
  try {
    window.localStorage.setItem(keyFor(uid), JSON.stringify(saved));
  } catch {
    // Storage is full or blocked; the events still show until the app closes.
  }
}

export function clearGoogleEvents(uid: string): void {
  try {
    window.localStorage.removeItem(keyFor(uid));
  } catch {
    // Nothing was stored.
  }
}
