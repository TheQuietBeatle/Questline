import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, FileUp, Loader2, RotateCcw } from 'lucide-react';
import { parseScheduleFile } from '../lib/aiClient';
import { formatShortDate, todayStr } from '../lib/dates';
import { prepareTranscribePayload, validateTranscribeFile } from '../lib/imageUtils';
import { draftDates, toDrafts, type ScheduleDraft } from '../lib/scheduleImport';
import type { WorkspaceData } from '../types';
import {
  Badge,
  CheckBox,
  SlideDrawer,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
  selectCls,
} from './StitchUi';

export function PhotoImportDrawer({
  open,
  onClose,
  data,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  data: WorkspaceData;
  /** Saves the rows. Returns any that failed, with how many of their weeks did save. */
  onSave: (drafts: ScheduleDraft[]) => Promise<Record<string, number>>;
}) {
  const [step, setStep] = useState<'pick' | 'camera' | 'reading' | 'review'>('pick');
  const [drafts, setDrafts] = useState<ScheduleDraft[]>([]);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  // Closing or starting again makes an answer that is still on its way out of date.
  const runRef = useRef(0);

  const reset = useCallback(() => {
    runRef.current += 1;
    setStep('pick');
    setDrafts([]);
    setError('');
    setDragging(false);
  }, []);

  useEffect(() => {
    if (!open) reset();
  }, [open, reset]);

  const read = useCallback(
    async (file: File) => {
      const problem = validateTranscribeFile(file);
      if (problem) {
        setStep('pick');
        setError(problem);
        return;
      }
      runRef.current += 1;
      const run = runRef.current;
      setError('');
      setStep('reading');
      try {
        const { base64, mimeType } = await prepareTranscribePayload(file);
        const { items } = await parseScheduleFile(base64, mimeType, todayStr());
        if (run !== runRef.current) return;
        const found = toDrafts(items, data, todayStr());
        if (!found.length) {
          setError('No dates were found. Try a closer, sharper photo with the dates in view.');
          setStep('pick');
          return;
        }
        setDrafts(found);
        setStep('review');
      } catch (err) {
        if (run !== runRef.current) return;
        setError(err instanceof Error ? err.message : 'That file could not be read.');
        setStep('pick');
      }
    },
    [data],
  );

  useEffect(() => {
    if (!open || step !== 'pick') return;
    const onPaste = (e: ClipboardEvent) => {
      const file = Array.from(e.clipboardData?.files ?? [])[0];
      if (file) {
        e.preventDefault();
        void read(file);
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [open, step, read]);

  const edit = (key: string, patch: Partial<ScheduleDraft>) =>
    setDrafts((all) => all.map((d) => (d.key === key ? { ...d, ...patch } : d)));

  const chosen = drafts.filter((d) => d.include && d.title.trim() && d.startDate);
  const total = chosen.reduce((n, d) => n + draftDates(d).length, 0);
  const weekly = drafts.filter((d) => d.weekly && d.action === 'add');

  const save = async () => {
    setSaving(true);
    setError('');
    const failed = await onSave(chosen);
    setSaving(false);
    const count = Object.keys(failed).length;
    if (!count) {
      onClose();
      return;
    }
    // Carry on from the first week that wasn't saved, so trying again adds nothing twice.
    setDrafts((all) =>
      all
        .filter((d) => d.key in failed)
        .map((d) => {
          const next = draftDates(d)[failed[d.key]];
          return next
            ? { ...d, startDate: next.start, endDate: next.end, weeks: d.weeks - failed[d.key] }
            : d;
        }),
    );
    setError(
      `${count} item${count === 1 ? '' : 's'} couldn't be saved. The rest are on your calendar.`,
    );
  };

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title="Add from a photo"
      subtitle="A timetable, exam list, poster or planner page. You check everything before it's saved."
    >
      {error && (
        <p
          role="alert"
          className="mb-4 text-sm text-danger bg-danger-soft border border-danger-line rounded-lg px-3 py-2"
        >
          {error}
        </p>
      )}

      {step === 'pick' && (
        <div className="space-y-4">
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,application/pdf,.pdf"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void read(file);
            }}
          />
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void read(file);
            }}
            className={`w-full px-5 py-12 border-2 border-dashed rounded-xl text-center transition-colors ${
              dragging
                ? 'border-accent bg-accent-soft'
                : 'border-line-strong bg-raised hover:border-accent'
            }`}
          >
            <FileUp className="w-6 h-6 mx-auto text-accent" />
            <span className="block mt-3 text-sm font-semibold text-ink">Choose a photo or PDF</span>
            <span className="block mt-1 text-xs text-muted">
              Or drop it here, or paste a screenshot with Ctrl+V
            </span>
          </button>
          <button
            type="button"
            onClick={() => {
              setError('');
              setStep('camera');
            }}
            className={`${btnSecondaryCls} w-full py-3`}
          >
            <Camera className="w-4 h-4" />
            <span>Take a photo</span>
          </button>
          <p className="text-xs text-muted">
            The file is sent to Google Gemini to be read. Questline doesn't keep it.
          </p>
        </div>
      )}

      {step === 'camera' && (
        <CameraCapture
          onPhoto={(file) => void read(file)}
          onCancel={() => setStep('pick')}
          onError={(message) => {
            setError(message);
            setStep('pick');
          }}
        />
      )}

      {step === 'reading' && (
        <div className="py-16 text-center" role="status">
          <Loader2 className="w-6 h-6 mx-auto text-accent animate-spin" />
          <p className="mt-3 text-sm font-semibold text-ink">Reading the dates…</p>
          <button type="button" onClick={reset} className={`${btnSecondaryCls} mt-5`}>
            Cancel
          </button>
        </div>
      )}

      {step === 'review' && (
        <div className="space-y-4">
          {weekly.length > 1 && (
            <label className="flex items-center justify-between gap-3 text-sm text-ink">
              <span>This looks like a weekly timetable. Add all of it for</span>
              <WeeksSelect
                value={weekly[0].weeks}
                label="Weeks for the whole timetable"
                onChange={(weeks) =>
                  setDrafts((all) =>
                    all.map((d) => (d.weekly && d.action === 'add' ? { ...d, weeks } : d)),
                  )
                }
              />
            </label>
          )}
          <ul className="space-y-3">
            {drafts.map((d) => (
              <DraftRow key={d.key} draft={d} onEdit={(patch) => edit(d.key, patch)} />
            ))}
          </ul>
          <div className="sticky -bottom-5 -mx-6 px-6 py-4 flex items-center justify-between gap-3 bg-surface border-t border-line">
            <button type="button" onClick={reset} disabled={saving} className={btnSecondaryCls}>
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Use another photo</span>
            </button>
            <button
              type="button"
              onClick={() => void save()}
              disabled={saving || total === 0}
              className={btnPrimaryCls}
            >
              {saving ? 'Saving…' : `Save ${total} item${total === 1 ? '' : 's'}`}
            </button>
          </div>
        </div>
      )}
    </SlideDrawer>
  );
}

