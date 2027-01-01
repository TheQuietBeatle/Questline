import { useMemo } from 'react';
import { Backpack, BookOpen, Sparkles } from 'lucide-react';
import { diffDaysFromToday, formatRelativeDue, formatShortDate } from '../lib/dates';
import type {
  AiBriefingResponse,
  AssignmentTask,
  CharacterSheet,
  NavSection,
  WorkspaceData,
} from '../types';
import { RouteLine } from './RouteLine';
import { ProviderLogo } from './ProviderLogo';
import {
  Badge,
  btnPrimaryCls,
  btnSecondaryCls,
  CheckBox,
  EmptyState,
  Panel,
  PanelHeader,
  ProgressBar,
} from './StitchUi';

export function OverviewView({
  data,
  demoSeeded,
  onSeedSample,
  seeding,
  onNavigate,
  onAddEventOnDate,
  onToggleAssignmentDone,
  onUpdateVitals,
  briefing,
  briefingLoading,
  briefingError,
  onGenerateBriefing,
}: {
  data: WorkspaceData;
  demoSeeded: boolean;
  onSeedSample: () => void;
  seeding: boolean;
  onNavigate: (section: NavSection) => void;
  onAddEventOnDate: (dateStr: string) => void;
  onToggleAssignmentDone: (task: AssignmentTask) => void;
  onUpdateVitals: (char: CharacterSheet, hpDelta: number, energyDelta: number) => void;
  briefing: AiBriefingResponse | null;
  briefingLoading: boolean;
  briefingError: string;
  onGenerateBriefing: () => void;
}) {
  const isEmpty =
    data.characters.length === 0 &&
    data.inventory.length === 0 &&
    data.events.length === 0 &&
    data.assignments.length === 0 &&
    data.projects.length === 0 &&
    data.books.length === 0 &&
    data.certificates.length === 0;

  const stats = useMemo(() => {
    const packedCount = data.inventory.filter((i) => i.packed).length;
    const packPct = data.inventory.length
      ? Math.round((packedCount / data.inventory.length) * 100)
      : 0;
    const totalWeight =
      Math.round(data.inventory.reduce((s, i) => s + i.weightKg * i.quantity, 0) * 10) / 10;
    const dueSoon = data.assignments.filter((a) => {
      if (a.status === 'done') return false;
      const d = diffDaysFromToday(a.dueDate);
      return d <= 7;
    }).length;
    const upcomingEvents = data.events.filter((e) => {
      if (e.status === 'done') return false;
      const d = diffDaysFromToday(e.endDate || e.startDate);
      return d >= 0 && d <= 30;
    }).length;
    const readingNow = data.books.filter((b) => b.status === 'reading').length;
    const finishedBooks = data.books.filter((b) => b.status === 'finished').length;
    const certActive = data.certificates.filter(
      (c) => c.status === 'studying' || c.status === 'scheduled',
    );
    const certAvg = certActive.length
      ? Math.round(certActive.reduce((s, c) => s + c.progress, 0) / certActive.length)
      : 0;

    return {
      packedCount,
      packPct,
      totalWeight,
      dueSoon,
      upcomingEvents,
      readingNow,
      finishedBooks,
      certAvg,
      certActiveCount: certActive.length,
    };
  }, [data]);

  const activeChar =
    data.characters.find((c) => c.status === 'active') ?? data.characters[0] ?? null;

  const upcomingFeed = useMemo(() => {
    const items: Array<{
      id: string;
      kind: 'event' | 'class' | 'personal';
      title: string;
      meta: string;
      dateStr: string;
      sortDays: number;
      task?: AssignmentTask;
    }> = [];

    for (const ev of data.events) {
      if (ev.status === 'done') continue;
      const d = diffDaysFromToday(ev.startDate);
      if (d < -1 || d > 30) continue;
      items.push({
        id: `ev_${ev.id}`,
        kind: 'event',
        title: ev.title,
        meta: `${ev.type.charAt(0).toUpperCase() + ev.type.slice(1)}, ${ev.location || 'location to be set'}`,
        dateStr: ev.startDate,
        sortDays: d,
      });
    }

    for (const task of data.assignments) {
      if (task.status === 'done') continue;
      const d = diffDaysFromToday(task.dueDate);
      if (d > 30) continue;
      items.push({
        id: `task_${task.id}`,
        kind: task.scope,
        title: task.title,
        meta: `${task.courseOrProject}, ${task.progress}% done`,
        dateStr: task.dueDate,
        sortDays: d,
        task,
      });
    }

    return items.sort((a, b) => a.sortDays - b.sortDays).slice(0, 8);
  }, [data.events, data.assignments]);

  const kitAttention = useMemo(
    () => data.inventory.filter((i) => i.condition !== 'ready' || !i.packed).slice(0, 5),
    [data.inventory],
  );

  const activeBooks = useMemo(
    () => data.books.filter((b) => b.status === 'reading').slice(0, 3),
    [data.books],
  );

  const activeCerts = useMemo(
    () => data.certificates.filter((c) => c.status !== 'earned').slice(0, 3),
    [data.certificates],
  );

  const nextEvent = useMemo(
    () =>
      data.events
        .filter((e) => e.status !== 'done' && diffDaysFromToday(e.endDate || e.startDate) >= 0)
        // A LARP weekend is the thing to get ready for; fall back to any other event.
        .sort(
          (a, b) =>
            Number(b.type === 'larp') - Number(a.type === 'larp') ||
            a.startDate.localeCompare(b.startDate),
        )[0] ?? null,
    [data.events],
  );

  const daysToEvent = nextEvent ? diffDaysFromToday(nextEvent.startDate) : 0;
  const dueBefore = nextEvent
    ? data.assignments.filter(
        (a) => a.status !== 'done' && diffDaysFromToday(a.dueDate) <= Math.max(0, daysToEvent),
      ).length
    : stats.dueSoon;
  const toPack = data.inventory.length - stats.packedCount;

  const headline = !nextEvent
    ? 'No events ahead'
    : daysToEvent <= 0
      ? `${nextEvent.title} is on now`
      : daysToEvent === 1
        ? `${nextEvent.title} is tomorrow`
        : `${nextEvent.title} in ${daysToEvent} days`;

  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  const figures: Array<{ nav: NavSection; value: string; label: string; alert?: boolean }> = [
    {
      nav: 'inventory',
      value: `${stats.packedCount} of ${data.inventory.length}`,
      label: `packed, ${stats.totalWeight} kg in all`,
    },
    {
      nav: 'assignments',
      value: String(stats.dueSoon),
      label: 'due within 7 days',
      alert: stats.dueSoon > 0,
    },
    { nav: 'events', value: String(stats.upcomingEvents), label: 'events in 30 days' },
    { nav: 'certificates', value: String(stats.certActiveCount), label: 'courses in progress' },
    { nav: 'books', value: String(stats.readingNow), label: 'books open' },
  ];

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  const linkCls =
    'text-xs font-semibold text-accent hover:text-accent-hover hover:underline underline-offset-2 whitespace-nowrap';

  if (isEmpty) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="page-title">Start your line</h1>
          <p className="text-sm text-muted mt-1">{today}</p>
        </div>
        <EmptyState
          title="Nothing tracked yet"
          description="Use New entry to add a character, an event or a deadline. To look around first, load the sample workspace."
          actionLabel={
            demoSeeded ? undefined : seeding ? 'Loading sample…' : 'Load sample workspace'
          }
          onAction={demoSeeded || seeding ? undefined : onSeedSample}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="min-w-0">
          <p className="text-sm text-muted">{today}</p>
          <h1 className="mt-1 text-3xl sm:text-[2.5rem] font-bold text-ink tracking-[-0.03em] leading-[1.08]">
            {headline}
          </h1>
          <p className="mt-2 text-base text-muted">
            {nextEvent && daysToEvent > 0 ? 'Before you leave: ' : 'Open now: '}
            {plural(dueBefore, 'deadline')} and {plural(toPack, 'item')} to pack.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button type="button" onClick={() => onNavigate('inventory')} className={btnSecondaryCls}>
            <Backpack className="w-3.5 h-3.5" />
            <span>Pack kit</span>
          </button>
          <button
            type="button"
            onClick={onGenerateBriefing}
            disabled={briefingLoading}
            className={btnSecondaryCls}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{briefingLoading ? 'Writing briefing…' : 'Write AI briefing'}</span>
          </button>
        </div>
      </div>

      <RouteLine data={data} onNavigate={onNavigate} onAddEventOnDate={onAddEventOnDate} />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-y-4 border-y border-dashed border-seam py-4">
        {figures.map((fig) => (
          <button
            key={fig.nav}
            type="button"
            onClick={() => onNavigate(fig.nav)}
            className="text-left pr-4 lg:pl-4 lg:first:pl-0 lg:border-l lg:first:border-l-0 border-line group"
          >
            <span
              className={`block text-2xl font-bold tabular-nums tracking-[-0.02em] ${
                fig.alert ? 'text-danger' : 'text-ink'
              }`}
            >
              {fig.value}
            </span>
            <span className="block text-xs text-muted group-hover:text-accent group-hover:underline underline-offset-2">
              {fig.label}
            </span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          <Panel>
            <PanelHeader
              title="Coming up"
              action={
                <button type="button" onClick={() => onNavigate('calendar')} className={linkCls}>
                  Open calendar
                </button>
              }
            />
            {upcomingFeed.length === 0 ? (
              <p className="px-5 py-8 text-sm text-muted">
                The next 30 days are clear. Add an event or a deadline to start the line.
              </p>
            ) : (
              <ol className="relative py-2">
                <span
                  className="stitch-y absolute left-[29px] top-6 bottom-6 text-seam"
                  aria-hidden="true"
                />
                {upcomingFeed.map((item) => {
                  const overdue = item.sortDays < 0 && item.kind !== 'event';
                  const soon = !overdue && item.sortDays <= 3 && item.kind !== 'event';
                  return (
                    <li key={item.id} className="relative pl-5 pr-5 py-2.5 flex items-center gap-4">
                      <span className="w-5 flex justify-center shrink-0">
                        {item.task ? (
                          <CheckBox
                            checked={item.task.status === 'done'}
                            onToggle={() => onToggleAssignmentDone(item.task!)}
                            label={`Mark ${item.title} done`}
                          />
                        ) : (
                          <span className="bg-surface py-1" aria-hidden="true">
                            <span className="block w-4 h-4 rounded-full border-[4px] border-accent bg-surface" />
                          </span>
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-ink truncate">{item.title}</div>
                        <div className="text-xs text-muted truncate">{item.meta}</div>
                      </div>
                      <div className="text-right shrink-0 tabular-nums">
                        <div
                          className={`text-xs font-semibold ${
                            overdue ? 'text-danger' : soon ? 'text-warn' : 'text-body'
                          }`}
                        >
                          {formatRelativeDue(item.dateStr)}
                        </div>
                        <div className="text-2xs text-faint">{formatShortDate(item.dateStr)}</div>
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </Panel>

          <Panel>
            <PanelHeader
              title="AI briefing"
              action={
                briefing ? (
                  <button type="button" onClick={() => onNavigate('advisor')} className={linkCls}>
                    Ask the advisor
                  </button>
                ) : undefined
              }
            />
            <div className="p-5" aria-busy={briefingLoading}>
              {briefingError && (
                <div
                  role="alert"
                  className="text-xs text-danger bg-danger-soft border border-danger-line rounded-lg px-3.5 py-2.5 mb-3"
                >
                  {briefingError}
                </div>
              )}
              {briefingLoading && !briefing && (
                <div className="space-y-3 animate-pulse">
                  <div className="h-4 bg-subtle rounded w-2/3" />
                  <div className="h-3 bg-subtle rounded w-full" />
                  <div className="h-3 bg-subtle rounded w-5/6" />
                </div>
              )}
              {!briefing && !briefingLoading && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-muted max-w-md">
                    Gemini reads your deadlines, gear and courses, then says what to do first.
                  </p>
                  <button type="button" onClick={onGenerateBriefing} className={btnPrimaryCls}>
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Write briefing</span>
                  </button>
                </div>
              )}
              {briefing && (
                <div>
                  <h3 className="text-lg font-semibold text-ink">{briefing.headline}</h3>
                  <p className="text-sm text-body mt-1 leading-relaxed">{briefing.summary}</p>
                  <ol className="mt-4 space-y-2 text-sm text-body">
                    {briefing.priorities.slice(0, 4).map((p, idx) => (
                      <li key={idx} className="flex gap-3">
                        <span className="w-4 shrink-0 font-semibold text-accent tabular-nums">
                          {idx + 1}
                        </span>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ol>
                  {briefing.larpPrepTip && (
                    <p className="mt-4 pt-4 border-t border-dashed border-seam text-sm text-muted">
                      {briefing.larpPrepTip}
                    </p>
                  )}
                </div>
              )}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {activeChar && (
            <Panel className="overflow-hidden">
              <div className="flex">
                <button
                  type="button"
                  onClick={() => onNavigate('characters')}
                  aria-label={`Open ${activeChar.name}'s sheet`}
                  className="w-32 sm:w-36 shrink-0 bg-subtle"
                >
                  {activeChar.portraitUrl ? (
                    <img
                      src={activeChar.portraitUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-4xl font-bold text-faint">
                      {activeChar.name.slice(0, 1)}
                    </span>
                  )}
                </button>
                <div className="p-5 min-w-0 flex-1">
                  <h2 className="text-xl font-bold text-ink tracking-[-0.01em]">
                    {activeChar.name}
                  </h2>
                  <p className="text-xs text-muted mt-0.5">
                    Level {activeChar.level} {activeChar.role}
                  </p>
                  <div className="mt-4 space-y-3">
                    <VitalRow
                      label="HP"
                      current={activeChar.hpCurrent}
                      max={activeChar.hpMax}
                      tone="emerald"
                      onChange={(d) => onUpdateVitals(activeChar, d, 0)}
                    />
                    <VitalRow
                      label="Energy"
                      current={activeChar.energyCurrent}
                      max={activeChar.energyMax}
                      tone="accent"
                      onChange={(d) => onUpdateVitals(activeChar, 0, d)}
                    />
                  </div>
                </div>
              </div>
              {activeChar.campaignNotes && (
                <p className="px-5 py-4 border-t border-dashed border-seam text-sm text-body">
                  {activeChar.campaignNotes}
                </p>
              )}
            </Panel>
          )}

          <Panel>
            <PanelHeader
              title="Still to pack or fix"
              action={
                <button type="button" onClick={() => onNavigate('inventory')} className={linkCls}>
                  Open inventory
                </button>
              }
            />
            <ul className="px-5 py-3">
              {kitAttention.length === 0 ? (
                <li className="py-2 text-sm text-muted">Everything is ready and packed.</li>
              ) : (
                kitAttention.map((item) => (
                  <li
                    key={item.id}
                    className="py-1.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-ink truncate">{item.name}</span>
                    <Badge
                      tone={
                        item.condition === 'missing'
                          ? 'danger'
                          : item.condition === 'repair'
                            ? 'warn'
                            : 'neutral'
                      }
                    >
                      {item.condition === 'missing'
                        ? 'Missing'
                        : item.condition === 'repair'
                          ? 'Needs repair'
                          : 'Unpacked'}
                    </Badge>
                  </li>
                ))
              )}
            </ul>
          </Panel>

          <Panel>
            <PanelHeader
              title="Study and reading"
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('certificates')}
                  className={linkCls}
                >
                  Open certificates
                </button>
              }
            />
            <div className="p-5 space-y-4">
              {activeCerts.length === 0 && activeBooks.length === 0 && (
                <p className="text-sm text-muted">Nothing in progress. Add a course or a book.</p>
              )}
              {activeCerts.map((cert) => (
                <div key={cert.id} className="flex items-center gap-3">
                  <ProviderLogo provider={cert.provider} title={cert.title} url={cert.url} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-sm mb-1.5">
                      <span className="font-medium text-ink truncate">{cert.title}</span>
                      <span className="tabular-nums text-muted text-xs shrink-0">
                        {cert.progress}%
                      </span>
                    </div>
                    <ProgressBar value={cert.progress} label={`${cert.title} progress`} />
                  </div>
                </div>
              ))}
              {activeBooks.map((book) => (
                <div key={book.id} className="flex items-center gap-3">
                  <div className="w-9 h-9 flex items-center justify-center shrink-0 rounded-lg bg-book-soft text-book">
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-sm mb-1.5">
                      <span className="font-medium text-ink truncate">{book.title}</span>
                      <span className="tabular-nums text-muted text-xs shrink-0">
                        {book.pagesRead}/{book.totalPages}
                      </span>
                    </div>
                    <ProgressBar
                      value={(book.pagesRead / Math.max(1, book.totalPages)) * 100}
                      tone="slate"
                      label={`${book.title} pages read`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </Panel>
        </div>
      </div>
    </div>
  );
}

function VitalRow({
  label,
  current,
  max,
  tone,
  onChange,
}: {
  label: string;
  current: number;
  max: number;
  tone: 'emerald' | 'accent';
  onChange: (delta: number) => void;
}) {
  const stepCls =
    'w-8 h-8 flex items-center justify-center text-base text-body border border-line-strong rounded-md hover:bg-subtle';
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline justify-between text-xs mb-1">
          <span className="text-muted">{label}</span>
          <span className="tabular-nums font-semibold text-ink">
            {current}/{max}
          </span>
        </div>
        <ProgressBar value={max > 0 ? (current / max) * 100 : 0} tone={tone} label={label} />
      </div>
      <button
        type="button"
        onClick={() => onChange(-1)}
        aria-label={`${label} down 1`}
        className={stepCls}
      >
        −
      </button>
      <button
        type="button"
        onClick={() => onChange(1)}
        aria-label={`${label} up 1`}
        className={stepCls}
      >
        +
      </button>
    </div>
  );
}
