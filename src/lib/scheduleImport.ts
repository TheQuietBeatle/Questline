import type { AssignmentTask, ScheduleEvent, WorkspaceData } from '../types';
import { addDaysStr, parseDateStr } from './dates';
import { normalizeTitle } from './dedupe';

/** One row read from a photo, ready to check before it goes on the calendar. */
export interface ScheduleDraft {
  key: string;
  include: boolean;
  title: string;
  kind: 'event' | 'deadline';
  startDate: string;
  endDate: string;
  timeLabel: string;
  location: string;
  course: string;
  notes: string;
  unsure: boolean;
  /** How many weeks in a row to add it. */
  weeks: number;
  weekly: boolean;
  /** The saved item this one would change. */
  match: { id: string; date: string; time: string } | null;
  action: 'add' | 'update';
  already: boolean;
}

const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const date = (v: unknown) => {
  const s = text(v, 10);
  return /^\d{4}-\d\d-\d\d$/.test(s) && parseDateStr(s) ? s : '';
};

function nextWeekday(name: string, today: string): string {
  const base = parseDateStr(today);
  const day = WEEKDAYS.indexOf(name);
  if (!base || day < 0) return '';
  return addDaysStr((day - base.getDay() + 7) % 7, base);
}

/** Find the one saved item with the same title. Several matches mean we can't tell which is meant. */
function findMatch(draft: ScheduleDraft, data: WorkspaceData): Partial<ScheduleDraft> {
  const title = normalizeTitle(draft.title);
  const saved =
    draft.kind === 'event'
      ? data.events.map((e: ScheduleEvent) => ({
          id: e.id,
          title: e.title,
          date: e.startDate,
          time: e.timeLabel,
        }))
      : data.assignments.map((a: AssignmentTask) => ({
          id: a.id,
          title: a.title,
          date: a.dueDate,
          time: '',
        }));
  const same = saved.filter((s) => normalizeTitle(s.title) === title);
  const onDay = same.find((s) => s.date === draft.startDate);
  if (onDay && (draft.kind === 'deadline' || !draft.timeLabel || onDay.time === draft.timeLabel)) {
    return { already: true, include: false };
  }
  const match = onDay ?? (same.length === 1 && !draft.weekly ? same[0] : null);
  return match
    ? { match: { id: match.id, date: match.date, time: match.time }, action: 'update' }
    : {};
}

export function toDrafts(raw: unknown[], data: WorkspaceData, today: string): ScheduleDraft[] {
  return raw.flatMap((value, i) => {
    const r = (value ?? {}) as Record<string, unknown>;
    const title = text(r.title, 140);
    if (!title) return [];
    const weekday = text(r.weekday, 10).toLowerCase();
    const written = date(r.startDate);
    const startDate = written || nextWeekday(weekday, today);
    const end = date(r.endDate);
    const draft: ScheduleDraft = {
      key: `${i}-${title}`,
      include: Boolean(startDate),
      title,
      kind: r.kind === 'deadline' ? 'deadline' : 'event',
      startDate,
      endDate: end > startDate ? end : startDate,
      timeLabel: text(r.timeLabel, 60),
      location: text(r.location, 160),
      course: text(r.course, 100),
      notes: text(r.notes, 1500),
      unsure: r.unsure === true || !startDate,
      weeks: 1,
      weekly: !written && Boolean(startDate),
      match: null,
      action: 'add',
      already: false,
    };
    return [{ ...draft, ...findMatch(draft, data) }];
  });
}

/** The dates a row lands on, one per week. */
export function draftDates(draft: ScheduleDraft): Array<{ start: string; end: string }> {
  const start = parseDateStr(draft.startDate);
  if (!start) return [];
  const end = parseDateStr(draft.endDate) ?? start;
  const weeks = draft.action === 'update' ? 1 : draft.weeks;
  return Array.from({ length: weeks }, (_, i) => ({
    start: addDaysStr(i * 7, start),
    end: addDaysStr(i * 7, end < start ? start : end),
  }));
}
