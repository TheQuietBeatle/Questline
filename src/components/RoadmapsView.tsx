import { useMemo, useState } from 'react';
import { ArrowLeft, Check, ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  roadmapCounts,
  stagesOf,
  useMyRoadmaps,
  type MyRoadmap,
  type TopicStatus,
} from '../lib/roadmapProgress';
import { parseRoadmap, stageKeys, type RoadmapStage, type RoadmapTopic } from '../lib/roadmapText';
import { ImageTranscribePicker } from './ImageTranscribePicker';
import {
  EmptyState,
  FieldLabel,
  ProgressBar,
  SlideDrawer,
  btnPrimaryCls,
  btnSecondaryCls,
  inputCls,
} from './StitchUi';

const ROW = 52; // Height of one topic row in the chart, in pixels.

const host = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');

const STATUS: Array<{ value: TopicStatus; label: string; swatch: string }> = [
  { value: 'done', label: 'Done', swatch: 'bg-done-fill' },
  { value: 'learning', label: 'Learning', swatch: 'bg-thread' },
  { value: 'skip', label: 'Skip', swatch: 'bg-seam' },
];

export function RoadmapsView({ onNotice }: { onNotice: (message: string) => void }) {
  const { roadmaps, failed, save, remove } = useMyRoadmaps(onNotice);
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<MyRoadmap | 'new' | null>(null);
  const roadmap = roadmaps?.find((r) => r.id === openId);

  const open = (id: string | null) => {
    setOpenId(id);
    window.scrollTo({ top: 0 });
  };

  const editor = (
    <RoadmapEditor
      key={editing === 'new' ? 'new' : (editing?.id ?? 'closed')}
      open={editing !== null}
      roadmap={editing === 'new' ? null : editing}
      onClose={() => setEditing(null)}
      onSave={async (title, text) => {
        const base: MyRoadmap =
          editing && editing !== 'new'
            ? editing
            : { id: `r${Date.now().toString(36)}`, title, text, progress: {} };
        if (!(await save({ ...base, title, text }))) return;
        setEditing(null);
        open(base.id);
      }}
    />
  );

  if (roadmap) {
    return (
      <>
        <RoadmapPage
          key={roadmap.id}
          roadmap={roadmap}
          onBack={() => open(null)}
          onEdit={() => setEditing(roadmap)}
          onDelete={async () => {
            if (await remove(roadmap.id)) open(null);
          }}
          onStatus={(keys, status) => {
            const progress = { ...roadmap.progress };
            for (const key of keys) {
              if (status) progress[key] = status;
              else delete progress[key];
            }
            void save({ ...roadmap, progress });
          }}
        />
        {editor}
      </>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Roadmaps</h1>
          <p className="text-sm text-muted mt-1">
            Paste any list of steps and links, and follow it as a chart.
          </p>
        </div>
        {roadmaps && roadmaps.length > 0 && (
          <button type="button" onClick={() => setEditing('new')} className={btnPrimaryCls}>
            <Plus className="w-3.5 h-3.5" />
            <span>Paste a roadmap</span>
          </button>
        )}
      </div>
      {failed && (
        <p role="alert" className="text-sm text-danger">
          Your roadmaps couldn't be loaded. Close Questline and open it again.
        </p>
      )}
      {roadmaps?.length === 0 && (
        <EmptyState
          title="No roadmaps yet"
          description="Paste one from a website, a PDF, a chat or your own notes."
          actionLabel="Paste a roadmap"
          onAction={() => setEditing('new')}
        />
      )}
      {roadmaps && roadmaps.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {roadmaps.map((r) => {
            const stages = stagesOf(r);
            const { done, total, percent } = roadmapCounts(stages, r.progress);
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => open(r.id)}
                className="flex flex-col text-left p-5 rounded-xl bg-surface border border-line hover:border-accent transition-colors"
              >
                <span className="text-base font-semibold text-ink">{r.title}</span>
                <span className="mt-1 mb-5 text-sm text-muted">
                  {stages.length} step{stages.length === 1 ? '' : 's'}
                </span>
                <span className="mt-auto flex items-center gap-3 w-full">
                  <ProgressBar
                    value={percent}
                    tone={percent === 100 ? 'emerald' : 'accent'}
                    label={`${r.title} progress`}
                  />
                  <span className="text-xs text-muted tabular-nums shrink-0">
                    {done}/{total}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
      {editor}
    </div>
  );
}

function RoadmapEditor({
  open,
  roadmap,
  onClose,
  onSave,
}: {
  open: boolean;
  roadmap: MyRoadmap | null;
  onClose: () => void;
  onSave: (title: string, text: string) => Promise<void>;
}) {
  const [title, setTitle] = useState(roadmap?.title ?? '');
  const [text, setText] = useState(roadmap?.text ?? '');
  const [saving, setSaving] = useState(false);
  const parsed = useMemo(() => parseRoadmap(text), [text]);
  const topics = parsed.stages.reduce((n, s) => n + s.topics.length, 0);
  const links = parsed.stages.reduce(
    (n, s) => n + s.links.length + s.topics.reduce((m, t) => m + t.links.length, 0),
    0,
  );
  const name = title.trim() || parsed.title || 'My roadmap';

  return (
    <SlideDrawer
      open={open}
      onClose={onClose}
      title={roadmap ? 'Edit roadmap' : 'Paste a roadmap'}
      subtitle="Headings become steps, the lines under them become topics, and links stay clickable."
    >
      <div className="space-y-5">
        <div>
          <FieldLabel>Roadmap text</FieldLabel>
          <textarea
            value={text}
            aria-label="Roadmap text"
            rows={12}
            maxLength={60000}
            autoFocus
            onChange={(e) => setText(e.target.value)}
            placeholder={
              'Web basics\n- HTML https://developer.mozilla.org\n- CSS\n\nReact\n- Components\n- State'
            }
            className={`${inputCls} leading-relaxed`}
          />
        </div>
        <details className="group">
          <summary className="text-sm font-medium text-accent cursor-pointer">
            Use a PDF or picture instead
          </summary>
          <div className="mt-3">
            <ImageTranscribePicker
              compact
              maxFiles={3}
              autoClearOnSuccess
              onTranscribed={(found) =>
                setText((now) => (now.trim() ? `${now.trimEnd()}\n\n${found}` : found))
              }
            />
          </div>
        </details>
        <div>
          <FieldLabel>Name</FieldLabel>
          <input
            value={title}
            aria-label="Roadmap name"
            maxLength={100}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={parsed.title || 'My roadmap'}
            className={inputCls}
          />
        </div>
        {parsed.stages.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-ink">
              {parsed.stages.length} step{parsed.stages.length === 1 ? '' : 's'}, {topics} topic
              {topics === 1 ? '' : 's'}, {links} link{links === 1 ? '' : 's'}
            </h3>
            <ol className="mt-2 divide-y divide-line border-y border-line">
              {parsed.stages.map((s, i) => (
                <li key={i} className="py-2 text-sm">
                  <span className="font-medium text-ink">{s.title}</span>
                  {s.topics.length > 0 && (
                    <span className="block text-xs text-muted mt-0.5">
                      {s.topics.map((t) => t.title).join(', ')}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </div>
        )}
        <div className="sticky -bottom-5 -mx-6 px-6 py-4 flex justify-end gap-3 bg-surface border-t border-line">
          <button type="button" onClick={onClose} className={btnSecondaryCls}>
            Cancel
          </button>
          <button
            type="button"
            disabled={saving || !parsed.stages.length}
            onClick={() => {
              setSaving(true);
              void onSave(name, text).finally(() => setSaving(false));
            }}
            className={btnPrimaryCls}
          >
            {saving ? 'Saving…' : roadmap ? 'Save changes' : 'Make the chart'}
          </button>
        </div>
      </div>
    </SlideDrawer>
  );
}

function LinkCard({ title, url }: { title: string; url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="flex items-start justify-between gap-3 p-4 rounded-xl bg-surface border border-line hover:border-accent transition-colors"
    >
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">{title}</span>
        <span className="block mt-1 text-xs text-muted truncate">{host(url)}</span>
      </span>
      <ExternalLink className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
    </a>
  );
}

function RoadmapPage({
  roadmap,
  onBack,
  onEdit,
  onDelete,
  onStatus,
}: {
  roadmap: MyRoadmap;
  onBack: () => void;
  onEdit: () => void;
  onDelete: () => Promise<void>;
  onStatus: (keys: string[], status: TopicStatus | null) => void;
}) {
  const stages = useMemo(() => parseRoadmap(roadmap.text).stages, [roadmap.text]);
  const [picked, setPicked] = useState<{ stage: number; topic: number | null } | null>(null);
  const [confirming, setConfirming] = useState(false);
  const { progress } = roadmap;
  const { done, total, learning, percent } = roadmapCounts(stages, progress);

  const stage = picked ? stages[picked.stage] : undefined;
  const topic = picked?.topic != null ? stage?.topics[picked.topic] : undefined;
  const allKeys = stage ? stageKeys(stage) : [];
  const keys = picked?.topic != null ? [allKeys[picked.topic]] : allKeys;
  const current = keys.every((k) => progress[k] === progress[keys[0]])
    ? progress[keys[0]]
    : undefined;
  const links = topic
    ? topic.links.length
      ? topic.links
      : (stage?.links ?? [])
    : [...(stage?.links ?? []), ...(stage?.topics.flatMap((t) => t.links) ?? [])];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className={btnSecondaryCls}>
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>All roadmaps</span>
        </button>
        <div className="flex items-center gap-2.5">
          {confirming ? (
            <>
              <span className="text-sm text-ink">Delete this roadmap and its progress?</span>
              <button type="button" onClick={() => setConfirming(false)} className={btnSecondaryCls}>
                Keep it
              </button>
              <button
                type="button"
                onClick={() => void onDelete()}
                className={`${btnSecondaryCls} text-danger`}
              >
                Delete
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={onEdit} className={btnSecondaryCls}>
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button type="button" onClick={() => setConfirming(true)} className={btnSecondaryCls}>
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-6">
        <h1 className="page-title max-w-xl">{roadmap.title}</h1>
        <div className="w-full sm:w-72">
          <div className="flex justify-between text-sm mb-2">
            <span className="font-semibold text-ink">{percent}% done</span>
            <span className="text-muted tabular-nums">
              {done} of {total}
              {learning > 0 ? `, ${learning} in progress` : ''}
            </span>
          </div>
          <ProgressBar
            value={percent}
            height="h-2"
            tone={percent === 100 ? 'emerald' : 'accent'}
            label={`${roadmap.title} progress`}
          />
          <div className="mt-3 flex gap-4 text-xs text-muted">
            {STATUS.map((s) => (
              <span key={s.value} className="inline-flex items-center gap-1.5">
                <span className={`w-2.5 h-2.5 rounded-sm ${s.swatch}`} aria-hidden="true" />
                {s.label}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto stitch-scroll">
        <ol className="relative min-w-[760px] py-2" aria-label={`${roadmap.title} path`}>
          <span
            className="stitch-y absolute left-1/2 -translate-x-1/2 top-6 bottom-16 text-accent"
            aria-hidden="true"
          />
          {stages.map((s, i) => (
            <StageRow
              key={i}
              stage={s}
              number={i + 1}
              flip={i % 2 === 1}
              statuses={stageKeys(s).map((k) => progress[k])}
              onPick={(t) => setPicked({ stage: i, topic: t })}
            />
          ))}
        </ol>
      </div>

      <SlideDrawer
        open={Boolean(stage)}
        onClose={() => setPicked(null)}
        title={topic?.title ?? stage?.title ?? ''}
        subtitle={topic ? stage?.title : undefined}
      >
        {stage && (
          <div className="space-y-6">
            {!topic &&
              stage.notes.map((note) => (
                <p key={note} className="text-sm text-body">
                  {note}
                </p>
              ))}
            <div>
              <h3 className="text-sm font-semibold text-ink mb-2">
                {keys.length > 1 ? 'Mark every topic in this step' : 'Where are you with it?'}
              </h3>
              <div className="flex flex-wrap gap-2">
                {STATUS.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    aria-pressed={current === s.value}
                    onClick={() => onStatus(keys, current === s.value ? null : s.value)}
                    className={`inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium transition-colors ${
                      current === s.value
                        ? 'border-accent bg-accent-soft text-accent'
                        : 'border-line-strong bg-surface text-body hover:border-accent'
                    }`}
                  >
                    <span className={`w-2.5 h-2.5 rounded-sm ${s.swatch}`} aria-hidden="true" />
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-ink mb-2">Links</h3>
              {links.length > 0 ? (
                <div className="space-y-2.5">
                  {links.map((l, i) => (
                    <LinkCard key={i} title={l.title} url={l.url} />
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted">
                  No links here. Use Edit to paste one next to this line.
                </p>
              )}
            </div>
          </div>
        )}
      </SlideDrawer>
    </div>
  );
}

function StageRow({
  stage,
  number,
  flip,
  statuses,
  onPick,
}: {
  stage: RoadmapStage;
  number: number;
  flip: boolean;
  /** One for each topic, or one for the step itself when it has no topics. */
  statuses: Array<TopicStatus | undefined>;
  onPick: (topic: number | null) => void;
}) {
  // The bigger half swaps sides each step, which keeps the chart balanced.
  const count = stage.topics.length;
  const half = flip ? Math.floor(count / 2) : Math.ceil(count / 2);
  const height = Math.max(half, count - half, 1) * ROW;
  const finished =
    statuses.includes('done') && statuses.every((s) => s === 'done' || s === 'skip');

  const side = (topics: RoadmapTopic[], start: number) => (
    <ul className="flex flex-col justify-center" style={{ height }}>
      {topics.map((t, i) => (
        <li key={i} className="flex items-center" style={{ height: ROW }}>
          <TopicNode
            title={t.title}
            status={statuses[start + i]}
            onPick={() => onPick(start + i)}
          />
        </li>
      ))}
    </ul>
  );

  return (
    <li className="relative grid grid-cols-[minmax(0,1fr)_64px_208px_64px_minmax(0,1fr)] items-center pb-10">
      {side(stage.topics.slice(0, half), 0)}
      <Branches count={half} height={height} side="left" />
      <button
        type="button"
        onClick={() => onPick(null)}
        aria-label={`Step ${number}: ${stage.title}${finished ? ', finished' : ''}`}
        className={`relative z-10 min-h-14 px-4 py-3 rounded-xl text-sm font-bold text-center break-words ring-8 ring-canvas transition-transform hover:scale-[1.03] motion-reduce:transform-none ${
          finished ? 'bg-done-fill text-on-accent' : 'bg-thread text-night'
        }`}
      >
        {stage.title}
      </button>
      <Branches count={count - half} height={height} side="right" />
      {side(stage.topics.slice(half), half)}
    </li>
  );
}

/** Curves from the step in the middle to each of its topics. */
function Branches({
  count,
  height,
  side,
}: {
  count: number;
  height: number;
  side: 'left' | 'right';
}) {
  const from = side === 'left' ? 64 : 0;
  const to = 64 - from;
  const top = (height - count * ROW) / 2;
  return (
    <svg
      width="64"
      height={height}
      viewBox={`0 0 64 ${height}`}
      className="text-accent"
      aria-hidden="true"
    >
      {Array.from({ length: count }, (_, i) => {
        const y = top + ROW * (i + 0.5);
        return (
          <path
            key={i}
            d={`M ${from} ${height / 2} C 32 ${height / 2}, 32 ${y}, ${to} ${y}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeDasharray="6 5"
            strokeLinecap="round"
          />
        );
      })}
    </svg>
  );
}

function TopicNode({
  title,
  status,
  onPick,
}: {
  title: string;
  status: TopicStatus | undefined;
  onPick: () => void;
}) {
  const look =
    status === 'done'
      ? 'bg-done-soft border-done-fill text-done'
      : status === 'learning'
        ? 'bg-warn-soft border-thread text-warn'
        : status === 'skip'
          ? 'bg-raised border-line text-muted line-through'
          : 'bg-surface border-line-strong text-ink hover:border-accent';
  return (
    <button
      type="button"
      onClick={onPick}
      title={title}
      aria-label={`${title}${status ? `, ${STATUS.find((s) => s.value === status)?.label}` : ''}`}
      className={`w-full h-10 px-3 flex items-center justify-center gap-2 rounded-lg border-[1.5px] text-sm font-medium transition-colors ${look}`}
    >
      {status === 'done' && <Check className="w-3.5 h-3.5 shrink-0" strokeWidth={3} />}
      <span className="truncate">{title}</span>
    </button>
  );
}
