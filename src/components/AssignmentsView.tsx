import { useMemo, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { diffDaysFromToday, formatRelativeDue, formatShortDate } from '../lib/dates';
import type { AssignmentScope, AssignmentTask } from '../types';
import { btnPrimaryCls, CheckBox, EmptyState, Panel, ProgressBar, SegmentedTabs } from './StitchUi';

export function AssignmentsView({
  assignments,
  onCreate,
  onEdit,
  onDelete,
  onToggleDone,
}: {
  assignments: AssignmentTask[];
  onCreate: () => void;
  onEdit: (task: AssignmentTask) => void;
  onDelete: (task: AssignmentTask) => void;
  onToggleDone: (task: AssignmentTask) => void;
}) {
  const [scope, setScope] = useState<'all' | AssignmentScope>('all');
  const [showDone, setShowDone] = useState(true);

  const filtered = useMemo(() => {
    return assignments.filter((a) => {
      if (scope !== 'all' && a.scope !== scope) return false;
      if (!showDone && a.status === 'done') return false;
      return true;
    });
  }, [assignments, scope, showDone]);

  const openCount = useMemo(
    () => assignments.filter((a) => a.status !== 'done').length,
    [assignments],
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Assignments</h1>
          <p className="text-sm text-muted mt-1">
            {openCount} open deliverable{openCount === 1 ? '' : 's'} across classes and personal
            projects.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedTabs
            value={scope}
            onChange={setScope}
            options={[
              { value: 'all', label: 'All' },
              { value: 'class', label: 'Classes' },
              { value: 'personal', label: 'Personal' },
            ]}
          />
          <button type="button" onClick={onCreate} className={btnPrimaryCls}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add task</span>
          </button>
        </div>
      </div>

      {assignments.length === 0 ? (
        <EmptyState
          title="No assignments or projects yet"
          description="Track class deliverables, essays, labs, and personal craft or coding projects with clear deadlines."
          actionLabel="Add first deadline"
          onAction={onCreate}
        />
      ) : (
        <>
          <div className="flex items-center justify-end">
            <label className="inline-flex items-center gap-2 text-xs text-muted cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showDone}
                onChange={(e) => setShowDone(e.target.checked)}
                className="rounded border-line-strong text-accent focus:ring-accent"
              />
              <span>Show completed</span>
            </label>
          </div>

          <Panel className="overflow-hidden">
            <div className="divide-y divide-subtle">
              {filtered.length === 0 ? (
                <div className="p-8 text-center text-xs text-faint">
                  Nothing matches your current view.
                </div>
              ) : (
                filtered.map((task) => {
                  const days = diffDaysFromToday(task.dueDate);
                  const overdue = task.status !== 'done' && days < 0;
                  const done = task.status === 'done';
                  return (
                    <div
                      key={task.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-raised transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <CheckBox
                          checked={done}
                          onToggle={() => onToggleDone(task)}
                          label={`Mark ${task.title} ${done ? 'not done' : 'done'}`}
                          className="mt-0.5"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-3 text-xs text-faint">
                            <span className="capitalize">
                              {task.scope === 'class' ? 'Class' : 'Personal'}
                            </span>
                            <span>{task.courseOrProject}</span>
                            <span
                              className={
                                task.priority === 'high'
                                  ? 'text-danger font-medium'
                                  : task.priority === 'medium'
                                    ? 'text-warn'
                                    : 'text-faint'
                              }
                            >
                              {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}{' '}
                              priority
                            </span>
                          </div>
                          <h3
                            className={`text-[15px] font-semibold mt-0.5 ${
                              done ? 'line-through text-faint' : 'text-ink'
                            }`}
                          >
                            {task.title}
                          </h3>
                          {task.notes && (
                            <p className="text-xs text-muted mt-1 max-w-2xl">{task.notes}</p>
                          )}
                          <div className="mt-2.5 max-w-xs flex items-center gap-2.5">
                            <ProgressBar
                              value={done ? 100 : task.progress}
                              tone={done ? 'emerald' : overdue ? 'rose' : 'accent'}
                            />
                            <span className="text-2xs tabular-nums text-faint shrink-0">
                              {done ? 100 : task.progress}%
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <div className="text-left sm:text-right">
                          <div
                            className={`text-xs tabular-nums font-medium ${
                              done
                                ? 'text-done'
                                : overdue
                                  ? 'text-danger'
                                  : days <= 3
                                    ? 'text-warn'
                                    : 'text-ink'
                            }`}
                          >
                            {done ? 'Done' : formatRelativeDue(task.dueDate)}
                          </div>
                          <div className="text-2xs tabular-nums text-faint tabular-nums">
                            {formatShortDate(task.dueDate)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(task)}
                            aria-label={`Edit ${task.title}`}
                            className="p-2 text-faint hover:text-ink hover:bg-subtle rounded-lg"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(task)}
                            aria-label={`Delete ${task.title}`}
                            className="p-2 text-faint hover:text-danger hover:bg-danger-soft rounded-lg"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
