import { addDaysStr, toDateStr } from './dates';
import type { ScheduleEvent } from '../types';

const GCAL_BASE = 'https://www.googleapis.com/calendar/v3';

export interface GoogleCalendarListItem {
  id: string;
  summary: string;
  primary?: boolean;
  accessRole: string;
  backgroundColor?: string;
}

export interface GoogleCalendarRawEvent {
  id: string;
  summary?: string;
  description?: string;
  location?: string;
  htmlLink?: string;
  status?: string;
  start?: { date?: string; dateTime?: string };
  end?: { date?: string; dateTime?: string };
  extendedProperties?: {
    private?: {
      questlineId?: string;
      questlineKind?: string;
    };
  };
}

export interface SyncedGoogleEvent {
  id: string;
  title: string;
  startDate: string; // YYYY-MM-DD (inclusive)
  endDate: string;   // YYYY-MM-DD (inclusive)
  timeLabel: string;
  location: string;
  description: string;
  htmlLink: string;
  allDay: boolean;
  questlineId?: string;
}

export interface PushableCalendarItem {
  id: string;
  kind: 'event' | 'assignment' | 'certificate' | 'book';
  title: string;
  startDate: string;
  endDate: string;
  location?: string;
  description?: string;
}

export class CalendarApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'CalendarApiError';
    this.status = status;
  }
}

