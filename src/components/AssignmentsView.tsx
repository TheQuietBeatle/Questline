import { useMemo, useState } from 'react';
import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { diffDaysFromToday, formatRelativeDue, formatShortDate } from '../lib/dates';
import type { AssignmentScope, AssignmentTask } from '../types';
import {
  btnPrimaryCls,
  EmptyState,
  Panel,
  ProgressBar,
  SegmentedTabs,
} from './StitchUi';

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
          <h1 className="text-2xl font-semibold text-[#111827] tracking-[-0.02em]">
            Assignments &amp; Projects
          </h1>
          <p className="text-sm text-[#525B6B] mt-1">
            {openCount} open deliverable{openCount === 1 ? '' : 's'} across classes and personal projects.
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
            <label className="inline-flex items-center gap-2 text-xs text-[#525B6B] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={showDone}
                onChange={(e) => setShowDone(e.target.checked)}
                className="rounded border-[#CBD2DC] text-[#1D4ED8] focus:ring-[#1D4ED8]"
              />
              <span>Show completed</span>
            </label>
          </div>

          <Panel className="overflow-hidden">
            <div className="divide-y divide-[#F0F2F5]">
              {filtered.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#6B7280]">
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
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAFBFC] transition-colors"
                    >
                      <div className="flex items-start gap-3.5 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => onToggleDone(task)}
                          aria-label={`Mark ${task.title} ${done ? 'incomplete' : 'done'}`}
                          className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                            done
                              ? 'bg-emerald-600 border-emerald-600 text-white'
                              : 'bg-white border-[#CBD2DC] hover:border-[#1D4ED8]'
                          }`}
                        >
                          {done && <Check className="w-3.5 h-3.5" />}
                        </button>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[#6B7280]">
                            <span className="capitalize">
                              {task.scope === 'class' ? 'Class' : 'Personal'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{task.courseOrProject}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                task.priority === 'high'
                                  ? 'text-rose-700 font-medium'
                                  : task.priority === 'medium'
                                    ? 'text-amber-700'
                                    : 'text-[#6B7280]'
                              }
                            >
                              {task.priority.charAt(0).toUpperCase() + task.priority.slice(1)} priority
                            </span>
                          </div>
                          <h3
                            className={`text-[15px] font-semibold mt-0.5 ${
                              done ? 'line-through text-[#9CA3AF]' : 'text-[#111827]'
                            }`}
                          >
                            {task.title}
                          </h3>
                          {task.notes && (
                            <p className="text-xs text-[#525B6B] mt-1 max-w-2xl">{task.notes}</p>
                          )}
                          <div className="mt-2.5 max-w-xs flex items-center gap-2.5">
                            <ProgressBar
                              value={done ? 100 : task.progress}
                              tone={done ? 'emerald' : overdue ? 'rose' : 'accent'}
                            />
                            <span className="text-[11px] font-mono tabular-nums text-[#6B7280] shrink-0">
                              {done ? 100 : task.progress}%
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                        <div className="text-left sm:text-right">
                          <div
                            className={`text-xs font-mono tabular-nums font-medium ${
                              done
                                ? 'text-emerald-700'
                                : overdue
                                  ? 'text-rose-700'
                                  : days <= 3
                                    ? 'text-amber-700'
                                    : 'text-[#111827]'
                            }`}
                          >
                            {done ? 'Done' : formatRelativeDue(task.dueDate)}
                          </div>
                          <div className="text-[11px] font-mono text-[#6B7280] tabular-nums">
                            {formatShortDate(task.dueDate)}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(task)}
                            aria-label={`Edit ${task.title}`}
                            className="p-2 text-[#6B7280] hover:text-[#111827] hover:bg-[#F0F2F5] rounded-lg"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(task)}
                            aria-label={`Delete ${task.title}`}
                            className="p-2 text-[#6B7280] hover:text-rose-700 hover:bg-rose-50 rounded-lg"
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