function WeeksSelect({
  value,
  label,
  onChange,
}: {
  value: number;
  label: string;
  onChange: (weeks: number) => void;
}) {
  return (
    <select
      value={value}
      aria-label={label}
      onChange={(e) => onChange(Number(e.target.value))}
      className={selectCls}
    >
      <option value={1}>1 week only</option>
      {[2, 4, 8, 12, 16].map((n) => (
        <option key={n} value={n}>
          {n} weeks
        </option>
      ))}
    </select>
  );
}

function DraftRow({
  draft: d,
  onEdit,
}: {
  draft: ScheduleDraft;
  onEdit: (patch: Partial<ScheduleDraft>) => void;
}) {
  return (
    <li
      className={`p-3.5 rounded-xl border bg-surface ${
        d.include ? 'border-line-strong' : 'border-line opacity-75'
      }`}
    >
      <div className="flex items-start gap-3">
        <CheckBox
          checked={d.include}
          onToggle={() => onEdit({ include: !d.include })}
          label={`${d.include ? 'Leave out' : 'Include'} ${d.title}`}
          className="mt-2"
        />
        <div className="min-w-0 flex-1 space-y-2.5">
          <input
            value={d.title}
            aria-label="Title"
            maxLength={140}
            onChange={(e) => onEdit({ title: e.target.value })}
            className={`${inputCls} font-semibold`}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="date"
              value={d.startDate}
              aria-label="Date"
              onChange={(e) =>
                onEdit({
                  startDate: e.target.value,
                  endDate: d.endDate > e.target.value ? d.endDate : e.target.value,
                  include: Boolean(e.target.value),
                  already: false,
                })
              }
              className={inputCls}
            />
            {d.kind === 'event' ? (
              <input
                value={d.timeLabel}
                aria-label="Time"
                placeholder="Time"
                maxLength={60}
                onChange={(e) => onEdit({ timeLabel: e.target.value })}
                className={inputCls}
              />
            ) : (
              <input
                value={d.course}
                aria-label="Course"
                placeholder="Course"
                maxLength={100}
                onChange={(e) => onEdit({ course: e.target.value })}
                className={inputCls}
              />
            )}
          </div>
          {d.kind === 'event' && (
            <input
              value={d.location}
              aria-label="Place"
              placeholder="Place"
              maxLength={160}
              onChange={(e) => onEdit({ location: e.target.value })}
              className={inputCls}
            />
          )}
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={d.kind}
              aria-label="Type"
              onChange={(e) =>
                onEdit({
                  kind: e.target.value as ScheduleDraft['kind'],
                  match: null,
                  action: 'add',
                  already: false,
                })
              }
              className={selectCls}
            >
              <option value="event">Event</option>
              <option value="deadline">Deadline</option>
            </select>
            {d.action === 'add' && (
              <WeeksSelect
                value={d.weeks}
                label={`Weeks to repeat ${d.title}`}
                onChange={(weeks) => onEdit({ weeks })}
              />
            )}
            {d.match && (
              <select
                value={d.action}
                aria-label="What to do with the saved item"
                onChange={(e) => onEdit({ action: e.target.value as ScheduleDraft['action'] })}
                className={selectCls}
              >
                <option value="update">
                  Update the one on {formatShortDate(d.match.date)}
                  {d.match.time ? `, ${d.match.time}` : ''}
                </option>
                <option value="add">Add as a new item</option>
              </select>
            )}
            {d.endDate > d.startDate && <Badge>Until {formatShortDate(d.endDate)}</Badge>}
            {d.already && <Badge tone="done">Already on your calendar</Badge>}
            {d.unsure && (
              <Badge tone="warn">{d.startDate ? 'Check this one' : 'Add a date'}</Badge>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}

function CameraCapture({
  onPhoto,
  onCancel,
  onError,
}: {
  onPhoto: (file: File) => void;
  onCancel: () => void;
  onError: (message: string) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [ready, setReady] = useState(false);
  const errorRef = useRef(onError);
  errorRef.current = onError;

  useEffect(() => {
    let stream: MediaStream | null = null;
    let closed = false;
    const start = async () => {
      try {
        if (!navigator.mediaDevices) throw new Error('unavailable');
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } },
        });
        if (closed) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
      } catch (err) {
        if (closed) return;
        const name = err instanceof DOMException ? err.name : '';
        errorRef.current(
          name === 'NotAllowedError'
            ? 'Camera access is blocked. Allow it for Questline, or choose a photo instead.'
            : name === 'NotReadableError'
              ? 'The camera is busy in another app. Close that app, or choose a photo instead.'
              : 'No camera was found. Choose a photo instead.',
        );
      }
    };
    void start();
    return () => {
      closed = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const shoot = () => {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d')?.drawImage(video, 0, 0);
    canvas.toBlob(
      (blob) => {
        if (blob) onPhoto(new File([blob], 'photo.jpg', { type: 'image/jpeg' }));
        else onError('The photo could not be taken. Try again, or choose a photo instead.');
      },
      'image/jpeg',
      0.92,
    );
  };

  return (
    <div className="space-y-4">
      <video
        ref={videoRef}
        muted
        playsInline
        onLoadedData={() => setReady(true)}
        aria-label="Camera"
        className="w-full aspect-video rounded-xl bg-night object-contain"
      />
      <p className="text-xs text-muted">Fill the frame with the page and hold it still.</p>
      <div className="flex justify-between gap-3">
        <button type="button" onClick={onCancel} className={btnSecondaryCls}>
          Back
        </button>
        <button type="button" onClick={shoot} disabled={!ready} className={btnPrimaryCls}>
          <Camera className="w-3.5 h-3.5" />
          <span>{ready ? 'Take photo' : 'Starting camera…'}</span>
        </button>
      </div>
    </div>
  );
}
