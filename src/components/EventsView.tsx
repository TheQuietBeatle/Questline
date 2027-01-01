import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { formatRelativeDue, formatShortDate } from '../lib/dates';
import type { CharacterSheet, EventStatus, EventType, ScheduleEvent } from '../types';
import { btnPrimaryCls, EmptyState, Panel, SegmentedTabs } from './StitchUi';

const STATUS_NEXT: Record<EventStatus, EventStatus> = {
  planned: 'confirmed',
  confirmed: 'packed',
  packed: 'done',
  done: 'planned',
};

const STATUS_LABELS: Record<EventStatus, string> = {
  planned: 'Planned',
  confirmed: 'Confirmed',
  packed: 'Packed',
  done: 'Completed',
};

export function EventsView({
  events,
  characters,
  onCreate,
  onEdit,
  onDelete,
  onChangeStatus,
}: {
  events: ScheduleEvent[];
  characters: CharacterSheet[];
  onCreate: () => void;
  onEdit: (ev: ScheduleEvent) => void;
  onDelete: (ev: ScheduleEvent) => void;
  onChangeStatus: (ev: ScheduleEvent, next: EventStatus) => void;
}) {
  const [typeFilter, setTypeFilter] = useState<'all' | EventType>('all');
  const charMap = useMemo(() => new Map(characters.map((c) => [c.id, c.name])), [characters]);

  const filtered = useMemo(
    () => (typeFilter === 'all' ? events : events.filter((e) => e.type === typeFilter)),
    [events, typeFilter],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Events</h1>
          <p className="text-sm text-muted mt-1">
            {events.length} scheduled LARP weekends, workshops, tavern nights, and prep sessions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedTabs
            value={typeFilter}
            onChange={setTypeFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'larp', label: 'LARP' },
              { value: 'workshop', label: 'Workshops' },
              { value: 'social', label: 'Social' },
              { value: 'prep', label: 'Prep' },
            ]}
          />
          <button type="button" onClick={onCreate} className={btnPrimaryCls}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add event</span>
          </button>
        </div>
      </div>

      {events.length === 0 ? (
        <EmptyState
          title="No events on your schedule"
          description="Add upcoming LARP weekends, sewing workshops, or packing nights to keep them synced with your 30-day calendar."
          actionLabel="Add first event"
          onAction={onCreate}
        />
      ) : (
        <Panel className="overflow-hidden">
          <div className="divide-y divide-subtle">
            {filtered.length === 0 ? (
              <div className="p-8 text-center text-xs text-faint">No events match this filter.</div>
            ) : (
              filtered.map((ev) => {
                const dateRange =
                  ev.endDate && ev.endDate !== ev.startDate
                    ? `${formatShortDate(ev.startDate)} – ${formatShortDate(ev.endDate)}`
                    : formatShortDate(ev.startDate);
                return (
                  <div
                    key={ev.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-6 hover:bg-raised transition-colors"
                  >
                    <div className="sm:w-28 shrink-0 tabular-nums">
                      <div className="text-lg font-bold text-ink leading-tight">{dateRange}</div>
                      <div className="text-xs text-muted">{formatRelativeDue(ev.startDate)}</div>
                    </div>
                    <div className="min-w-0 flex-1 sm:border-l sm:border-dashed sm:border-seam sm:pl-6">
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-faint">
                        <span className="font-semibold text-accent">
                          {ev.type === 'larp'
                            ? 'LARP'
                            : ev.type.charAt(0).toUpperCase() + ev.type.slice(1)}
                        </span>
                        {ev.characterId && charMap.has(ev.characterId) && (
                          <span>{charMap.get(ev.characterId)}</span>
                        )}
                      </div>
                      <h3
                        className={`text-lg font-semibold mt-0.5 ${
                          ev.status === 'done' ? 'line-through text-faint' : 'text-ink'
                        }`}
                      >
                        {ev.title}
                      </h3>
                      <p className="text-xs text-muted mt-1">
                        {[ev.timeLabel, ev.location].filter(Boolean).join(', ')}
                      </p>
                      {ev.notes && (
                        <p className="text-xs text-faint mt-1.5 max-w-2xl">{ev.notes}</p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onChangeStatus(ev, STATUS_NEXT[ev.status])}
                        title={`Move to ${STATUS_LABELS[STATUS_NEXT[ev.status]]}`}
                        className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                          ev.status === 'done'
                            ? 'bg-done-soft border-done-line text-done'
                            : ev.status === 'packed'
                              ? 'bg-accent-soft border-accent-line text-accent'
                              : 'bg-surface border-line-strong text-body hover:bg-canvas'
                        }`}
                      >
                        {STATUS_LABELS[ev.status]}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEdit(ev)}
                        aria-label={`Edit ${ev.title}`}
                        className="p-2 text-faint hover:text-ink hover:bg-subtle rounded-lg"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(ev)}
                        aria-label={`Delete ${ev.title}`}
                        className="p-2 text-faint hover:text-danger hover:bg-danger-soft rounded-lg"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Panel>
      )}
    </div>
  );
}
