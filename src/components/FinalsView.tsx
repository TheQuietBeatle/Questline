import { useEffect, useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { parseDateStr, todayStr } from '../lib/dates';
import {
  buildSchedule,
  midtermTasks,
  planTasks,
  type PlacedTask,
  type StudyDone,
  type StudyList,
  type StudyPlan,
} from '../lib/studyPlan';
import { Badge, CheckBox, Panel, PanelHeader, ProgressBar, SegmentedTabs } from './StitchUi';

const dayLabel = (date: string) =>
  parseDateStr(date)?.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }) ?? date;

function countdown(ms: number): string {
  const days = Math.floor(ms / 864e5);
  const hours = Math.floor((ms % 864e5) / 36e5);
  return days > 0 ? `${days}d ${hours}h` : `${hours}h`;
}

export function FinalsView({
  plan,
  done,
  onToggle,
}: {
  plan: StudyPlan;
  done: StudyDone;
  onToggle: (id: string) => void;
}) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const today = todayStr();
  const courseName = (id: string) => plan.courses.find((c) => c.id === id)?.name ?? '';
  const [course, setCourse] = useState(
    () => (plan.days.find((d) => d.date >= today) ?? plan.days[0]).course,
  );

  const tasks = useMemo(() => planTasks(plan), [plan]);
  const schedule = useMemo(() => buildSchedule(plan, done, today), [plan, done, today]);
  const ticked = tasks.filter((t) => done[t.id]).length;
  const nextExam = plan.exams.find((x) => new Date(x.startsAt) > now);

  const todayPlan = plan.days.find((d) => d.date === today);
  const todayTasks = (schedule.byDate[today] ?? []).filter((t) => !t.movedTo);
  const todayExam = plan.exams.find((x) => x.date === today);

  const own = tasks.filter((t) => t.course === course);
  const ownTicked = own.filter((t) => done[t.id]).length;

  const row = (task: PlacedTask, where?: string | null) => (
    <TaskRow
      key={`${task.id}-${task.movedTo ?? ''}`}
      task={task}
      checked={Boolean(done[task.id])}
      onToggle={() => onToggle(task.id)}
      courseLabel={task.course !== task.dayCourse ? courseName(task.course) : ''}
      where={where}
    />
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="page-title">{plan.title}</h1>
        <p className="text-sm text-muted mt-1">
          Tick each study block as you finish it. Missed blocks move to your next study days.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <Panel className="p-5">
          <div className="flex flex-wrap gap-x-10 gap-y-4">
            <div>
              <div className="text-4xl font-bold text-ink tabular-nums">
                {Math.round((100 * ticked) / tasks.length)}%
              </div>
              <p className="text-sm text-muted mt-1">of study blocks done</p>
            </div>
            <div>
              <div className="text-4xl font-bold text-accent tabular-nums">
                {nextExam
                  ? countdown(new Date(nextExam.startsAt).getTime() - now.getTime())
                  : 'Done'}
              </div>
              <p className="text-sm text-muted mt-1">
                {nextExam
                  ? `until ${courseName(nextExam.course)}, ${dayLabel(nextExam.date)}`
                  : 'All your finals are over'}
              </p>
            </div>
          </div>
          <div className="mt-6 space-y-3.5">
            {plan.courses.map((c) => {
              const all = tasks.filter((t) => t.course === c.id);
              const n = all.filter((t) => done[t.id]).length;
              return (
                <div
                  key={c.id}
                  className="grid grid-cols-[9.5rem_minmax(0,1fr)_3rem] items-center gap-3 text-sm"
                >
                  <span className="text-ink truncate">{c.name}</span>
                  <ProgressBar
                    value={all.length ? (100 * n) / all.length : 0}
                    tone={n === all.length ? 'emerald' : 'accent'}
                    height="h-2"
                    label={c.name}
                  />
                  <span className="text-muted text-right tabular-nums">
                    {n}/{all.length}
                  </span>
                </div>
              );
            })}
          </div>
        </Panel>

        <Panel>
          <PanelHeader title="Today" meta={dayLabel(today)} />
          <div className="p-5">
            {todayTasks.length > 0 && (
              <ul className="space-y-4">{todayTasks.map((t) => row(t))}</ul>
            )}
            {todayExam && (
              <p className="mt-4 first:mt-0 text-sm font-semibold text-accent">
                {courseName(todayExam.course)} exam, {todayExam.time}
              </p>
            )}
            {!todayTasks.length && !todayExam && (
              <p className="text-sm text-muted">
                {today < plan.days[0].date
                  ? `The plan starts on ${dayLabel(plan.days[0].date)}.`
                  : todayPlan
                    ? 'Nothing to tick today.'
                    : 'The plan is finished.'}
              </p>
            )}
            {todayPlan?.note && <p className="mt-4 text-sm text-muted">{todayPlan.note}</p>}
            {schedule.moved > 0 && (
              <p className="mt-2 text-sm text-muted">
                {schedule.moved} missed block{schedule.moved === 1 ? '' : 's'} moved ahead, and the
                rest of the plan shifted to make room.
              </p>
            )}
          </div>
        </Panel>
      </div>

      <SegmentedTabs
        value={course}
        onChange={setCourse}
        options={plan.courses.map((c) => ({ value: c.id, label: c.name }))}
      />

      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6 items-start">
        <Panel>
          <PanelHeader title={courseName(course)} meta={`${ownTicked} of ${own.length} blocks done`} />
          <div className="relative p-5 pl-12">
            <span
              className="stitch-y absolute left-[23px] top-7 bottom-7 text-seam"
              aria-hidden="true"
            />
            <ol className="space-y-6">
              {plan.days
                .filter((d) => d.course === course)
                .map((d) => {
                  const exam = plan.exams.find((x) => x.date === d.date);
                  const full = d.tasks.length > 0 && d.tasks.every((t) => done[t.id]);
                  return (
                    <li key={d.date} className="relative">
                      <span
                        aria-hidden="true"
                        className={`absolute -left-[30px] top-1 w-3 h-3 rotate-45 ring-4 ring-surface ${
                          full ? 'bg-done-fill' : d.date === today ? 'bg-thread' : 'bg-seam'
                        }`}
                      />
                      <h3 className="text-sm font-semibold text-ink">
                        {dayLabel(d.date)}
                        {d.date === today && (
                          <span className="ml-2 font-medium text-accent">Today</span>
                        )}
                      </h3>
                      {schedule.byDate[d.date].length > 0 && (
                        <ul className="mt-3 space-y-3.5">
                          {schedule.byDate[d.date].map((t) => row(t))}
                        </ul>
                      )}
                      {exam && (
                        <p className="mt-3 text-sm font-semibold text-accent">
                          {courseName(exam.course)} exam, {exam.time}
                        </p>
                      )}
                      {d.note && <p className="mt-2 text-xs text-muted">{d.note}</p>}
                    </li>
                  );
                })}
            </ol>
          </div>
        </Panel>

        <div className="space-y-6 min-w-0">
          {schedule.unlocked[course] ? (
            <Panel>
              <PanelHeader
                title="Midterm practice"
                meta="Goes into your lightest days before the exam"
              />
              <ul className="p-5 space-y-3.5">
                {midtermTasks(plan, course).map((t) => {
                  const date = Object.keys(schedule.byDate).find((d) =>
                    schedule.byDate[d].some((p) => p.id === t.id),
                  );
                  return row(
                    { ...t, dayCourse: course },
                    done[t.id] ? null : date ? dayLabel(date) : 'No study day left before the exam',
                  );
                })}
              </ul>
            </Panel>
          ) : (
            <Panel className="p-5">
              <h2 className="text-base font-semibold text-ink">Midterm practice is locked</h2>
              <p className="text-sm text-muted mt-1">
                It unlocks halfway through {courseName(course)}: {ownTicked} of{' '}
                {Math.ceil(own.length / 2)} blocks done.
              </p>
            </Panel>
          )}
          {plan.lists
            .filter((l) => l.course === course)
            .map((l) => (
              <ListPanel key={l.id} list={l} done={done} onToggle={onToggle} />
            ))}
        </div>
      </div>
    </div>
  );
}

