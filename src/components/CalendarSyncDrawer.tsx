import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  ExternalLink,
  RefreshCw,
  Unlink,
} from 'lucide-react';
import { buildCalendarMonths, clampMonthCount, formatRelativeDue, formatShortDate } from '../lib/dates';
import {
  canWriteCalendar,
  isGoogleEventInQuestline,
  isQuestlineItemInGoogle,
  type GoogleCalendarListItem,
  type PushableCalendarItem,
  type SyncedGoogleEvent,
} from '../lib/googleCalendar';
import type { WorkspaceData } from '../types';
import {
  Badge,
  btnPrimaryCls,
  btnSecondaryCls,
  CheckBox,
  SegmentedTabs,
  selectCls,
  SlideDrawer,
} from './StitchUi';

export function GoogleMark({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

function buildPushableItems(data: WorkspaceData, monthsCount: number): PushableCalendarItem[] {
  const months = buildCalendarMonths(monthsCount);
  const minDate = months[0]?.days[0]?.dateStr ?? '';
  const lastMonth = months[months.length - 1];
  const maxDate = lastMonth?.days[lastMonth.days.length - 1]?.dateStr ?? '';
  const items: PushableCalendarItem[] = [];

  for (const ev of data.events) {
    if (ev.status === 'done') continue;
    if (ev.endDate < minDate || ev.startDate > maxDate) continue;
    items.push({
      id: ev.id,
      kind: 'event',
      title: ev.title,
      startDate: ev.startDate,
      endDate: ev.endDate || ev.startDate,
      location: ev.location,
      description: [ev.timeLabel, ev.notes].filter(Boolean).join('\n'),
    });
  }

  for (const task of data.assignments) {
    if (task.status === 'done') continue;
    if (task.dueDate < minDate || task.dueDate > maxDate) continue;
    items.push({
      id: task.id,
      kind: 'assignment',
      title: `Due: ${task.title}`,
      startDate: task.dueDate,
      endDate: task.dueDate,
      description: [`${task.scope === 'class' ? 'Class' : 'Personal'}: ${task.courseOrProject}`, task.notes]
        .filter(Boolean)
        .join('\n'),
    });
  }

  for (const cert of data.certificates) {
    if (cert.status === 'earned' || !cert.targetDate) continue;
    if (cert.targetDate < minDate || cert.targetDate > maxDate) continue;
    items.push({
      id: cert.id,
      kind: 'certificate',
      title: `Cert target: ${cert.title}`,
      startDate: cert.targetDate,
      endDate: cert.targetDate,
      description: [cert.provider, cert.url, cert.notes].filter(Boolean).join('\n'),
    });
  }

  for (const book of data.books) {
    if (book.status === 'finished' || !book.targetDate) continue;
    if (book.targetDate < minDate || book.targetDate > maxDate) continue;
    items.push({
      id: book.id,
      kind: 'book',
      title: `Finish: ${book.title}`,
      startDate: book.targetDate,
      endDate: book.targetDate,
      description: [`Book by ${book.author}`, book.notes].filter(Boolean).join('\n'),
    });
  }

  return items.sort((a, b) => a.startDate.localeCompare(b.startDate));
}

const KIND_LABELS: Record<PushableCalendarItem['kind'], string> = {
  event: 'Event',
  assignment: 'Deadline',
  certificate: 'Certificate',
  book: 'Book',
};

export function CalendarSyncDrawer({
  open,
  onClose,
  data,
  monthsCount = 1,
  connected,
  remembered = false,
  connecting,
  syncing,
  syncError,
  calendars,
  selectedCalendarId,
  onSelectCalendar,
  googleEvents,
  onConnect,
  onDisconnect,
  onRefresh,
  onImportFromGoogle,
  onPushToGoogle,
}: {
  open: boolean;
  onClose: () => void;
  data: WorkspaceData;
  monthsCount?: number;
  connected: boolean;
  remembered?: boolean;
  connecting: boolean;
  syncing: boolean;
  syncError: string;
  calendars: GoogleCalendarListItem[];
  selectedCalendarId: string;
  onSelectCalendar: (id: string) => void;
  googleEvents: SyncedGoogleEvent[];
  onConnect: () => Promise<void>;
  onDisconnect: () => void;
  onRefresh: () => Promise<void>;
  onImportFromGoogle: (events: SyncedGoogleEvent[]) => Promise<void>;
  onPushToGoogle: (items: PushableCalendarItem[]) => Promise<void>;
}) {
  const safeMonths = clampMonthCount(monthsCount);
  const windowLabel = safeMonths === 1 ? 'this month' : `next ${safeMonths} months`;
  const [tab, setTab] = useState<'pull' | 'push'>('pull');
  const [selectedPullIds, setSelectedPullIds] = useState<Set<string>>(new Set());
  const [selectedPushIds, setSelectedPushIds] = useState<Set<string>>(new Set());
  const [importing, setImporting] = useState(false);
  const [pushing, setPushing] = useState(false);
  const [confirmPushOpen, setConfirmPushOpen] = useState(false);

  const selectedCalendar = useMemo(
    () => calendars.find((c) => c.id === selectedCalendarId) ?? calendars[0],
    [calendars, selectedCalendarId],
  );
  const writable = canWriteCalendar(selectedCalendar);

  const pullStatus = useMemo(
    () =>
      googleEvents.map((ev) => ({
        event: ev,
        exists: isGoogleEventInQuestline(ev, data.events),
      })),
    [googleEvents, data.events],
  );

  const pushableItems = useMemo(() => buildPushableItems(data, safeMonths), [data, safeMonths]);
  const pushStatus = useMemo(
    () =>
      pushableItems.map((item) => ({
        item,
        exists: isQuestlineItemInGoogle(item, googleEvents),
      })),
    [pushableItems, googleEvents],
  );

  useEffect(() => {
    if (!open) {
      setConfirmPushOpen(false);
    }
  }, [open]);

  // Clear stale selections when switching calendars or disconnecting
  useEffect(() => {
    setSelectedPullIds(new Set());
    setSelectedPushIds(new Set());
    setConfirmPushOpen(false);
  }, [selectedCalendarId, connected]);

  const togglePull = (id: string, disabled: boolean) => {
    if (disabled) return;
    setSelectedPullIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const togglePush = (id: string, disabled: boolean) => {
    if (disabled) return;
    setSelectedPushIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const newPullEvents = pullStatus.filter((r) => !r.exists).map((r) => r.event);
  const newPushItems = pushStatus.filter((r) => !r.exists).map((r) => r.item);

  const pickedPull = newPullEvents.filter((ev) => selectedPullIds.has(ev.id));
  const pickedPush = newPushItems.filter((item) => selectedPushIds.has(item.id));

  const handleImport = async () => {
    if (pickedPull.length === 0) return;
    setImporting(true);
    try {
      await onImportFromGoogle(pickedPull);
      setSelectedPullIds(new Set());
    } finally {
      setImporting(false);
    }
  };

  const handleConfirmPush = async () => {
    if (pickedPush.length === 0) return;
    setPushing(true);
    try {
      await onPushToGoogle(pickedPush);
      setSelectedPushIds(new Set());
      setConfirmPushOpen(false);
    } finally {
      setPushing(false);
    }
  };

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title="Google Calendar sync"
      subtitle="See upcoming events in Questline, import them, or add your deadlines to Google Calendar."
    >
      {!connected ? (
        <div className="space-y-5">
          <div className="p-5 rounded-xl border border-line bg-raised space-y-3">
            <div className="w-10 h-10 rounded-xl bg-accent-soft text-accent flex items-center justify-center">
              <CalendarDays className="w-5 h-5" />
            </div>
            <h3 className="text-base font-semibold text-ink">
              {remembered ? 'Reconnect your Google Calendar' : 'Connect your Google Calendar'}
            </h3>
            <p className="text-sm text-muted leading-relaxed">
              {remembered
                ? `Questline remembers your Google Calendar setup. Reconnect to refresh events for ${windowLabel}.`
                : `Questline will read events for ${windowLabel} so they appear right on your calendar, and let you choose which items to import or send back to Google Calendar.`}
            </p>
            <p className="text-xs text-faint">
              You are always asked before anything is added to Google Calendar.
            </p>
          </div>

          {syncError && (
            <p
              role="alert"
              className="text-xs text-danger bg-danger-soft border border-danger-line rounded-xl px-3.5 py-2.5"
            >
              {syncError}
            </p>
          )}

          <button
            type="button"
            onClick={() => void onConnect()}
            disabled={connecting}
            className="w-full h-11 inline-flex items-center justify-center gap-2.5 text-sm font-semibold text-ink bg-surface border border-line-strong hover:bg-raised rounded-full press disabled:opacity-60"
          >
            <GoogleMark className="w-4 h-4" />
            <span>
              {connecting
                ? 'Connecting…'
                : remembered
                  ? 'Reconnect Google Calendar'
                  : 'Sign in with Google Calendar'}
            </span>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Calendar selector & actions */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3.5 rounded-xl border border-line bg-raised">
            <div className="min-w-0 flex-1">
              <label htmlFor="gcal-select" className="sr-only">
                Choose Google Calendar
              </label>
              <select
                id="gcal-select"
                value={selectedCalendarId}
                onChange={(e) => onSelectCalendar(e.target.value)}
                disabled={syncing || calendars.length === 0}
                className={`${selectCls} w-full`}
              >
                {calendars.length === 0 ? (
                  <option value="primary">Primary calendar</option>
                ) : (
                  calendars.map((cal) => (
                    <option key={cal.id} value={cal.id}>
                      {cal.summary}
                      {cal.primary ? ' (Primary)' : ''}
                      {!canWriteCalendar(cal) ? ' — Read only' : ''}
                    </option>
                  ))
                )}
              </select>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void onRefresh()}
                disabled={syncing}
                aria-label="Refresh Google Calendar events"
                className={btnSecondaryCls}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Syncing…' : 'Refresh'}</span>
              </button>
              <button
                type="button"
                onClick={onDisconnect}
                aria-label="Disconnect Google Calendar"
                title="Disconnect Google Calendar"
                className="p-2 text-faint hover:text-danger hover:bg-danger-soft rounded-full transition-colors"
              >
                <Unlink className="w-4 h-4" />
              </button>
            </div>
          </div>

          {syncError && (
            <div
              role="alert"
              className="flex flex-col gap-2.5 text-xs text-danger bg-danger-soft border border-danger-line rounded-xl px-3.5 py-3"
            >
              <span>{syncError}</span>
              <button
                type="button"
                onClick={() => void onConnect()}
                disabled={connecting}
                className="self-start inline-flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-ink bg-surface border border-line-strong hover:bg-canvas rounded-full"
              >
                <GoogleMark className="w-3.5 h-3.5" />
                <span>{connecting ? 'Reconnecting…' : 'Reconnect Google Calendar'}</span>
              </button>
            </div>
          )}

          <SegmentedTabs
            value={tab}
            onChange={(next) => {
              setTab(next);
              setConfirmPushOpen(false);
            }}
            options={[
              { value: 'pull', label: `From Google (${googleEvents.length})` },
              { value: 'push', label: `To Google (${pushableItems.length})` },
            ]}
          />

          {syncing && googleEvents.length === 0 ? (
            <div className="space-y-2.5 animate-pulse">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-16 bg-raised border border-line rounded-xl" />
              ))}
            </div>
          ) : tab === 'pull' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-muted tabular-nums">
                  {newPullEvents.length} new in {windowLabel}
                </span>
                {newPullEvents.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedPullIds.size === newPullEvents.length) {
                        setSelectedPullIds(new Set());
                      } else {
                        setSelectedPullIds(new Set(newPullEvents.map((e) => e.id)));
                      }
                    }}
                    className="font-medium text-accent hover:underline underline-offset-2"
                  >
                    {selectedPullIds.size === newPullEvents.length ? 'Clear all' : 'Select all new'}
                  </button>
                )}
              </div>

              {pullStatus.length === 0 ? (
                <div className="p-6 text-center rounded-xl border border-dashed border-seam bg-raised text-xs text-muted">
                  No events found in {windowLabel} on this calendar.
                </div>
              ) : (
                <div className="border border-line rounded-xl divide-y divide-subtle max-h-[380px] overflow-y-auto stitch-scroll">
                  {pullStatus.map(({ event, exists }) => {
                    const checked = !exists && selectedPullIds.has(event.id);
                    const dateLabel =
                      event.endDate !== event.startDate
                        ? `${formatShortDate(event.startDate)} – ${formatShortDate(event.endDate)}`
                        : formatShortDate(event.startDate);
                    return (
                      <div
                        key={event.id}
                        className={`p-3.5 flex items-start gap-3 ${
                          exists ? 'bg-raised opacity-75' : 'hover:bg-raised'
                        }`}
                      >
                        <CheckBox
                          checked={checked || exists}
                          onToggle={() => togglePull(event.id, exists)}
                          label={exists ? `${event.title} already added` : `Select ${event.title}`}
                          className={`mt-0.5 ${exists ? 'opacity-50 pointer-events-none' : ''}`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-ink">{event.title}</span>
                            {exists ? (
                              <Badge tone="neutral">Already added</Badge>
                            ) : (
                              event.htmlLink && (
                                <a
                                  href={event.htmlLink}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-2xs font-medium text-accent hover:underline shrink-0"
                                >
                                  <span>Open</span>
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              )
                            )}
                          </div>
                          <div className="text-2xs text-faint mt-0.5 tabular-nums">
                            {[dateLabel, formatRelativeDue(event.startDate), event.timeLabel]
                              .filter(Boolean)
                              .join(' · ')}
                          </div>
                          {event.location && (
                            <p className="text-2xs text-muted mt-0.5 truncate">{event.location}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <button type="button" onClick={onClose} className={btnSecondaryCls}>
                  Done
                </button>
                <button
                  type="button"
                  onClick={() => void handleImport()}
                  disabled={importing || pickedPull.length === 0}
                  className={btnPrimaryCls}
                >
                  {importing
                    ? 'Importing…'
                    : `Import ${pickedPull.length} event${pickedPull.length === 1 ? '' : 's'}`}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {!writable && (
                <div className="text-xs text-warn bg-warn-soft border border-warn-line rounded-xl px-3.5 py-2.5">
                  This calendar is read-only. Choose a calendar you can edit to add events to it.
                </div>
              )}

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-muted tabular-nums">
                  {newPushItems.length} not yet on this calendar
                </span>
                {writable && newPushItems.length > 0 && !confirmPushOpen && (
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedPushIds.size === newPushItems.length) {
                        setSelectedPushIds(new Set());
                      } else {
                        setSelectedPushIds(new Set(newPushItems.map((e) => e.id)));
                      }
                    }}
                    className="font-medium text-accent hover:underline underline-offset-2"
                  >
                    {selectedPushIds.size === newPushItems.length ? 'Clear all' : 'Select all new'}
                  </button>
                )}
              </div>

              {pushStatus.length === 0 ? (
                <div className="p-6 text-center rounded-xl border border-dashed border-seam bg-raised text-xs text-muted">
                  No open Questline events, deadlines, or targets in {windowLabel}.
                </div>
              ) : (
                <div className="border border-line rounded-xl divide-y divide-subtle max-h-[340px] overflow-y-auto stitch-scroll">
                  {pushStatus.map(({ item, exists }) => {
                    const disabled = exists || !writable || confirmPushOpen;
                    const checked = !exists && selectedPushIds.has(item.id);
                    return (
                      <div
                        key={`${item.kind}_${item.id}`}
                        className={`p-3.5 flex items-start gap-3 ${
                          exists ? 'bg-raised opacity-75' : 'hover:bg-raised'
                        }`}
                      >
                        <CheckBox
                          checked={checked || exists}
                          onToggle={() => togglePush(item.id, disabled)}
                          label={exists ? `${item.title} already synced` : `Select ${item.title}`}
                          className={`mt-0.5 ${disabled ? 'opacity-50 pointer-events-none' : ''}`}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-ink">{item.title}</span>
                            {exists ? (
                              <Badge tone="done">Synced</Badge>
                            ) : (
                              <Badge tone="accent">{KIND_LABELS[item.kind]}</Badge>
                            )}
                          </div>
                          <div className="text-2xs text-faint mt-0.5 tabular-nums">
                            {item.endDate !== item.startDate
                              ? `${formatShortDate(item.startDate)} – ${formatShortDate(item.endDate)}`
                              : formatShortDate(item.startDate)}{' '}
                            · {formatRelativeDue(item.startDate)}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Explicit confirmation step before mutating Google Calendar */}
              {confirmPushOpen ? (
                <div className="p-4 rounded-xl border border-warn-line bg-warn-soft space-y-3">
                  <div className="text-xs text-ink">
                    <span className="font-semibold">
                      Add {pickedPush.length} all-day event{pickedPush.length === 1 ? '' : 's'} to{' '}
                      &ldquo;{selectedCalendar?.summary || 'Primary calendar'}&rdquo;?
                    </span>
                    <ul className="mt-2 space-y-1 text-muted list-disc pl-4 max-h-28 overflow-y-auto">
                      {pickedPush.map((it) => (
                        <li key={`${it.kind}_${it.id}`}>
                          {it.title} ({formatShortDate(it.startDate)})
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmPushOpen(false)}
                      disabled={pushing}
                      className={btnSecondaryCls}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleConfirmPush()}
                      disabled={pushing}
                      className={btnPrimaryCls}
                    >
                      {pushing ? 'Adding…' : 'Confirm & add'}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button type="button" onClick={onClose} className={btnSecondaryCls}>
                    Done
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmPushOpen(true)}
                    disabled={!writable || pickedPush.length === 0}
                    className={btnPrimaryCls}
                  >
                    Add {pickedPush.length} to Google Calendar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </SlideDrawer>
  );
}
