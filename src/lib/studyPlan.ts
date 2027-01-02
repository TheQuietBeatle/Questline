import { todayStr } from './dates';

/** A day-by-day study plan, read from .questline/study-plan.json on this computer. */
export interface StudyPlan {
  title: string;
  courses: Array<{ id: string; name: string }>;
  exams: Array<{ course: string; date: string; time: string; startsAt: string }>;
  days: Array<{ date: string; course: string; note: string; tasks: StudyTask[] }>;
  lists: StudyList[];
}
export interface StudyTask {
  id: string;
  text: string;
  course?: string;
  lecture?: string;
}
export interface StudyList {
  id: string;
  course: string;
  title: string;
  intro?: string;
  items: Array<{ id: string; text: string; heading?: string; lecture?: string; tags: string[] }>;
  notes: Array<{ label: string; text: string }>;
}
/** The day each item was ticked, or true when the day isn't known. */
export type StudyDone = Record<string, string | true>;

export interface PlacedTask {
  id: string;
  text: string;
  lecture?: string;
  course: string;
  dayCourse: string;
  midterm?: boolean;
  movedFrom?: string;
  /** The day it went to, or 'none' when no study day is left. */
  movedTo?: string;
  doneLate?: boolean;
}

export interface Schedule {
  byDate: Record<string, PlacedTask[]>;
  unlocked: Record<string, boolean>;
  moved: number;
}

type Task = { id: string; text: string; lecture?: string; course: string; date: string };

export function planTasks(plan: StudyPlan): Task[] {
  return plan.days.flatMap((day) =>
    day.tasks.map((t) => ({ ...t, course: t.course ?? day.course, date: day.date })),
  );
}

export function midtermTasks(plan: StudyPlan, course: string) {
  const name = plan.courses.find((c) => c.id === course)?.name ?? '';
  return [
    { id: `mt_${course}1`, text: `Solve a past ${name} midterm under exam timing`, course },
    { id: `mt_${course}2`, text: 'Mark the midterm and redo every question you missed', course },
  ];
}

const isDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v);

/**
 * Lay the blocks out from today. Missed blocks go first and the rest shift
 * along, with the extra load on the lightest days. Halfway through a course,
 * its midterm practice joins the lightest days before the exam.
 */
export function buildSchedule(plan: StudyPlan, done: StudyDone, today = todayStr()): Schedule {
  const byDate: Record<string, PlacedTask[]> = {};
  const dayCourse: Record<string, string> = {};
  for (const day of plan.days) {
    byDate[day.date] = [];
    dayCourse[day.date] = day.course;
  }
  const size = (date: string) => byDate[date].filter((t) => !t.movedTo).length;
  const put = (
    task: { id: string; text: string; lecture?: string; course: string },
    date: string,
    extra: Partial<PlacedTask> = {},
  ) => {
    const { id, text, lecture, course } = task;
    byDate[date].push({ id, text, lecture, course, dayCourse: dayCourse[date], ...extra });
  };
  const examDate = (course: string) => plan.exams.find((x) => x.course === course)?.date ?? '9999';
  const tasks = planTasks(plan);

  const waiting: Record<string, Task[]> = {};
  for (const c of plan.courses) waiting[c.id] = [];
  for (const task of tasks) {
    const when = done[task.id];
    if (!when) waiting[task.course].push(task);
    else if (task.date < today && isDate(when) && when > task.date && byDate[when]) {
      put(task, when, { movedFrom: task.date });
      put(task, task.date, { movedTo: when, doneLate: true });
    } else put(task, task.date);
  }

  let moved = 0;
  for (const { id: course } of plan.courses) {
    const queue = waiting[course];
    if (!queue.length) continue;
    const ahead = plan.days.filter((d) => d.date >= today);
    let days = ahead
      .filter((d) => d.tasks.some((t) => (t.course ?? d.course) === course))
      .map((d) => d.date);
    if (!days.length) {
      days = ahead.filter((d) => d.date < examDate(course) && d.tasks.length).map((d) => d.date);
    }
    if (!days.length) {
      for (const task of queue) put(task, task.date, { movedTo: 'none' });
      continue;
    }
    const room: Record<string, number> = {};
    const load: Record<string, number> = {};
    for (const d of days) {
      room[d] = queue.filter((t) => t.date === d).length;
      load[d] = size(d) + room[d];
    }
    for (let n = queue.filter((t) => t.date < today).length; n > 0; n -= 1) {
      const lightest = days.reduce((best, d) => (load[d] < load[best] ? d : best), days[0]);
      room[lightest] += 1;
      load[lightest] += 1;
    }
    let next = 0;
    for (const d of days) {
      for (let j = 0; j < room[d] && next < queue.length; j += 1, next += 1) {
        const task = queue[next];
        if (task.date === d) put(task, d);
        else {
          put(task, d, { movedFrom: task.date });
          if (task.date < today) {
            put(task, task.date, { movedTo: d });
            moved += 1;
          }
        }
      }
    }
    for (; next < queue.length; next += 1) {
      put(queue[next], days[days.length - 1], { movedFrom: queue[next].date });
    }
  }

  const unlocked: Record<string, boolean> = {};
  for (const { id: course } of plan.courses) {
    const own = tasks.filter((t) => t.course === course);
    const ticked = own.filter((t) => done[t.id]).length;
    unlocked[course] = Boolean(done[`u_${course}`]) || (own.length > 0 && ticked * 2 >= own.length);
  }
  for (const { id: course } of plan.courses) {
    if (!unlocked[course]) continue;
    let from = today;
    for (const task of midtermTasks(plan, course)) {
      const when = done[task.id];
      if (when) {
        if (isDate(when) && byDate[when]) put(task, when, { midterm: true });
        continue;
      }
      let best = '';
      for (const d of plan.days) {
        if (d.date < from || d.date >= examDate(course) || !d.tasks.length) continue;
        if (!best || size(d.date) < size(best)) best = d.date;
      }
      if (best) {
        put(task, best, { midterm: true });
        from = best;
      }
    }
  }
  return { byDate, unlocked, moved };
}

export async function loadStudyPlan(): Promise<{ plan: StudyPlan; done: StudyDone } | null> {
  const res = await fetch('/api/study');
  return res.ok ? ((await res.json()) as { plan: StudyPlan; done: StudyDone }) : null;
}

export async function saveStudyTicks(changes: Record<string, string | null>): Promise<StudyDone> {
  const res = await fetch('/api/study', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ changes }),
  });
  if (!res.ok) throw new Error('The study plan could not be saved.');
  return ((await res.json()) as { done: StudyDone }).done;
}
