import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  buildNext30Days,
  formatRelativeDue,
  formatShortDate,
  isDateInRange,
} from '../lib/dates';
import type { NavSection, WorkspaceData } from '../types';
import { Panel, PanelHeader, SegmentedTabs } from './StitchUi';

export type CalendarItemKind = 'event' | 'assignment' | 'certificate' | 'book';

export interface CalendarEntry {
  id: string;
  kind: CalendarItemKind;
  title: string;
  subtitle: string;
  dateStr: string;
  endDateStr?: string;
  done: boolean;
  targetNav: NavSection;
}

export function buildCalendarEntries(data: WorkspaceData): CalendarEntry[] {
  const entries: CalendarEntry[] = [];

  for (const ev of data.events) {
    entries.push({
      id: `evt_${ev.id}`,
      kind: 'event',
      title: ev.title,
      subtitle: `${ev.type.toUpperCase().slice(0, 1) + ev.type.slice(1)} · ${ev.location || 'Location TBD'}`,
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
      subtitle: `${task.scope === 'class' ? 'Class' : 'Personal'} · ${task.courseOrProject}`,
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
      subtitle: `Certificate · ${cert.provider}`,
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
      subtitle: `Book · ${book.author}`,
      dateStr: book.targetDate,
      done: book.status === 'finished',
      targetNav: 'books',
    });
  }

  return entries;
}

const KIND_META: Record<CalendarItemKind, { label: string; dot: string; text: string }> = {
  event: { label: 'Event', dot: 'bg-[#1D4ED8]', text: 'text-[#1D4ED8]' },
  assignment: { label: 'Deadline', dot: 'bg-amber-600', text: 'text-amber-700' },
  certificate: { label: 'Cert', dot: 'bg-emerald-600', text: 'text-emerald-700' },
  book: { label: 'Book', dot: 'bg-slate-500', text: 'text-slate-600' },
};