function TaskRow({
  task,
  checked,
  onToggle,
  courseLabel,
  where,
}: {
  task: PlacedTask;
  checked: boolean;
  onToggle: () => void;
  courseLabel: string;
  where?: string | null;
}) {
  const movedTo = !task.movedTo
    ? ''
    : task.movedTo === 'none'
      ? 'Missed, no day left before the exam'
      : `${task.doneLate ? 'Done' : 'Moved to'} ${dayLabel(task.movedTo)}`;
  return (
    <TickRow
      checked={checked}
      onToggle={onToggle}
      lecture={task.lecture}
      text={task.text}
      faded={Boolean(task.movedTo)}
    >
      {courseLabel && <Badge tone="warn">{courseLabel}</Badge>}
      {task.midterm && <Badge tone="done">Midterm</Badge>}
      {task.movedFrom && <Badge>Moved from {dayLabel(task.movedFrom)}</Badge>}
      {movedTo && <Badge>{movedTo}</Badge>}
      {where && <Badge>{where}</Badge>}
    </TickRow>
  );
}

function TickRow({
  checked,
  onToggle,
  lecture,
  heading,
  text,
  faded = false,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  lecture?: string;
  heading?: string;
  text: string;
  faded?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <li className="flex items-start gap-3">
      <CheckBox
        checked={checked}
        onToggle={onToggle}
        label={`${checked ? 'Untick' : 'Tick'} ${heading ?? text}`}
      />
      <div className="min-w-0">
        <p
          className={`text-sm leading-5 ${checked || faded ? 'text-muted' : 'text-ink'} ${
            checked ? 'line-through' : ''
          }`}
        >
          {heading && <span className="font-semibold">{heading}. </span>}
          {text}
        </p>
        <div className="mt-1.5 flex flex-wrap gap-1.5 empty:hidden">
          {lecture && <Badge tone="accent">{lecture}</Badge>}
          {children}
        </div>
      </div>
    </li>
  );
}

