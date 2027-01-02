import { useMemo, useState } from 'react';
import { Camera, ExternalLink, Plus, RefreshCw } from 'lucide-react';
import {
  buildCalendarMonths,
  clampMonthCount,
  formatRelativeDue,
  formatShortDate,
  isDateInRange,
  todayStr,
  type CalendarDay,
} from '../lib/dates';
import { EVENT_TYPE_LABELS } from '../lib/events';
import { isGoogleEventInQuestline, type SyncedGoogleEvent } from '../lib/googleCalendar';
import type { NavSection, WorkspaceData } from '../types';
import { GoogleMark } from './CalendarSyncDrawer';
import { btnSecondaryCls, Panel, PanelHeader, selectCls } from './StitchUi';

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
const MONTH_CHOICES = [1, 2, 3, 4, 5, 6] as const;

export function RollingCalendar({
  data,
  onNavigate,
  onAddEventOnDate,
  monthsCount = 1,
  onChangeMonthsCount,
  onRefresh,
  refreshing = false,
  googleEvents = [],
  googleConnected = false,
  googleRemembered = false,
  googleSavedAt = null,
  googleSyncing = false,
  onOpenSync,
  onAddFromPhoto,
  onImportGoogleEvent,
}: {
  data: WorkspaceData;
  onNavigate: (section: NavSection) => void;
  onAddEventOnDate?: (dateStr: string) => void;
  monthsCount?: number;
  onChangeMonthsCount?: (months: number) => void;
  onRefresh?: () => Promise<void>;
  refreshing?: boolean;
  googleEvents?: SyncedGoogleEvent[];
  googleConnected?: boolean;
  googleRemembered?: boolean;
  googleSavedAt?: number | null;
  googleSyncing?: boolean;
  onOpenSync?: () => void;
  onAddFromPhoto?: () => void;
  onImportGoogleEvent?: (ev: SyncedGoogleEvent) => Promise<void>;
}) {
  const safeMonthsCount = clampMonthCount(monthsCount);
  // Worked out again with fresh data, so an app left open moves on to the new day.
  const months = useMemo(() => buildCalendarMonths(safeMonthsCount), [safeMonthsCount, data]);
  const allDays = useMemo(() => months.flatMap((m) => m.days), [months]);
  const allEntries = useMemo(
    () => buildCalendarEntries(data, googleEvents),
    [data, googleEvents],
  );
  const [filter, setFilter] = useState<'all' | CalendarItemKind>('all');
  const [selectedDate, setSelectedDate] = useState(() => todayStr());

  const entries = useMemo(
    () => (filter === 'all' ? allEntries : allEntries.filter((e) => e.kind === filter)),
    [allEntries, filter],
  );

  const byDay = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    for (const day of allDays) {
      const matches = entries.filter((e) =>
        e.endDateStr
          ? isDateInRange(day.dateStr, e.dateStr, e.endDateStr)
          : e.dateStr === day.dateStr,
      );
      map.set(day.dateStr, matches);
    }
    return map;
  }, [allDays, entries]);

  const selectedItems = byDay.get(selectedDate) ?? [];

  const rangeStart = allDays[0]?.dateStr ?? '';
  const rangeEnd = allDays[allDays.length - 1]?.dateStr ?? '';
  const totalOpenInRange = useMemo(
    () => entries.filter((e) => e.dateStr >= rangeStart && e.dateStr <= rangeEnd && !e.done).length,
    [entries, rangeStart, rangeEnd],
  );

  const filterOptions: Array<{ value: 'all' | CalendarItemKind; label: string }> = [
    { value: 'all', label: 'All items' },
    { value: 'event', label: 'Events' },
    { value: 'assignment', label: 'Deadlines' },
    { value: 'certificate', label: 'Certificates' },
    { value: 'book', label: 'Books' },
  ];
  if (googleConnected || googleEvents.length > 0) {
    filterOptions.push({ value: 'google', label: 'Google' });
  }
  const openCounts = useMemo(() => {
    const counts: Partial<Record<'all' | CalendarItemKind, number>> = {};
    for (const e of allEntries) {
      if (e.done || e.dateStr < rangeStart || e.dateStr > rangeEnd) continue;
      counts.all = (counts.all ?? 0) + 1;
      counts[e.kind] = (counts[e.kind] ?? 0) + 1;
    }
    return counts;
  }, [allEntries, rangeStart, rangeEnd]);

  const rangeLabel =
    months.length === 1
      ? months[0].label
      : `${months[0].monthShort} ${months[0].year === months[months.length - 1].year ? '' : `${months[0].year} `}– ${months[months.length - 1].label}`;

  const isBusy = refreshing || googleSyncing;
  const syncLabel = googleConnected
    ? 'Google Calendar'
    : googleRemembered
      ? 'Reconnect Google'
      : 'Sync Google Calendar';

  const scrollToMonth = (key: string) => {
    const el = document.getElementById(`cal-month-${key}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h1 className="page-title">Calendar</h1>
            <p className="text-sm text-muted mt-1">
              {totalOpenInRange} open item{totalOpenInRange === 1 ? '' : 's'} across {rangeLabel}.
            </p>
            {googleSavedAt !== null && !googleConnected && (
              <p className="text-xs text-muted mt-1">
                Google events saved{' '}
                {new Date(googleSavedAt).toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: 'numeric',
                  minute: '2-digit',
                })}
                . Refresh to update them.
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {onChangeMonthsCount && (
              <select
                value={safeMonthsCount}
                onChange={(e) => onChangeMonthsCount(clampMonthCount(Number(e.target.value)))}
                aria-label="Number of months to display"
                className={selectCls}
              >
                {MONTH_CHOICES.map((n) => (
                  <option key={n} value={n}>
                    {n === 1 ? '1 month' : `${n} months`}
                  </option>
                ))}
              </select>
            )}
            {onRefresh && (
              <button
                type="button"
                onClick={() => void onRefresh()}
                disabled={isBusy}
                aria-label="Refresh calendar"
                className={btnSecondaryCls}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin text-accent' : ''}`} />
                <span>{isBusy ? 'Refreshing…' : 'Refresh'}</span>
              </button>
            )}
            {onAddFromPhoto && (
              <button type="button" onClick={onAddFromPhoto} className={btnSecondaryCls}>
                <Camera className="w-3.5 h-3.5" />
                <span>Add from photo</span>
              </button>
            )}
            {onOpenSync && (
              <button type="button" onClick={onOpenSync} className={btnSecondaryCls}>
                {googleSyncing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-accent" />
                ) : (
                  <GoogleMark className="w-3.5 h-3.5" />
                )}
                <span>{syncLabel}</span>
              </button>
            )}
          </div>
        </div>

        {months.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5" aria-label="Jump to month">
            {months.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => scrollToMonth(m.key)}
                className="px-2.5 py-1 text-2xs font-medium text-muted bg-surface border border-line hover:text-ink hover:border-line-strong rounded-full transition-colors"
              >
                {m.monthShort}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_320px] gap-6 items-start">
        <div className="space-y-6 min-w-0">
          {months.map((month) => {
            const monthStart = month.days[0]?.dateStr ?? '';
            const monthEnd = month.days[month.days.length - 1]?.dateStr ?? '';
            const monthOpenCount = entries.filter(
              (e) => e.dateStr >= monthStart && e.dateStr <= monthEnd && !e.done,
            ).length;

            return (
              <section key={month.key} id={`cal-month-${month.key}`} className="scroll-mt-24">
                <Panel className="overflow-hidden">
                  <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-line bg-raised">
                    <h2 className="text-sm font-semibold text-ink">{month.label}</h2>
                    <span className="text-2xs text-faint tabular-nums">
                      {monthOpenCount} open
                    </span>
                  </div>
                  <div className="grid grid-cols-7 border-b border-line bg-raised/60">
                    {WEEKDAYS.map((name) => (
                      <div
                        key={name}
                        className="px-1 sm:px-2.5 py-1.5 text-2xs font-medium text-faint text-center sm:text-left"
                      >
                        {name}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-px bg-line">
                    {Array.from({ length: month.leading }, (_, i) => (
                      <div key={`lead_${month.key}_${i}`} className="bg-raised" aria-hidden="true" />
                    ))}
                    {month.days.map((day: CalendarDay, idx: number) => {
                      const items = [...(byDay.get(day.dateStr) ?? [])].sort(
                        (a, b) => Number(isMultiDay(b)) - Number(isMultiDay(a)),
                      );
                      const active = day.dateStr === selectedDate;
                      const col = (month.leading + idx) % 7;
                      return (
                        <button
                          key={day.dateStr}
                          type="button"
                          onClick={() => setSelectedDate(day.dateStr)}
                          aria-pressed={active}
                          aria-label={`${day.weekdayShort} ${formatShortDate(day.dateStr)}, ${items.length} item${items.length === 1 ? '' : 's'}`}
                          className={`relative text-left min-h-14 sm:min-h-[104px] pb-2 flex flex-col transition-colors min-w-0 focus-visible:z-10 ${
                            active
                              ? 'bg-raised ring-2 ring-inset ring-accent'
                              : day.isPast
                                ? 'bg-raised/60 hover:bg-raised'
                                : 'bg-surface hover:bg-raised'
                          }`}
                        >
                          <span className="px-1 sm:px-2.5 pt-2 flex items-baseline justify-center sm:justify-start gap-1.5">
                            <span
                              className={`text-sm font-semibold tabular-nums ${
                                day.isToday
                                  ? 'bg-accent text-on-accent rounded-full min-w-6 h-6 px-1 -my-0.5 inline-flex items-center justify-center'
                                  : day.isPast
                                    ? 'text-faint'
                                    : 'text-ink'
                              }`}
                            >
                              {day.dayNum}
                            </span>
                          </span>

                          <span className="mt-1.5 hidden sm:flex flex-col gap-1 w-full">
                            {items.slice(0, 3).map((item) => {
                              const multi = isMultiDay(item);
                              const starts = !multi || item.dateStr === day.dateStr || idx === 0;
                              const ends =
                                !multi ||
                                item.endDateStr === day.dateStr ||
                                idx === month.days.length - 1;
                              const daysLeft = multi
                                ? month.days.filter(
                                    (d, j) => j >= idx && d.dateStr <= item.endDateStr!,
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
                              <span className="px-2.5 text-2xs text-faint">
                                {items.length - 3} more
                              </span>
                            )}
                          </span>
                          <span
                            className="mt-1.5 flex sm:hidden justify-center gap-1"
                            aria-hidden="true"
                          >
                            {Array.from(new Set(items.map((i) => i.kind))).map((k) => (
                              <span key={k} className={`w-2 h-2 rounded-full ${KIND_META[k].dot}`} />
                            ))}
                          </span>
                        </button>
                      );
                    })}
                    {Array.from({ length: month.trailing }, (_, i) => (
                      <div key={`trail_${month.key}_${i}`} className="bg-raised" aria-hidden="true" />
                    ))}
                  </div>
                </Panel>
              </section>
            );
          })}
        </div>

        <aside className="space-y-6 min-w-0 xl:sticky xl:top-24">
          <Panel>
            <PanelHeader
              title={formatShortDate(selectedDate)}
              meta={formatRelativeDue(selectedDate)}
            />
            <div className="p-5">
              {selectedItems.length === 0 ? (
                <p className="text-sm text-muted">Nothing on this day.</p>
              ) : (
                <ul className="space-y-4 max-h-[38vh] overflow-y-auto stitch-scroll">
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

          <Panel>
            <PanelHeader title="Show" meta="Open items in these months" />
            <div className="p-2.5 space-y-0.5" role="group" aria-label="Show on calendar">
              {filterOptions.map((opt) => {
                const active = opt.value === filter;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilter(opt.value)}
                    className={`w-full h-10 px-3 flex items-center gap-3 rounded-xl text-sm text-left transition-colors ${
                      active
                        ? 'bg-accent-soft text-accent font-semibold'
                        : 'text-ink hover:bg-raised'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        opt.value === 'all' ? 'border-2 border-current' : KIND_META[opt.value].dot
                      }`}
                    />
                    <span className="flex-1 truncate">{opt.label}</span>
                    <span
                      className={`text-xs tabular-nums ${active ? 'text-accent' : 'text-muted'}`}
                    >
                      {openCounts[opt.value] ?? 0}
                    </span>
                  </button>
                );
              })}
            </div>
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function isMultiDay(entry: CalendarEntry): boolean {
  return Boolean(entry.endDateStr && entry.endDateStr > entry.dateStr);
}