async function gcalFetch<T>(token: string, path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(`${GCAL_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(init.headers ?? {}),
    },
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401) {
      throw new CalendarApiError('Your Google Calendar session expired. Please reconnect.', 401);
    }
    if (res.status === 403) {
      throw new CalendarApiError(
        'Google Calendar permission is required. Reconnect and allow calendar access.',
        403,
      );
    }
    const apiMsg =
      typeof payload?.error?.message === 'string'
        ? payload.error.message
        : `Google Calendar request failed (${res.status}).`;
    throw new CalendarApiError(apiMsg, res.status);
  }

  return payload as T;
}

export async function fetchCalendarList(token: string): Promise<GoogleCalendarListItem[]> {
  const data = await gcalFetch<{ items?: GoogleCalendarListItem[] }>(
    token,
    '/users/me/calendarList?minAccessRole=reader',
  );
  const items = Array.isArray(data.items) ? data.items : [];
  return items.sort((a, b) => Number(Boolean(b.primary)) - Number(Boolean(a.primary)));
}

function formatClockTime(d: Date): string {
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
}

function safeCalendarHref(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  return trimmed.startsWith('https://') ? trimmed : '';
}

function normalizeMatchKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function subtractOneDayStr(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  return toDateStr(new Date(y, m - 1, d - 1));
}

function addOneDayStr(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [y, m, d] = dateStr.split('-').map(Number);
  return toDateStr(new Date(y, m - 1, d + 1));
}

export function normalizeGoogleEvent(ev: GoogleCalendarRawEvent): SyncedGoogleEvent | null {
  if (ev.status === 'cancelled') return null;
  const title = (ev.summary || '').trim() || '(No title)';
  const allDay = Boolean(ev.start?.date);

  let startDate = '';
  let endDate = '';
  let timeLabel = '';

  if (ev.start?.date) {
    startDate = ev.start.date;
    // Google Calendar all-day end.date is exclusive; convert to inclusive YYYY-MM-DD.
    const rawEnd = ev.end?.date ? subtractOneDayStr(ev.end.date) : startDate;
    endDate = rawEnd >= startDate ? rawEnd : startDate;
    timeLabel = 'All day';
  } else if (ev.start?.dateTime) {
    const startDt = new Date(ev.start.dateTime);
    if (Number.isNaN(startDt.getTime())) return null;
    startDate = toDateStr(startDt);
    if (ev.end?.dateTime) {
      const endDt = new Date(ev.end.dateTime);
      if (!Number.isNaN(endDt.getTime())) {
        const rawEnd = toDateStr(endDt);
        endDate = rawEnd >= startDate ? rawEnd : startDate;
        timeLabel =
          rawEnd === startDate
            ? `${formatClockTime(startDt)} – ${formatClockTime(endDt)}`
            : formatClockTime(startDt);
      } else {
        endDate = startDate;
        timeLabel = formatClockTime(startDt);
      }
    } else {
      endDate = startDate;
      timeLabel = formatClockTime(startDt);
    }
  } else {
    return null;
  }

  return {
    id: ev.id,
    title,
    startDate,
    endDate,
    timeLabel,
    location: (ev.location || '').trim(),
    description: (ev.description || '').trim(),
    htmlLink: safeCalendarHref(ev.htmlLink),
    allDay,
    questlineId: ev.extendedProperties?.private?.questlineId,
  };
}

export async function fetchUpcomingGoogleEvents(
  token: string,
  calendarId = 'primary',
  daysAhead = 30,
  includeCurrentMonth = false,
): Promise<SyncedGoogleEvent[]> {
  const now = new Date();
  const startDt = includeCurrentMonth
    ? new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0)
    : new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const clampedDays = Math.max(1, Math.min(220, Math.round(daysAhead)));
  const endWindowStr = addDaysStr(clampedDays, new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  const [ey, em, ed] = endWindowStr.split('-').map(Number);
  const endOfWindow = new Date(ey, em - 1, ed, 23, 59, 59);

  const out: SyncedGoogleEvent[] = [];
  let pageToken = '';

  for (let page = 0; page < 4; page += 1) {
    const params = new URLSearchParams({
      singleEvents: 'true',
      orderBy: 'startTime',
      timeMin: startDt.toISOString(),
      timeMax: endOfWindow.toISOString(),
      maxResults: '250',
    });
    if (pageToken) {
      params.set('pageToken', pageToken);
    }

    const data = await gcalFetch<{ items?: GoogleCalendarRawEvent[]; nextPageToken?: string }>(
      token,
      `/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`,
    );

    for (const raw of Array.isArray(data.items) ? data.items : []) {
      const parsed = normalizeGoogleEvent(raw);
      if (parsed) out.push(parsed);
    }

    if (!data.nextPageToken) break;
    pageToken = data.nextPageToken;
  }

  return out;
}

export async function createGoogleCalendarEvent(
  token: string,
  calendarId: string,
  item: PushableCalendarItem,
): Promise<SyncedGoogleEvent | null> {
  const endExclusive = addOneDayStr(item.endDate && item.endDate >= item.startDate ? item.endDate : item.startDate);
  const body = {
    summary: item.title.slice(0, 140),
    description: (item.description || '').slice(0, 1500),
    ...(item.location ? { location: item.location.slice(0, 160) } : {}),
    start: { date: item.startDate },
    end: { date: endExclusive },
    extendedProperties: {
      private: {
        questlineId: item.id,
        questlineKind: item.kind,
      },
    },
  };

  const created = await gcalFetch<GoogleCalendarRawEvent>(
    token,
    `/calendars/${encodeURIComponent(calendarId)}/events`,
    {
      method: 'POST',
      body: JSON.stringify(body),
    },
  );
  return normalizeGoogleEvent(created);
}

export function isGoogleEventInQuestline(
  gEvent: SyncedGoogleEvent,
  questlineEvents: ScheduleEvent[],
): boolean {
  const gTitle = normalizeMatchKey(gEvent.title);
  if (!gTitle) return false;
  return questlineEvents.some(
    (ev) => ev.startDate === gEvent.startDate && normalizeMatchKey(ev.title) === gTitle,
  );
}

export function isQuestlineItemInGoogle(
  item: PushableCalendarItem,
  googleEvents: SyncedGoogleEvent[],
): boolean {
  const qTitle = normalizeMatchKey(item.title);
  return googleEvents.some((ev) => {
    if (ev.questlineId && ev.questlineId === item.id) return true;
    return ev.startDate === item.startDate && normalizeMatchKey(ev.title) === qTitle;
  });
}

export function canWriteCalendar(cal: GoogleCalendarListItem | undefined): boolean {
  if (!cal) return false;
  return cal.accessRole === 'owner' || cal.accessRole === 'writer';
}