function ListPanel({
  list,
  done,
  onToggle,
}: {
  list: StudyList;
  done: StudyDone;
  onToggle: (id: string) => void;
}) {
  const ticked = list.items.filter((i) => done[i.id]).length;
  return (
    <Panel>
      <details open className="group">
        <summary className="flex items-center justify-between gap-4 px-5 py-4 cursor-pointer list-none rounded-xl">
          <span>
            <span className="block text-base font-semibold text-ink">{list.title}</span>
            <span className="block text-xs text-faint mt-0.5">
              {ticked} of {list.items.length} done, counted separately from your study blocks
            </span>
          </span>
          <ChevronDown className="w-4 h-4 text-muted shrink-0 transition-transform group-open:rotate-180" />
        </summary>
        <div className="px-5 pb-5 pt-4 border-t border-line">
          {list.intro && <p className="mb-4 text-sm text-muted">{list.intro}</p>}
          <ul className="space-y-3.5">
            {list.items.map((i) => (
              <TickRow
                key={i.id}
                checked={Boolean(done[i.id])}
                onToggle={() => onToggle(i.id)}
                lecture={i.lecture}
                heading={i.heading}
                text={i.text}
              >
                {i.tags.map((tag) => (
                  <Badge key={tag}>{tag}</Badge>
                ))}
              </TickRow>
            ))}
          </ul>
          {list.notes.map((n) => (
            <p key={n.label} className="mt-4 text-xs leading-relaxed text-muted">
              <span className="font-semibold text-ink">{n.label}:</span> {n.text}
            </p>
          ))}
        </div>
      </details>
    </Panel>
  );
}
