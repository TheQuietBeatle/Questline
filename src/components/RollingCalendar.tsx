import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Plus, RefreshCw } from 'lucide-react';
import {
  buildNext30Days,
  formatRelativeDue,
  formatShortDate,
  isDateInRange,
  parseDateStr,
} from '../lib/dates';
import { EVENT_TYPE_LABELS } from '../lib/events';
import { isGoogleEventInQuestline, type SyncedGoogleEvent } from '../lib/googleCalendar';
import type { NavSection, WorkspaceData } from '../types';
import { GoogleMark } from './CalendarSyncDrawer';
import { btnSecondaryCls, Panel, PanelHeader, SegmentedTabs } from './StitchUi';

export type CalendarItemKind = 'event' | 'assignment' | 'certificate' | 'book' | 'google';

export interface CalendarEntry {
  id: string;
  kind: CalendarItemKind;
  title: string;
  subtitle: string;
  dateStr: string;
  endDateStr?: string;
  done: boolean;
  targetNav: NavSection;
  googleEvent?: SyncedGoogleEvent;
}

export function buildCalendarEntries(
  data: WorkspaceData,
  googleEvents: SyncedGoogleEvent[] = [],
): CalendarEntry[] {
  const entries: CalendarEntry[] = [];

  for (const ev of data.events) {
    entries.push({
      id: `evt_${ev.id}`,
      kind: 'event',
      title: ev.title,
      subtitle: `${EVENT_TYPE_LABELS[ev.type]}, ${ev.location || 'location to be set'}`,
      dateStr: ev.startDate,
      endDateStr: ev.endDate,
      done: ev.status === 'done',
      targetNav: 'events',
    });
  }

  for (const task of data.assignments) {
    entries.push({
      id: `asg_${task.id}`,
      kind: 'assignment',
      title: task.title,
      subtitle: `${task.scope === 'class' ? 'Class' : 'Personal'}, ${task.courseOrProject}`,
      dateStr: task.dueDate,
      done: task.status === 'done',
      targetNav: 'assignments',
    });
  }

  for (const cert of data.certificates) {
    if (!cert.targetDate) continue;
    entries.push({
      id: `cert_${cert.id}`,
      kind: 'certificate',
      title: cert.title,
      subtitle: `Certificate, ${cert.provider}`,
      dateStr: cert.targetDate,
      done: cert.status === 'earned',
      targetNav: 'certificates',
    });
  }

  for (const book of data.books) {
    if (!book.targetDate) continue;
    entries.push({
      id: `book_${book.id}`,
      kind: 'book',
      title: `Finish: ${book.title}`,
      subtitle: `Book by ${book.author}`,
      dateStr: book.targetDate,
      done: book.status === 'finished',
      targetNav: 'books',
    });
  }

  for (const gEv of googleEvents) {
    if (isGoogleEventInQuestline(gEv, data.events)) continue;
    entries.push({
      id: `gcal_${gEv.id}`,
      kind: 'google',
      title: gEv.title,
      subtitle: ['Google Calendar', gEv.timeLabel, gEv.location].filter(Boolean).join(', '),
      dateStr: gEv.startDate,
      endDateStr: gEv.endDate,
      done: false,
      targetNav: 'events',
      googleEvent: gEv,
    });
  }

  return entries;
}

export const KIND_META: Record<
  CalendarItemKind,
  { label: string; dot: string; text: string; chip: string; edge: string }
