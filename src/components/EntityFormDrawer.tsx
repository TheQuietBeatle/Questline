import React, { useEffect, useState } from 'react';
import { todayStr } from '../lib/dates';
import { EVENT_STATUS_LABELS, EVENT_TYPE_LABELS } from '../lib/events';
import type {
  AssignmentPriority,
  AssignmentScope,
  AssignmentStatus,
  AssignmentTask,
  BookEntry,
  BookStatus,
  CertificateGoal,
  CertificateStatus,
  EventStatus,
  EventType,
  ProjectDifficulty,
  ProjectIdea,
  ProjectStatus,
  QuickCreateKind,
  ScheduleEvent,
} from '../types';
import { btnPrimaryCls, btnSecondaryCls, FieldLabel, inputCls, SlideDrawer } from './StitchUi';

export interface DrawerTarget {
  kind: QuickCreateKind;
  record?: ScheduleEvent | BookEntry | CertificateGoal | AssignmentTask | ProjectIdea | null;
  defaultDate?: string;
}

export function EntityFormDrawer({
  target,
  onClose,
  onSubmitEvent,
  onSubmitBook,
  onSubmitCertificate,
  onSubmitAssignment,
  onSubmitProject,
}: {
  target: DrawerTarget | null;
  onClose: () => void;
  onSubmitEvent: (data: Partial<ScheduleEvent> & { title: string }, id?: string) => Promise<void>;
  onSubmitBook: (data: Partial<BookEntry> & { title: string }, id?: string) => Promise<void>;
  onSubmitCertificate: (
    data: Partial<CertificateGoal> & { title: string },
    id?: string,
  ) => Promise<void>;
  onSubmitAssignment: (
    data: Partial<AssignmentTask> & { title: string },
    id?: string,
  ) => Promise<void>;
  onSubmitProject: (data: Partial<ProjectIdea> & { title: string }, id?: string) => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Event state
  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState<EventType>('larp');
  const [evStart, setEvStart] = useState(todayStr());
  const [evEnd, setEvEnd] = useState(todayStr());
  const [evTime, setEvTime] = useState('');
  const [evLocation, setEvLocation] = useState('');
  const [evStatus, setEvStatus] = useState<EventStatus>('planned');
  const [evNotes, setEvNotes] = useState('');

  // Book state
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookGenre, setBookGenre] = useState('');
  const [bookStatus, setBookStatus] = useState<BookStatus>('to_read');
  const [bookPagesRead, setBookPagesRead] = useState(0);
  const [bookTotalPages, setBookTotalPages] = useState(300);
  const [bookTargetDate, setBookTargetDate] = useState('');
  const [bookRating, setBookRating] = useState(0);
  const [bookNotes, setBookNotes] = useState('');

  // Certificate state
  const [certTitle, setCertTitle] = useState('');
  const [certProvider, setCertProvider] = useState('');
  const [certCategory, setCertCategory] = useState('');
  const [certStatus, setCertStatus] = useState<CertificateStatus>('wishlist');
  const [certProgress, setCertProgress] = useState(0);
  const [certHours, setCertHours] = useState(0);
  const [certTargetDate, setCertTargetDate] = useState('');
  const [certCost, setCertCost] = useState('');
  const [certUrl, setCertUrl] = useState('');
  const [certNotes, setCertNotes] = useState('');

  // Assignment state
  const [asgTitle, setAsgTitle] = useState('');
  const [asgScope, setAsgScope] = useState<AssignmentScope>('class');
  const [asgCourse, setAsgCourse] = useState('');
  const [asgDue, setAsgDue] = useState(todayStr());
  const [asgPriority, setAsgPriority] = useState<AssignmentPriority>('medium');
  const [asgStatus, setAsgStatus] = useState<AssignmentStatus>('todo');
  const [asgProgress, setAsgProgress] = useState(0);
  const [asgNotes, setAsgNotes] = useState('');

  // Project state
  const [projTitle, setProjTitle] = useState('');
  const [projCategory, setProjCategory] = useState('');
  const [projStack, setProjStack] = useState('');
  const [projDifficulty, setProjDifficulty] = useState<ProjectDifficulty>('intermediate');
  const [projStatus, setProjStatus] = useState<ProjectStatus>('idea');
  const [projProgress, setProjProgress] = useState(0);
  const [projUrl, setProjUrl] = useState('');
  const [projNotes, setProjNotes] = useState('');

  useEffect(() => {
    setError('');
    if (!target) return;
    const rec = target.record;

    if (target.kind === 'event') {
      const e = rec as ScheduleEvent | undefined;
      const start = e?.startDate ?? target.defaultDate ?? todayStr();
      setEvTitle(e?.title ?? '');
      setEvType(e?.type ?? 'larp');
      setEvStart(start);
      setEvEnd(e?.endDate ?? start);
      setEvTime(e?.timeLabel ?? '');
      setEvLocation(e?.location ?? '');
      setEvStatus(e?.status ?? 'planned');
      setEvNotes(e?.notes ?? '');
    } else if (target.kind === 'book') {
      const b = rec as BookEntry | undefined;
      setBookTitle(b?.title ?? '');
      setBookAuthor(b?.author ?? '');
      setBookGenre(b?.genre ?? '');
      setBookStatus(b?.status ?? 'to_read');
      setBookPagesRead(b?.pagesRead ?? 0);
      setBookTotalPages(b?.totalPages ?? 300);
      setBookTargetDate(b?.targetDate ?? '');
      setBookRating(b?.rating ?? 0);
      setBookNotes(b?.notes ?? '');
    } else if (target.kind === 'certificate') {
      const cert = rec as CertificateGoal | undefined;
      setCertTitle(cert?.title ?? '');
      setCertProvider(cert?.provider ?? '');
      setCertCategory(cert?.category ?? '');
      setCertStatus(cert?.status ?? 'wishlist');
      setCertProgress(cert?.progress ?? 0);
      setCertHours(cert?.hoursLogged ?? 0);
      setCertTargetDate(cert?.targetDate ?? '');
      setCertCost(cert?.costNote ?? '');
      setCertUrl(cert?.url ?? '');
      setCertNotes(cert?.notes ?? '');
    } else if (target.kind === 'assignment') {
      const a = rec as AssignmentTask | undefined;
      setAsgTitle(a?.title ?? '');
      setAsgScope(a?.scope ?? 'class');
      setAsgCourse(a?.courseOrProject ?? '');
      setAsgDue(a?.dueDate ?? target.defaultDate ?? todayStr());
      setAsgPriority(a?.priority ?? 'medium');
      setAsgStatus(a?.status ?? 'todo');
      setAsgProgress(a?.progress ?? 0);
      setAsgNotes(a?.notes ?? '');
    } else if (target.kind === 'project') {
      const p = rec as ProjectIdea | undefined;
      setProjTitle(p?.title ?? '');
      setProjCategory(p?.category ?? '');
      setProjStack(p?.stack ?? '');
      setProjDifficulty(p?.difficulty ?? 'intermediate');
      setProjStatus(p?.status ?? 'idea');
      setProjProgress(p?.progress ?? 0);
      setProjUrl(p?.url ?? '');
      setProjNotes(p?.notes ?? '');
    }
  }, [target]);

  if (!target) return null;

  const isEdit = Boolean(target.record?.id);
  const titles: Record<QuickCreateKind, string> = {
    event: isEdit ? 'Edit event' : 'New event',
    book: isEdit ? 'Edit book' : 'New book',
    certificate: isEdit ? 'Edit certificate' : 'New certificate',
    assignment: isEdit ? 'Edit assignment' : 'New assignment',
    project: isEdit ? 'Edit project' : 'New project',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const id = target.record?.id;
      if (target.kind === 'event') {
        if (!evTitle.trim()) throw new Error('Event title is required.');
        await onSubmitEvent(
          {
            title: evTitle,
            type: evType,
            startDate: evStart,
            endDate: evEnd >= evStart ? evEnd : evStart,
            timeLabel: evTime,
            location: evLocation,
            status: evStatus,
            notes: evNotes,
          },
          id,
        );
      } else if (target.kind === 'book') {
        if (!bookTitle.trim()) throw new Error('Book title is required.');
        await onSubmitBook(
          {
            title: bookTitle,
            author: bookAuthor || 'Unknown Author',
            genre: bookGenre,
            status: bookStatus,
            pagesRead: bookPagesRead,
            totalPages: bookTotalPages,
            targetDate: bookTargetDate,
            rating: bookRating,
            notes: bookNotes,
          },
          id,
        );
      } else if (target.kind === 'certificate') {
        if (!certTitle.trim()) throw new Error('Certificate title is required.');
        await onSubmitCertificate(
          {
            title: certTitle,
            provider: certProvider || 'Independent',
            category: certCategory,
            status: certStatus,
            progress: certProgress,
            hoursLogged: certHours,
            targetDate: certTargetDate,
            costNote: certCost,
            url: certUrl,
            notes: certNotes,
          },
          id,
        );
      } else if (target.kind === 'assignment') {
        if (!asgTitle.trim()) throw new Error('Title is required.');
        await onSubmitAssignment(
          {
            title: asgTitle,
            scope: asgScope,
            courseOrProject: asgCourse || 'General',
            dueDate: asgDue,
            priority: asgPriority,
            status: asgStatus,
            progress: asgProgress,
            notes: asgNotes,
          },
          id,
        );
      } else if (target.kind === 'project') {
        if (!projTitle.trim()) throw new Error('Project title is required.');
        await onSubmitProject(
          {
            title: projTitle,
            category: projCategory,
            stack: projStack,
            difficulty: projDifficulty,
            status: projStatus,
            progress: projProgress,
            url: projUrl,
            notes: projNotes,
          },
          id,
        );
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SlideDrawer
      open={Boolean(target)}
      onClose={onClose}
      title={titles[target.kind]}
      subtitle="Changes sync directly to your workspace."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-xs text-danger bg-danger-soft border border-danger-line rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        {target.kind === 'event' && (
          <>
            <div>
              <FieldLabel>Event title *</FieldLabel>
              <input
                className={inputCls}
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                maxLength={140}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Type</FieldLabel>
                <select
                  className={inputCls}
                  value={evType}
                  onChange={(e) => setEvType(e.target.value as EventType)}
                >
                  {(Object.keys(EVENT_TYPE_LABELS) as EventType[]).map((k) => (
                    <option key={k} value={k}>
                      {EVENT_TYPE_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <FieldLabel>Status</FieldLabel>
                <select
                  className={inputCls}
                  value={evStatus}
                  onChange={(e) => setEvStatus(e.target.value as EventStatus)}
                >
                  {(Object.keys(EVENT_STATUS_LABELS) as EventStatus[]).map((k) => (
                    <option key={k} value={k}>
                      {EVENT_STATUS_LABELS[k]}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Start date *</FieldLabel>
                <input
                  className={inputCls}
                  type="date"
                  value={evStart}
                  onChange={(e) => setEvStart(e.target.value)}
                  required
                />
              </div>
              <div>
                <FieldLabel>End date</FieldLabel>
                <input
                  className={inputCls}
                  type="date"
                  value={evEnd}
                  onChange={(e) => setEvEnd(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Time label</FieldLabel>
                <input
                  className={inputCls}
                  value={evTime}
                  onChange={(e) => setEvTime(e.target.value)}
                  placeholder="6:00 PM to 8:00 PM"
                  maxLength={60}
                />
              </div>
              <div>
                <FieldLabel>Location</FieldLabel>
                <input
                  className={inputCls}
                  value={evLocation}
                  onChange={(e) => setEvLocation(e.target.value)}
                  placeholder="Campus or online"
                  maxLength={160}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Notes</FieldLabel>
              <textarea
                className={`${inputCls} min-h-[80px]`}
                value={evNotes}
                onChange={(e) => setEvNotes(e.target.value)}
                maxLength={1500}
              />
            </div>
          </>
        )}

        {target.kind === 'book' && (
          <>
            <div>
              <FieldLabel>Book title *</FieldLabel>
              <input
                className={inputCls}
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                maxLength={140}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Author</FieldLabel>
                <input
                  className={inputCls}
                  value={bookAuthor}
                  onChange={(e) => setBookAuthor(e.target.value)}
                  maxLength={120}
                />
              </div>
              <div>
                <FieldLabel>Genre</FieldLabel>
                <input
                  className={inputCls}
                  value={bookGenre}
                  onChange={(e) => setBookGenre(e.target.value)}
                  placeholder="Software, History"
                  maxLength={60}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <FieldLabel>Status</FieldLabel>
                <select
                  className={inputCls}
                  value={bookStatus}
                  onChange={(e) => setBookStatus(e.target.value as BookStatus)}
                >
                  <option value="to_read">To read</option>
                  <option value="reading">Reading</option>
                  <option value="finished">Finished</option>
                </select>
              </div>
              <div>
                <FieldLabel>Pages read</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={10000}
                  value={bookPagesRead}
                  onChange={(e) => setBookPagesRead(Number(e.target.value))}
                />
              </div>
              <div>
                <FieldLabel>Total pages</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={1}
                  max={10000}
                  value={bookTotalPages}
                  onChange={(e) => setBookTotalPages(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Target finish date</FieldLabel>
                <input
                  className={inputCls}
                  type="date"
                  value={bookTargetDate}
                  onChange={(e) => setBookTargetDate(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Rating (0–5)</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={5}
                  value={bookRating}
                  onChange={(e) => setBookRating(Number(e.target.value))}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Notes</FieldLabel>
              <textarea
                className={`${inputCls} min-h-[80px]`}
                value={bookNotes}
                onChange={(e) => setBookNotes(e.target.value)}
                maxLength={1500}
              />
            </div>
          </>
        )}

        {target.kind === 'certificate' && (
          <>
            <div>
              <FieldLabel>Certificate title *</FieldLabel>
              <input
                className={inputCls}
                value={certTitle}
                onChange={(e) => setCertTitle(e.target.value)}
                maxLength={140}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Provider</FieldLabel>
                <input
                  className={inputCls}
                  value={certProvider}
                  onChange={(e) => setCertProvider(e.target.value)}
                  placeholder="AWS, Microsoft, Coursera"
                  maxLength={100}
                />
              </div>
              <div>
                <FieldLabel>Category</FieldLabel>
                <input
                  className={inputCls}
                  value={certCategory}
                  onChange={(e) => setCertCategory(e.target.value)}
                  placeholder="Cloud, AI, Security"
                  maxLength={60}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <FieldLabel>Status</FieldLabel>
                <select
                  className={inputCls}
                  value={certStatus}
                  onChange={(e) => setCertStatus(e.target.value as CertificateStatus)}
                >
                  <option value="wishlist">Wishlist</option>
                  <option value="studying">Studying</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="earned">Earned</option>
                </select>
              </div>
              <div>
                <FieldLabel>Progress %</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={100}
                  value={certProgress}
                  onChange={(e) => setCertProgress(Number(e.target.value))}
                />
              </div>
              <div>
                <FieldLabel>Hours logged</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  step="0.5"
                  min={0}
                  max={10000}
                  value={certHours}
                  onChange={(e) => setCertHours(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Target exam date</FieldLabel>
                <input
                  className={inputCls}
                  type="date"
                  value={certTargetDate}
                  onChange={(e) => setCertTargetDate(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Exam cost note</FieldLabel>
                <input
                  className={inputCls}
                  value={certCost}
                  onChange={(e) => setCertCost(e.target.value)}
                  placeholder="$100 exam"
                  maxLength={80}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Course / exam link (https://)</FieldLabel>
              <input
                className={inputCls}
                type="url"
                value={certUrl}
                onChange={(e) => setCertUrl(e.target.value)}
                placeholder="https://learn.microsoft.com/..."
                maxLength={500}
              />
            </div>
            <div>
              <FieldLabel>Notes</FieldLabel>
              <textarea
                className={`${inputCls} min-h-[80px]`}
                value={certNotes}
                onChange={(e) => setCertNotes(e.target.value)}
                maxLength={1500}
              />
            </div>
          </>
        )}

        {target.kind === 'assignment' && (
          <>
            <div>
              <FieldLabel>Title *</FieldLabel>
              <input
                className={inputCls}
                value={asgTitle}
                onChange={(e) => setAsgTitle(e.target.value)}
                maxLength={140}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Scope</FieldLabel>
                <select
                  className={inputCls}
                  value={asgScope}
                  onChange={(e) => setAsgScope(e.target.value as AssignmentScope)}
                >
                  <option value="class">Class assignment</option>
                  <option value="personal">Personal project</option>
                </select>
              </div>
              <div>
                <FieldLabel>Course or project</FieldLabel>
                <input
                  className={inputCls}
                  value={asgCourse}
                  onChange={(e) => setAsgCourse(e.target.value)}
                  placeholder="CS 310 or Portfolio"
                  maxLength={100}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Due date *</FieldLabel>
                <input
                  className={inputCls}
                  type="date"
                  value={asgDue}
                  onChange={(e) => setAsgDue(e.target.value)}
                  required
                />
              </div>
              <div>
                <FieldLabel>Priority</FieldLabel>
                <select
                  className={inputCls}
                  value={asgPriority}
                  onChange={(e) => setAsgPriority(e.target.value as AssignmentPriority)}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Status</FieldLabel>
                <select
                  className={inputCls}
                  value={asgStatus}
                  onChange={(e) => setAsgStatus(e.target.value as AssignmentStatus)}
                >
                  <option value="todo">To do</option>
                  <option value="in_progress">In progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div>
                <FieldLabel>Progress %</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={100}
                  value={asgProgress}
                  onChange={(e) => setAsgProgress(Number(e.target.value))}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Notes</FieldLabel>
              <textarea
                className={`${inputCls} min-h-[80px]`}
                value={asgNotes}
                onChange={(e) => setAsgNotes(e.target.value)}
                maxLength={1500}
              />
            </div>
          </>
        )}

        {target.kind === 'project' && (
          <>
            <div>
              <FieldLabel>Project title *</FieldLabel>
              <input
                className={inputCls}
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                placeholder="AI study buddy"
                maxLength={140}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Category</FieldLabel>
                <input
                  className={inputCls}
                  value={projCategory}
                  onChange={(e) => setProjCategory(e.target.value)}
                  placeholder="Web App, AI, Hardware"
                  maxLength={60}
                />
              </div>
              <div>
                <FieldLabel>Tech stack</FieldLabel>
                <input
                  className={inputCls}
                  value={projStack}
                  onChange={(e) => setProjStack(e.target.value)}
                  placeholder="React, Python, ESP32"
                  maxLength={160}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <FieldLabel>Difficulty</FieldLabel>
                <select
                  className={inputCls}
                  value={projDifficulty}
                  onChange={(e) => setProjDifficulty(e.target.value as ProjectDifficulty)}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <FieldLabel>Status</FieldLabel>
                <select
                  className={inputCls}
                  value={projStatus}
                  onChange={(e) => setProjStatus(e.target.value as ProjectStatus)}
                >
                  <option value="idea">Idea</option>
                  <option value="building">Building</option>
                  <option value="built">Built</option>
                </select>
              </div>
              <div>
                <FieldLabel>Progress %</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={100}
                  value={projProgress}
                  onChange={(e) => setProjProgress(Number(e.target.value))}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Reference link (https://)</FieldLabel>
              <input
                className={inputCls}
                type="url"
                value={projUrl}
                onChange={(e) => setProjUrl(e.target.value)}
                placeholder="https://github.com/..."
                maxLength={500}
              />
            </div>
            <div>
              <FieldLabel>Notes</FieldLabel>
              <textarea
                className={`${inputCls} min-h-[80px]`}
                value={projNotes}
                onChange={(e) => setProjNotes(e.target.value)}
                maxLength={1500}
              />
            </div>
          </>
        )}

        <div className="pt-4 border-t border-dashed border-seam flex items-center justify-end gap-2.5">
          <button type="button" onClick={onClose} className={btnSecondaryCls}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={btnPrimaryCls}>
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create entry'}
          </button>
        </div>
      </form>
    </SlideDrawer>
  );
}
