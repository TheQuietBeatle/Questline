import { useEffect, useMemo, useRef, useState } from 'react';
import {
  buildNext30Days,
  diffDaysFromToday,
  formatRelativeDue,
  formatShortDate,
} from '../lib/dates';
import type { NavSection, WorkspaceData } from '../types';
import {
  buildCalendarEntries,
  KIND_META,
  type CalendarEntry,
  type CalendarItemKind,
} from './RollingCalendar';
import { Panel } from './StitchUi';

const LABEL_MIN = 104;
const LABEL_MAX = 220;
const TAIL = 130;
const PADDING = 32;
const LANE_HEIGHT = 48;
const LINE_HEIGHT = 36;
const MAX_LANES = 4;
/** Below this width the day numbers collide, so the agenda list carries the route instead. */
const MIN_WIDTH = 820;

interface Stop {
  entry: CalendarEntry;
  offset: number;
  x: number;
  lane: number;
  labelWidth: number;
}

/**
 * Places labels from right to left. Each label takes the nearest lane where it
 * has room before the next stem, so no stem ever crosses a label.
 */
function placeStops(entries: CalendarEntry[], dayWidth: number, width: number): Stop[] {
  const freeUntil: number[] = Array.from({ length: MAX_LANES }, () => width);
  const stops: Stop[] = [];
  const sorted = entries
    .map((entry) => ({ entry, offset: Math.max(0, diffDaysFromToday(entry.dateStr)) }))
    .sort((a, b) => b.offset - a.offset);

  for (const { entry, offset } of sorted) {
    const x = (offset + 0.5) * dayWidth;
    const lane = freeUntil.findIndex((limit) => limit - x >= LABEL_MIN);
    if (lane === -1) continue;
    stops.push({
      entry,
      offset,
      x,
      lane,
      labelWidth: Math.min(LABEL_MAX, freeUntil[lane] - x - 6),
    });
    // The stem passes every nearer lane, so those end here too.
    for (let i = 0; i <= lane; i += 1) freeUntil[i] = x;
  }
  return stops.reverse();
}