export function RollingCalendar({
  data,
  mode = 'compact',
  onNavigate,
  onAddEventOnDate,
}: {
  data: WorkspaceData;
  mode?: 'compact' | 'full';
  onNavigate: (section: NavSection) => void;
  onAddEventOnDate?: (dateStr: string) => void;
}) {
  const days = useMemo(() => buildNext30Days(), []);
  const allEntries = useMemo(() => buildCalendarEntries(data), [data]);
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
        e.endDateStr ? isDateInRange(day.dateStr, e.dateStr, e.endDateStr) : e.dateStr === day.dateStr,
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

  if (mode === 'compact') {
    return (
      <Panel>
        <PanelHeader
          title="Next 30 days"
          meta={`${totalNext30} open item${totalNext30 === 1 ? '' : 's'} ahead`}
          action={
            <button
              type="button"
              onClick={() => onNavigate('calendar')}
              className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap"
            >
              Expand
            </button>
          }
        />
        <div className="p-4">
          <div className="grid grid-cols-6 gap-1.5">
            {days.map((day) => {
              const items = byDay.get(day.dateStr) ?? [];
              const active = day.dateStr === selectedDate;
              const openKinds = Array.from(new Set(items.filter((i) => !i.done).map((i) => i.kind)));
              return (
                <button
                  key={day.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(day.dateStr)}
                  className={`flex flex-col items-center justify-between p-1.5 min-h-[48px] rounded-lg border text-center transition-colors ${
                    active
                      ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8]'
                      : day.isToday
                        ? 'bg-[#F8FAFC] border-[#94A3B8] text-[#111827]'
                        : items.length > 0
                          ? 'bg-white border-[#D8DEE6] text-[#111827] hover:border-[#94A3B8]'
                          : 'bg-[#FAFBFC] border-transparent text-[#6B7280] hover:border-[#E2E6EC]'
                  }`}
                  title={`${formatShortDate(day.dateStr)}${items.length ? ` · ${items.length} item(s)` : ''}`}
                >
                  <span className="text-[10px] leading-none text-[#6B7280]">
                    {day.dayNum === 1 || day.offset === 0 ? day.monthShort : day.weekdayShort.slice(0, 2)}
                  </span>
                  <span className="text-xs font-mono font-semibold tabular-nums mt-1">
                    {day.dayNum}
                  </span>
                  <span className="flex items-center justify-center gap-0.5 h-1.5 mt-0.5">
                    {openKinds.slice(0, 3).map((k) => (
                      <span key={k} className={`w-1.5 h-1.5 rounded-full ${KIND_META[k].dot}`} />
                    ))}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-4 pt-3 border-t border-dashed border-[#D6DCE5] flex items-center gap-4 text-[11px] text-[#525B6B] flex-wrap">
            {(['event', 'assignment', 'certificate', 'book'] as CalendarItemKind[]).map((k) => (
              <span key={k} className="inline-flex items-center gap-1.5">
                <span className={`w-1.5 h-1.5 rounded-full ${KIND_META[k].dot}`} />
                <span>{KIND_META[k].label}</span>
              </span>
            ))}
          </div>

          <div className="mt-3 pt-3 border-t border-[#F0F2F5]">
            <div className="flex items-center justify-between gap-2 mb-2">
              <div className="text-xs font-semibold text-[#111827]">
                {formatShortDate(selectedDate)}{' '}
                <span className="font-normal text-[#6B7280]">· {formatRelativeDue(selectedDate)}</span>
              </div>
              {onAddEventOnDate && (
                <button
                  type="button"
                  onClick={() => onAddEventOnDate(selectedDate)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
                >
                  <Plus className="w-3 h-3" />
                  <span>Add event</span>
                </button>
              )}
            </div>
            {selectedItems.length === 0 ? (
              <p className="text-xs text-[#6B7280] py-2">Nothing scheduled on this day.</p>
            ) : (
              <ul className="space-y-1.5">
                {selectedItems.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.targetNav)}
                      className="w-full text-left flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg bg-[#F7F8FA] hover:bg-[#EFF6FF] transition-colors"
                    >
                      <span className="min-w-0 flex items-center gap-2">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${KIND_META[item.kind].dot}`} />
                        <span className={`text-xs font-medium truncate ${item.done ? 'line-through text-[#9CA3AF]' : 'text-[#111827]'}`}>
                          {item.title}
                        </span>
                      </span>
                      <span className="text-[11px] text-[#6B7280] shrink-0">
                        {KIND_META[item.kind].label}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </Panel>
    );
  }

  // Full 30-day agenda view
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827] tracking-[-0.02em]">
            30-Day Rolling Calendar
          </h1>
          <p className="text-sm text-[#525B6B] mt-1">
            {totalNext30} open events, deadlines, certificates, and reading targets from {formatShortDate(days[0].dateStr)} through {formatShortDate(days[29].dateStr)}.
          </p>
        </div>
        <SegmentedTabs
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: 'All items' },
            { value: 'event', label: 'Events' },
            { value: 'assignment', label: 'Deadlines' },
            { value: 'certificate', label: 'Certs' },
            { value: 'book', label: 'Books' },
          ]}
        />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <Panel className="xl:col-span-8">
          <PanelHeader
            title="30-day overview grid"
            meta="Select any day to inspect details or add an event"
          />
          <div className="p-4 sm:p-5 grid grid-cols-2 sm:grid-cols-5 lg:grid-cols-6 gap-2">
            {days.map((day) => {
              const items = byDay.get(day.dateStr) ?? [];
              const active = day.dateStr === selectedDate;
              return (
                <button
                  key={day.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(day.dateStr)}
                  className={`text-left p-2.5 min-h-[104px] rounded-lg border flex flex-col transition-colors ${
                    active
                      ? 'bg-[#EFF6FF] border-[#1D4ED8]'
                      : day.isWeekend
                        ? 'bg-[#F8FAFC] border-[#E2E6EC] hover:border-[#94A3B8]'
                        : 'bg-white border-[#E2E6EC] hover:border-[#94A3B8]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span className="text-[11px] font-medium text-[#6B7280]">
                      {day.offset === 0 || day.dayNum === 1 ? `${day.monthShort} ` : ''}
                      {day.weekdayShort}
                    </span>
                    <span
                      className={`text-xs font-mono font-semibold tabular-nums ${
                        day.isToday ? 'text-[#1D4ED8]' : 'text-[#111827]'
                      }`}
                    >
                      {day.dayNum}
                    </span>
                  </div>
                  <div className="mt-2 space-y-1 w-full">
                    {items.slice(0, 3).map((item) => (
                      <div key={item.id} className="flex items-center gap-1.5 min-w-0">
                        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${KIND_META[item.kind].dot}`} />
                        <span
                          className={`text-[11px] truncate ${
                            item.done ? 'line-through text-[#9CA3AF]' : 'text-[#1F2937]'
                          }`}
                        >
                          {item.title}
                        </span>
                      </div>
                    ))}
                    {items.length > 3 && (
                      <div className="text-[10px] font-mono text-[#6B7280]">
                        +{items.length - 3} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel className="xl:col-span-4 xl:sticky xl:top-24">
          <PanelHeader
            title={formatShortDate(selectedDate)}
            meta={formatRelativeDue(selectedDate)}
            action={
              onAddEventOnDate && (
                <button
                  type="button"
                  onClick={() => onAddEventOnDate(selectedDate)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add event</span>
                </button>
              )
            }
          />
          <div className="p-5">
            {selectedItems.length === 0 ? (
              <p className="text-sm text-[#6B7280]">
                Open day. Good window for reading, studying, or gear maintenance.
              </p>
            ) : (
              <div className="divide-y divide-dashed divide-[#D6DCE5]">
                {selectedItems.map((item) => (
                  <div key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className={`font-medium ${KIND_META[item.kind].text}`}>
                        {KIND_META[item.kind].label}
                      </span>
                      <span className="text-[#6B7280]">
                        {item.done ? 'Completed' : 'Open'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(item.targetNav)}
                      className={`mt-1 text-left text-sm font-semibold hover:text-[#1D4ED8] transition-colors ${
                        item.done ? 'line-through text-[#9CA3AF]' : 'text-[#111827]'
                      }`}
                    >
                      {item.title}
                    </button>
                    <p className="text-xs text-[#6B7280] mt-0.5">{item.subtitle}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
