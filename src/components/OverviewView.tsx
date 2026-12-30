import { useMemo } from 'react';
import { ArrowRight, Check, RefreshCw, Sparkles } from 'lucide-react';
import { BANNER_IMAGE } from '../lib/sampleData';
import {
  diffDaysFromToday,
  formatRelativeDue,
  formatShortDate,
} from '../lib/dates';
import type {
  AiBriefingResponse,
  AssignmentTask,
  CharacterSheet,
  NavSection,
  WorkspaceData,
} from '../types';
import { RollingCalendar } from './RollingCalendar';
import { ProviderLogo } from './ProviderLogo';
import {
  btnPrimaryCls,
  btnSecondaryCls,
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
        meta: `${ev.type.charAt(0).toUpperCase() + ev.type.slice(1)} · ${ev.location || 'TBD'}`,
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
        meta: `${task.courseOrProject} · ${task.progress}% done`,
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

  return (
    <div className="space-y-6">
      {/* Top welcome / stitched hero strip */}
      <Panel className="overflow-hidden">
        <div className="grid grid-cols-1 md:grid-cols-12 items-stretch">
          <div className="md:col-span-8 p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <div className="text-xs font-medium text-[#6B7280]">
                {new Date().toLocaleDateString('en-US', {
                  weekday: 'long',
                  month: 'long',
                  day: 'numeric',
                })}
              </div>
              <h1 className="mt-1.5 text-2xl sm:text-[28px] font-semibold text-[#111827] tracking-[-0.025em] leading-tight">
                {activeChar
                  ? `Ready for your next outing with ${activeChar.name}.`
                  : 'Your LARP kit and semester plan, stitched together.'}
              </h1>
              <p className="mt-2 text-sm text-[#525B6B] max-w-2xl">
                {isEmpty
                  ? 'Start by adding your first character sheet, gear item, or deadline — or load a starter sample kit to explore every section immediately.'
                  : `${stats.upcomingEvents} upcoming event${stats.upcomingEvents === 1 ? '' : 's'} in the next 30 days · ${stats.dueSoon} deadline${stats.dueSoon === 1 ? '' : 's'} due within 7 days · ${stats.packedCount}/${data.inventory.length} gear items packed.`}
              </p>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onGenerateBriefing}
                disabled={briefingLoading}
                className={btnPrimaryCls}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>{briefingLoading ? 'Summarizing...' : 'Generate AI briefing'}</span>
              </button>
              {isEmpty && !demoSeeded && (
                <button
                  type="button"
                  onClick={onSeedSample}
                  disabled={seeding}
                  className={btnSecondaryCls}
                >
                  <span>{seeding ? 'Loading kit...' : 'Load sample workspace'}</span>
                </button>
              )}
              {!isEmpty && (
                <button
                  type="button"
                  onClick={() => onNavigate('calendar')}
                  className={btnSecondaryCls}
                >
                  <span>Open 30-day calendar</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
          <div className="md:col-span-4 min-h-[160px] md:min-h-0 bg-[#E8ECF1] relative">
            <img
              src={BANNER_IMAGE}
              alt="Leather journal, brass compass, pen, and planning cards"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </Panel>

      {/* 4-column flat KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('inventory')}
          className="text-left bg-white border border-[#E2E6EC] hover:border-[#94A3B8] rounded-xl p-5 transition-colors"
        >
          <div className="text-xs font-medium text-[#6B7280]">Kit Packed</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-mono font-semibold text-[#111827] tabular-nums">
              {stats.packPct}%
            </span>
            <span className="text-xs text-[#6B7280] font-mono tabular-nums">
              {stats.totalWeight} kg
            </span>
          </div>
          <div className="mt-3">
            <ProgressBar value={stats.packPct} tone={stats.packPct >= 80 ? 'emerald' : 'accent'} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('events')}
          className="text-left bg-white border border-[#E2E6EC] hover:border-[#94A3B8] rounded-xl p-5 transition-colors"
        >
          <div className="text-xs font-medium text-[#6B7280]">30-Day Events</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-mono font-semibold text-[#111827] tabular-nums">
              {stats.upcomingEvents}
            </span>
            <span className="text-xs text-[#6B7280]">scheduled</span>
          </div>
          <p className="mt-2.5 text-xs text-[#525B6B] truncate">
            {data.events.find((e) => e.status !== 'done' && diffDaysFromToday(e.startDate) >= 0)
              ?.title ?? 'No upcoming events'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('assignments')}
          className="text-left bg-white border border-[#E2E6EC] hover:border-[#94A3B8] rounded-xl p-5 transition-colors"
        >
          <div className="text-xs font-medium text-[#6B7280]">Due Within 7 Days</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span
              className={`text-2xl font-mono font-semibold tabular-nums ${
                stats.dueSoon > 0 ? 'text-amber-700' : 'text-[#111827]'
              }`}
            >
              {stats.dueSoon}
            </span>
            <span className="text-xs text-[#6B7280]">tasks</span>
          </div>
          <p className="mt-2.5 text-xs text-[#525B6B] truncate">
            Classes &amp; personal projects
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('certificates')}
          className="text-left bg-white border border-[#E2E6EC] hover:border-[#94A3B8] rounded-xl p-5 transition-colors"
        >
          <div className="text-xs font-medium text-[#6B7280]">Certs &amp; Reading</div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-mono font-semibold text-[#111827] tabular-nums">
              {stats.certAvg}%
            </span>
            <span className="text-xs text-[#6B7280] tabular-nums">
              {stats.readingNow} reading
            </span>
          </div>
          <div className="mt-3">
            <ProgressBar value={stats.certAvg} tone="emerald" />
          </div>
        </button>
      </div>

      {/* Main 2-column split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* AI Quest Briefing */}
          <Panel>
            <PanelHeader
              title="AI Quest Briefing"
              meta="Powered by Gemini based on your live characters, gear, and deadlines"
              action={
                <button
                  type="button"
                  onClick={onGenerateBriefing}
                  disabled={briefingLoading}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${briefingLoading ? 'animate-spin' : ''}`} />
                  <span>{briefing ? 'Refresh' : 'Run briefing'}</span>
                </button>
              }
            />
            <div className="p-5">
              {briefingError && (
                <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3.5 py-2.5 mb-3">
                  {briefingError}
                </div>
              )}
              {briefingLoading && !briefing && (
                <div className="space-y-3 animate-pulse">
                  <div className="h-4 bg-[#EEF1F5] rounded w-2/3" />
                  <div className="h-3 bg-[#EEF1F5] rounded w-full" />
                  <div className="h-3 bg-[#EEF1F5] rounded w-5/6" />
                </div>
              )}
              {!briefing && !briefingLoading && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <p className="text-sm text-[#525B6B]">
                    Get a concise summary of your upcoming quests, overdue deadlines, gear gaps, and study balance.
                  </p>
                  <button
                    type="button"
                    onClick={onGenerateBriefing}
                    className={btnSecondaryCls}
                  >
                    Summarize now
                  </button>
                </div>
              )}
              {briefing && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-semibold text-[#111827]">{briefing.headline}</h3>
                    <p className="text-sm text-[#374151] mt-1 leading-relaxed">{briefing.summary}</p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-dashed border-[#D6DCE5]">
                    <div>
                      <div className="text-xs font-semibold text-[#111827] mb-2">Top priorities</div>
                      <ul className="space-y-1.5 text-xs text-[#374151]">
                        {briefing.priorities.slice(0, 4).map((p, idx) => (
                          <li key={idx} className="leading-relaxed">
                            <span className="font-mono text-[#6B7280] mr-1.5">{idx + 1}.</span>
                            {p}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#111827] mb-2">Suggestions</div>
                      <ul className="space-y-1.5 text-xs text-[#374151]">
                        {briefing.suggestions.slice(0, 4).map((s, idx) => (
                          <li key={idx} className="leading-relaxed">
                            <span className="text-[#1D4ED8] mr-1.5">·</span>
                            {s}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-dashed border-[#D6DCE5] flex items-center justify-between gap-4">
                    <span className="text-xs text-[#525B6B] truncate">
                      {briefing.larpPrepTip}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate('advisor')}
                      className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap shrink-0"
                    >
                      Ask advisor
                    </button>
                  </div>
                </div>
              )}
            </div>
          </Panel>

          {/* Upcoming Events & Deadlines */}
          <Panel>
            <PanelHeader
              title="Upcoming agenda"
              meta="Next 30 days across events, classes, and personal projects"
              action={
                <button
                  type="button"
                  onClick={() => onNavigate('assignments')}
                  className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap"
                >
                  View all
                </button>
              }
            />
            <div className="divide-y divide-[#F0F2F5]">
              {upcomingFeed.length === 0 ? (
                <div className="px-5 py-8 text-sm text-[#6B7280]">
                  Your next 30 days are clear. Add an event or deadline to start tracking.
                </div>
              ) : (
                upcomingFeed.map((item) => {
                  const overdue = item.sortDays < 0 && item.kind !== 'event';
                  return (
                    <div
                      key={item.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-[#FAFBFC] transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {item.task ? (
                          <button
                            type="button"
                            onClick={() => onToggleAssignmentDone(item.task!)}
                            aria-label={`Mark ${item.title} done`}
                            className="w-5 h-5 rounded border border-[#CBD2DC] hover:border-[#1D4ED8] flex items-center justify-center shrink-0 transition-colors"
                          >
                            {item.task.status === 'done' && (
                              <Check className="w-3.5 h-3.5 text-[#1D4ED8]" />
                            )}
                          </button>
                        ) : (
                          <span className="w-2 h-2 rounded-full bg-[#1D4ED8] mx-1.5 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-[#111827] truncate">
                            {item.title}
                          </div>
                          <div className="text-xs text-[#6B7280] truncate">{item.meta}</div>
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div
                          className={`text-xs font-mono tabular-nums font-medium ${
                            overdue
                              ? 'text-rose-700'
                              : item.sortDays <= 3
                                ? 'text-amber-700'
                                : 'text-[#374151]'
                          }`}
                        >
                          {formatRelativeDue(item.dateStr)}
                        </div>
                        <div className="text-[11px] font-mono text-[#6B7280] tabular-nums">
                          {formatShortDate(item.dateStr)}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Small 30-day calendar */}
          <RollingCalendar
            data={data}
            mode="compact"
            onNavigate={onNavigate}
            onAddEventOnDate={onAddEventOnDate}
          />

          {/* Active Character Spotlight */}
          {activeChar && (
            <Panel>
              <PanelHeader
                title="Active character"
                meta={`${activeChar.system} · Level ${activeChar.level}`}
                action={
                  <button
                    type="button"
                    onClick={() => onNavigate('characters')}
                    className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] whitespace-nowrap"
                  >
                    Open sheet
                  </button>
                }
              />
              <div className="p-5">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#EEF1F5] border border-[#E2E6EC] shrink-0">
                    {activeChar.portraitUrl ? (
                      <img
                        src={activeChar.portraitUrl}
                        alt={activeChar.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-lg font-semibold text-[#525B6B]">
                        {activeChar.name.slice(0, 1)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-[#111827] truncate">
                      {activeChar.name}
                    </h3>
                    <p className="text-xs text-[#525B6B] truncate">
                      {activeChar.role}
                      {activeChar.faction ? ` · ${activeChar.faction}` : ''}
                    </p>
                    <p className="text-[11px] text-[#6B7280] mt-1 line-clamp-2">
                      {activeChar.campaignNotes || activeChar.backstory || 'No campaign notes yet.'}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-4 border-t border-dashed border-[#D6DCE5] grid grid-cols-2 gap-4">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-[#525B6B]">HP</span>
                      <span className="font-mono tabular-nums font-medium text-[#111827]">
                        {activeChar.hpCurrent}/{activeChar.hpMax}
                      </span>
                    </div>
                    <ProgressBar
                      value={(activeChar.hpCurrent / Math.max(1, activeChar.hpMax)) * 100}
                      tone="emerald"
                    />
                    <div className="mt-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateVitals(activeChar, -1, 0)}
                        className="px-2 py-1 text-[11px] font-mono border border-[#D8DEE6] rounded hover:bg-[#F5F6F8]"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateVitals(activeChar, 1, 0)}
                        className="px-2 py-1 text-[11px] font-mono border border-[#D8DEE6] rounded hover:bg-[#F5F6F8]"
                      >
                        +1
                      </button>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-[#525B6B]">Energy</span>
                      <span className="font-mono tabular-nums font-medium text-[#111827]">
                        {activeChar.energyCurrent}/{activeChar.energyMax}
                      </span>
                    </div>
                    <ProgressBar
                      value={
                        activeChar.energyMax > 0
                          ? (activeChar.energyCurrent / activeChar.energyMax) * 100
                          : 0
                      }
                      tone="accent"
                    />
                    <div className="mt-2 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateVitals(activeChar, 0, -1)}
                        className="px-2 py-1 text-[11px] font-mono border border-[#D8DEE6] rounded hover:bg-[#F5F6F8]"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateVitals(activeChar, 0, 1)}
                        className="px-2 py-1 text-[11px] font-mono border border-[#D8DEE6] rounded hover:bg-[#F5F6F8]"
                      >
                        +1
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </Panel>
          )}
        </div>
      </div>

      {/* Bottom 3-column summary row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Panel>
          <PanelHeader
            title="Kit to prep"
            meta={`${kitAttention.length} items needing pack or repair`}
            action={
              <button
                type="button"
                onClick={() => onNavigate('inventory')}
                className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                Manage
              </button>
            }
          />
          <div className="p-5 space-y-3">
            {kitAttention.length === 0 ? (
              <p className="text-xs text-[#6B7280]">All gear is ready and packed.</p>
            ) : (
              kitAttention.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#111827] font-medium truncate">{item.name}</span>
                  <span
                    className={`shrink-0 ${
                      item.condition === 'missing'
                        ? 'text-rose-700'
                        : item.condition === 'repair'
                          ? 'text-amber-700'
                          : 'text-[#6B7280]'
                    }`}
                  >
                    {item.condition === 'missing'
                      ? 'Missing'
                      : item.condition === 'repair'
                        ? 'Needs repair'
                        : 'Unpacked'}
                  </span>
                </div>
              ))
            )}
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Reading list"
            meta={`${stats.finishedBooks} finished · ${stats.readingNow} active`}
            action={
              <button
                type="button"
                onClick={() => onNavigate('books')}
                className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                Open
              </button>
            }
          />
          <div className="p-5 space-y-3.5">
            {activeBooks.length === 0 ? (
              <p className="text-xs text-[#6B7280]">No books currently in progress.</p>
            ) : (
              activeBooks.map((book) => {
                const pct = Math.round((book.pagesRead / Math.max(1, book.totalPages)) * 100);
                return (
                  <div key={book.id}>
                    <div className="flex items-center justify-between gap-2 text-xs mb-1">
                      <span className="font-medium text-[#111827] truncate">{book.title}</span>
                      <span className="font-mono tabular-nums text-[#6B7280] shrink-0">
                        {book.pagesRead}/{book.totalPages}
                      </span>
                    </div>
                    <ProgressBar value={pct} tone="slate" />
                  </div>
                );
              })
            )}
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            title="Certificates"
            meta={`${stats.certActiveCount} active tracks`}
            action={
              <button
                type="button"
                onClick={() => onNavigate('certificates')}
                className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
              >
                Track
              </button>
            }
          />
          <div className="p-5 space-y-3.5">
            {activeCerts.length === 0 ? (
              <p className="text-xs text-[#6B7280]">Add a certification goal to track hours.</p>
            ) : (
              activeCerts.map((cert) => (
                <div key={cert.id} className="flex items-center gap-3">
                  <ProviderLogo
                    provider={cert.provider}
                    title={cert.title}
                    url={cert.url}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 text-xs mb-1">
                      <span className="font-medium text-[#111827] truncate">{cert.title}</span>
                      <span className="font-mono tabular-nums text-[#6B7280] shrink-0">
                        {cert.progress}%
                      </span>
                    </div>
                    <ProgressBar
                      value={cert.progress}
                      tone={cert.status === 'scheduled' ? 'emerald' : 'accent'}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