export function RouteLine({
  data,
  onNavigate,
  onAddEventOnDate,
}: {
  data: WorkspaceData;
  onNavigate: (section: NavSection) => void;
  onAddEventOnDate: (dateStr: string) => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver(([box]) => setWidth(box.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const days = useMemo(() => buildNext30Days(), [data]);
  const open = useMemo(
    () =>
      buildCalendarEntries(data).filter((e) => {
        if (e.done) return false;
        const start = diffDaysFromToday(e.dateStr);
        const end = diffDaysFromToday(e.endDateStr || e.dateStr);
        return end >= 0 && start < 30;
      }),
    [data],
  );

  // Room after day 30, so the last label always fits to the right of its stem.
  const dayWidth = Math.max(0, (width - PADDING - TAIL) / 30);
  const above = useMemo(
    () =>
      placeStops(
        open.filter((e) => e.kind === 'event'),
        dayWidth,
        width - PADDING,
      ),
    [open, dayWidth, width],
  );
  const below = useMemo(
    () =>
      placeStops(
        open.filter((e) => e.kind !== 'event'),
        dayWidth,
        width - PADDING,
      ),
    [open, dayWidth, width],
  );

  const lanes = (stops: Stop[]) => stops.reduce((max, s) => Math.max(max, s.lane + 1), 1);
  const lineTop = lanes(above) * LANE_HEIGHT + 10;
  const height = lineTop + LINE_HEIGHT + lanes(below) * LANE_HEIGHT + 10;

  const kindsByDay = useMemo(() => {
    const map = new Map<number, CalendarItemKind>();
    for (const e of open) {
      const offset = diffDaysFromToday(e.dateStr);
      if (!map.has(offset) || e.kind === 'event') map.set(offset, e.kind);
    }
    return map;
  }, [open]);

  const renderStop = (stop: Stop, side: 'above' | 'below') => {
    const { entry, x, lane, labelWidth } = stop;
    const stem = lane * LANE_HEIGHT + LANE_HEIGHT - 6;
    return (
      <div
        key={entry.id}
        className={`absolute border-l-2 ${KIND_META[entry.kind].edge} flex ${side === 'above' ? 'items-start' : 'items-end'}`}
        style={{
          left: x - 1,
          height: stem,
          top: side === 'above' ? lineTop - stem : lineTop + LINE_HEIGHT,
        }}
      >
        <button
          type="button"
          onClick={() => onNavigate(entry.targetNav)}
          title={`${entry.title}, ${formatShortDate(entry.dateStr)}`}
          className="text-left pl-2 pr-1 rounded-sm group"
          style={{ width: labelWidth }}
        >
          <span className="block text-xs font-semibold text-ink truncate group-hover:text-accent group-hover:underline underline-offset-2">
            {entry.title}
          </span>
          <span className={`block text-2xs truncate ${KIND_META[entry.kind].text}`}>
            {KIND_META[entry.kind].label}, {formatRelativeDue(entry.dateStr).toLowerCase()}
          </span>
        </button>
      </div>
    );
  };

  const ready = width >= MIN_WIDTH;

  return (
    <div ref={boxRef} className={ready ? '' : 'h-0'}>
      {ready && (
        <Panel className="overflow-hidden">
          <section
            aria-label="Your next 30 days"
            className="relative"
            style={{ height: height + 24 }}
          >
            <div className="absolute inset-x-4 inset-y-3">
              {/* The thread */}
              <div
                className="stitch-x absolute inset-x-0 text-seam"
                style={{ top: lineTop + LINE_HEIGHT / 2 - 1 }}
                aria-hidden="true"
              />

              {/* Events that last more than a day cover their whole stretch */}
              {above
                .filter(({ entry }) => entry.endDateStr && entry.endDateStr > entry.dateStr)
                .map(({ entry, offset }) => {
                  const end = Math.min(29, diffDaysFromToday(entry.endDateStr!));
                  return (
                    <div
                      key={entry.id}
                      className="absolute rounded-full bg-accent-soft border border-accent-line"
                      style={{
                        left: offset * dayWidth + 2,
                        width: (end - offset + 1) * dayWidth - 4,
                        top: lineTop + 4,
                        height: LINE_HEIGHT - 8,
                      }}
                      aria-hidden="true"
                    />
                  );
                })}

              {days.map((day) => {
                const kind = kindsByDay.get(day.offset);
                return (
                  <button
                    key={day.dateStr}
                    type="button"
                    onClick={() => onAddEventOnDate(day.dateStr)}
                    title={`Add an event on ${formatShortDate(day.dateStr)}`}
                    aria-label={`Add an event on ${formatShortDate(day.dateStr)}`}
                    className="absolute flex items-center justify-center group"
                    style={{
                      left: day.offset * dayWidth,
                      width: dayWidth,
                      top: lineTop,
                      height: LINE_HEIGHT,
                    }}
                  >
                    {day.isToday ? (
                      <span className="needle w-6 h-9 flex items-center justify-center text-xs font-bold text-[#14213A] tabular-nums">
                        {day.dayNum}
                      </span>
                    ) : (
                      <span
                        className={`min-w-6 h-6 px-1 flex items-center justify-center rounded-full text-xs tabular-nums group-hover:bg-accent group-hover:text-on-accent ${
                          kind
                            ? `${KIND_META[kind].dot} text-on-accent font-semibold`
                            : isInsideEvent(above, day.offset)
                              ? 'text-accent font-semibold'
                              : day.isWeekend
                                ? 'bg-surface text-faint'
                                : 'bg-surface text-body'
                        }`}
                      >
                        {day.dayNum}
                      </span>
                    )}
                  </button>
                );
              })}

              {above.map((stop) => renderStop(stop, 'above'))}
              {below.map((stop) => renderStop(stop, 'below'))}
            </div>
          </section>
        </Panel>
      )}
    </div>
  );
}

function isInsideEvent(stops: Stop[], offset: number): boolean {
  return stops.some(
    ({ entry, offset: start }) =>
      entry.endDateStr && offset > start && offset <= diffDaysFromToday(entry.endDateStr),
  );
}