> = {
  event: {
    label: 'Event',
    dot: 'bg-accent',
    text: 'text-accent',
    chip: 'bg-accent-soft text-accent',
    edge: 'border-accent',
  },
  assignment: {
    label: 'Deadline',
    dot: 'bg-danger-fill',
    text: 'text-danger',
    chip: 'bg-danger-soft text-danger',
    edge: 'border-danger-fill',
  },
  certificate: {
    label: 'Certificate',
    dot: 'bg-done-fill',
    text: 'text-done',
    chip: 'bg-done-soft text-done',
    edge: 'border-done-fill',
  },
  book: {
    label: 'Book',
    dot: 'bg-book',
    text: 'text-book',
    chip: 'bg-book-soft text-book',
    edge: 'border-book',
  },
  google: {
    label: 'Google',
    dot: 'bg-warn-fill',
    text: 'text-warn',
    chip: 'bg-warn-soft text-warn',
    edge: 'border-warn-fill',
  },
};

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function RollingCalendar({
  data,
  onNavigate,
  onAddEventOnDate,
  googleEvents = [],
  googleConnected = false,
  googleSyncing = false,
  onOpenSync,
  onImportGoogleEvent,
}: {
  data: WorkspaceData;
  onNavigate: (section: NavSection) => void;
  onAddEventOnDate?: (dateStr: string) => void;
  googleEvents?: SyncedGoogleEvent[];
  googleConnected?: boolean;
  googleSyncing?: boolean;
  onOpenSync?: () => void;
  onImportGoogleEvent?: (ev: SyncedGoogleEvent) => Promise<void>;
}) {
  const days = useMemo(() => buildNext30Days(), []);
  const allEntries = useMemo(
    () => buildCalendarEntries(data, googleEvents),
    [data, googleEvents],
  );
  const [filter, setFilter] = useState<'all' | CalendarItemKind>('all');
  const [selectedDate, setSelectedDate] = useState(days[0]?.dateStr ?? '');

  const entries = useMemo(
    () => (filter === 'all' ? allEntries : allEntries.filter((e) => e.kind === filter)),
    [allEntries, filter],
  );

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    for (const day of days) {
      const matches = entries.filter((e) =>
        e.endDateStr
          ? isDateInRange(day.dateStr, e.dateStr, e.endDateStr)
          : e.dateStr === day.dateStr,
      );
      map.set(day.dateStr, matches);
    }
    return map;
  }, [days, entries]);

  const selectedItems = byDay.get(selectedDate) ?? [];
  const totalNext30 = useMemo(() => {
    const start = days[0]?.dateStr ?? '';
    const end = days[days.length - 1]?.dateStr ?? '';
    return entries.filter((e) => e.dateStr >= start && e.dateStr <= end && !e.done).length;
  }, [days, entries]);

  // Blank cells so that every column is one weekday.
  const leading = parseDateStr(days[0].dateStr)?.getDay() ?? 0;
  const trailing = (7 - ((leading + days.length) % 7)) % 7;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="page-title">30-Day Calendar</h1>
          <p className="text-sm text-muted mt-1">
            {totalNext30} open item{totalNext30 === 1 ? '' : 's'} from{' '}
            {formatShortDate(days[0].dateStr)} to {formatShortDate(days[29].dateStr)}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <SegmentedTabs
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All items' },
              { value: 'event', label: 'Events' },
              { value: 'assignment', label: 'Deadlines' },
              { value: 'certificate', label: 'Certificates' },
              { value: 'book', label: 'Books' },
              ...(googleConnected ? [{ value: 'google' as const, label: 'Google' }] : []),
            ]}
          />
          {onOpenSync && (
            <button type="button" onClick={onOpenSync} className={btnSecondaryCls}>
              {googleSyncing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-accent" />
              ) : (
                <GoogleMark className="w-3.5 h-3.5" />
              )}
              <span>{googleConnected ? 'Google Calendar' : 'Sync Google Calendar'}</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        <Panel className="overflow-hidden">
          <div className="grid grid-cols-7 border-b border-line bg-raised">
            {WEEKDAYS.map((name) => (
              <div
                key={name}
                className="px-1 sm:px-2.5 py-2 text-xs font-medium text-faint text-center sm:text-left"
              >
                {name}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-px bg-line">
            {Array.from({ length: leading }, (_, i) => (
              <div key={`lead_${i}`} className="bg-raised" aria-hidden="true" />
            ))}
            {days.map((day) => {
              // Multi-day events first, so a weekend reads as one bar across its days.
              const items = [...(byDay.get(day.dateStr) ?? [])].sort(
                (a, b) => Number(isMultiDay(b)) - Number(isMultiDay(a)),
              );
              const active = day.dateStr === selectedDate;
              const col = (leading + day.offset) % 7;
              return (
                <button
                  key={day.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(day.dateStr)}
                  aria-pressed={active}
                  aria-label={`${day.weekdayShort} ${formatShortDate(day.dateStr)}, ${items.length} item${items.length === 1 ? '' : 's'}`}
                  className={`relative text-left min-h-16 sm:min-h-[116px] pb-2 flex flex-col transition-colors min-w-0 focus-visible:z-10 ${
                    active
                      ? 'bg-raised ring-2 ring-inset ring-accent'
                      : 'bg-surface hover:bg-raised'
                  }`}
                >
                  <span className="px-1 sm:px-2.5 pt-2 flex items-baseline justify-center sm:justify-start gap-1.5">
                    <span
                      className={`text-sm font-semibold tabular-nums ${
                        day.isToday
                          ? 'bg-accent text-on-accent rounded-full min-w-6 h-6 px-1 -my-0.5 inline-flex items-center justify-center'
                          : 'text-ink'
                      }`}
                    >
                      {day.dayNum}
                    </span>
                    {(day.offset === 0 || day.dayNum === 1) && (
                      <span className="hidden sm:inline text-xs text-faint">{day.monthShort}</span>
                    )}
                  </span>

                  <span className="mt-1.5 hidden sm:flex flex-col gap-1 w-full">
                    {items.slice(0, 3).map((item) => {
                      const multi = isMultiDay(item);
                      const starts = !multi || item.dateStr === day.dateStr || day.offset === 0;
                      const ends = !multi || item.endDateStr === day.dateStr;
                      // The title may run across the days that are left in this week.
                      const daysLeft = multi
                        ? days.filter(
                            (d) => d.offset >= day.offset && d.dateStr <= item.endDateStr!,
                          ).length
                        : 1;
                      const span = Math.min(daysLeft, 7 - col);
                      return (
                        <span
                          key={item.id}
                          className={`block h-[22px] leading-[22px] px-1.5 text-2xs font-medium ${
                            KIND_META[item.kind].chip
                          } ${starts ? 'ml-1.5 rounded-l-md' : ''} ${ends ? 'mr-1.5 rounded-r-md' : '-mr-px'} ${
                            item.done ? 'line-through opacity-70' : ''
                          }`}
                        >
                          {starts || col === 0 ? (
                            <span
                              className="relative z-[1] block truncate"
                              style={{ width: `${span * 100}%` }}
                            >
                              {item.title}
                            </span>
                          ) : (
                            '\u00a0'
                          )}
                        </span>
                      );
                    })}
                    {items.length > 3 && (
                      <span className="px-2.5 text-2xs text-faint">{items.length - 3} more</span>
                    )}
                  </span>
                  <span className="mt-1.5 flex sm:hidden justify-center gap-1" aria-hidden="true">
                    {Array.from(new Set(items.map((i) => i.kind))).map((k) => (
                      <span key={k} className={`w-2 h-2 rounded-full ${KIND_META[k].dot}`} />
                    ))}
                  </span>
                </button>
              );
            })}
            {Array.from({ length: trailing }, (_, i) => (
              <div key={`trail_${i}`} className="bg-raised" aria-hidden="true" />
            ))}
          </div>
        </Panel>

        <Panel className="xl:sticky xl:top-24">
          <PanelHeader
            title={formatShortDate(selectedDate)}
            meta={formatRelativeDue(selectedDate)}
          />
          <div className="p-5">
            {selectedItems.length === 0 ? (
              <p className="text-sm text-muted">Nothing on this day.</p>
            ) : (
              <ul className="space-y-4">
                {selectedItems.map((item) => (
                  <li key={item.id} className={`pl-3 border-l-[3px] ${KIND_META[item.kind].edge}`}>
                    <div className={`text-2xs font-semibold ${KIND_META[item.kind].text}`}>
                      {KIND_META[item.kind].label}
                      {item.done ? ', done' : ''}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.googleEvent?.htmlLink) return;
                        onNavigate(item.targetNav);
                      }}
                      className={`mt-0.5 text-left text-base leading-snug font-semibold hover:text-accent hover:underline underline-offset-2 ${
                        item.done ? 'line-through text-faint' : 'text-ink'
                      } ${item.googleEvent ? 'cursor-default hover:text-ink hover:no-underline' : ''}`}
                    >
                      {item.title}
                    </button>
                    <p className="text-xs text-muted mt-0.5">{item.subtitle}</p>
                    {item.googleEvent && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-3 text-2xs font-medium">
                        {onImportGoogleEvent && (
                          <button
                            type="button"
                            onClick={() => void onImportGoogleEvent(item.googleEvent!)}
                            className="text-accent hover:underline underline-offset-2"
                          >
                            Import to Events
                          </button>
                        )}
                        {item.googleEvent.htmlLink && (
                          <a
                            href={item.googleEvent.htmlLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-muted hover:text-ink"
                          >
                            <span>Open in Google</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
            {onAddEventOnDate && (
              <button
                type="button"
                onClick={() => onAddEventOnDate(selectedDate)}
                className={`${btnSecondaryCls} mt-5 w-full`}
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add event on {formatShortDate(selectedDate)}</span>
              </button>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function isMultiDay(entry: CalendarEntry): boolean {
  return Boolean(entry.endDateStr && entry.endDateStr > entry.dateStr);
}
