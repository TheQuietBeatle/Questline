import React, { useEffect } from 'react';
import { Check, X } from 'lucide-react';
import { Glass, SlidingHighlight } from './Glass';

export function Panel({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={`bg-surface border border-line rounded-xl ${className}`}>{children}</div>;
}

export function PanelHeader({
  title,
  meta,
  action,
}: {
  title: string;
  meta?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-line">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-ink truncate">{title}</h2>
        {meta && <p className="text-xs text-faint mt-0.5 truncate">{meta}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = 'accent',
  height = 'h-1.5',
  label,
}: {
  value: number;
  tone?: 'accent' | 'emerald' | 'amber' | 'rose' | 'slate';
  label?: string;
  height?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const fill =
    tone === 'emerald'
      ? 'bg-done-fill'
      : tone === 'amber'
        ? 'bg-warn-fill'
        : tone === 'rose'
          ? 'bg-danger-fill'
          : tone === 'slate'
            ? 'bg-book'
            : 'bg-accent';
  return (
    <div
      className={`w-full ${height} bg-subtle rounded-full overflow-hidden`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? 'Progress'}
    >
      <div
        className={`${height} ${fill} rounded-full transition-[width] duration-300`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function SegmentedTabs<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (next: T) => void;
}) {
  return (
    <div className="relative inline-flex items-center p-[3px] bg-ink/[0.07] rounded-full overflow-x-auto max-w-full [scrollbar-width:none]">
      <SlidingHighlight
        watch={value}
        className="rounded-full bg-surface shadow-[0_1px_4px_rgb(10_17_32/0.2)]"
      />
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            data-active={active}
            onClick={() => onChange(opt.value)}
            className={`relative px-3.5 py-1.5 text-xs font-medium rounded-full transition-colors whitespace-nowrap shrink-0 ${
              active ? 'text-ink' : 'text-muted hover:text-ink'
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="px-6 py-14 text-center border border-dashed border-seam rounded-xl bg-raised">
      <div
        className="mx-auto mb-5 flex items-center justify-center gap-2 text-seam"
        aria-hidden="true"
      >
        <span className="stitch-x w-12" />
        <span className="needle w-3 h-4" />
        <span className="stitch-x w-12 opacity-50" />
      </div>
      <h3 className="text-lg font-semibold text-ink">{title}</h3>
      <p className="mt-1.5 text-sm text-muted max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-4 py-2 text-xs font-semibold text-on-accent bg-accent hover:bg-accent-hover rounded-full press whitespace-nowrap"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function SlideDrawer({
  open,
  onClose,
  title,
  subtitle,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0 bg-scrim" onClick={onClose} />
      <Glass
        thick
        className="relative z-10 w-full max-w-lg sm:m-3 max-sm:rounded-none rounded-[28px] flex flex-col overflow-hidden animate-drawer"
      >
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-line">
          <div className="min-w-0">
            <h2 className="text-xl font-bold text-ink truncate">{title}</h2>
            {subtitle && <p className="text-xs text-faint mt-1">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-2 text-faint hover:text-ink hover:bg-subtle rounded-lg transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto stitch-scroll px-6 py-5">{children}</div>
      </Glass>
    </div>
  );
}

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return <label className="block text-xs font-medium text-body mb-1.5">{children}</label>;
}

export const inputCls =
  'w-full px-3 py-2 text-sm text-ink bg-surface border border-line-strong rounded-lg focus:border-accent focus:ring-2 focus:ring-accent/20 focus:outline-none transition-colors placeholder:text-faint';

export const btnPrimaryCls =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-on-accent bg-accent hover:bg-accent-hover rounded-full press whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed';

export const btnSecondaryCls =
  'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-body bg-surface border border-line-strong hover:bg-canvas rounded-full press whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed';

export const selectCls =
  'px-2.5 py-1.5 text-xs font-medium text-body bg-surface border border-line-strong hover:border-faint rounded-lg focus:outline-none focus:border-accent focus:ring-2 focus:ring-accent/20';

/** Check-off box used by every list: tasks, certificates and projects. */
export function CheckBox({
  checked,
  onToggle,
  label,
  className = '',
}: {
  checked: boolean;
  onToggle: () => void;
  label: string;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      title={label}
      onClick={onToggle}
      className={`relative w-5 h-5 rounded-md border-[1.5px] flex items-center justify-center shrink-0 transition-colors after:absolute after:-inset-2.5 ${
        checked
          ? 'bg-done-fill border-done-fill text-on-accent'
          : 'bg-surface border-line-strong hover:border-accent'
      } ${className}`}
    >
      {checked && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
    </button>
  );
}

const STATUS_TONES = {
  neutral: 'bg-subtle text-body',
  accent: 'bg-accent-soft text-accent',
  done: 'bg-done-soft text-done',
  warn: 'bg-warn-soft text-warn',
  danger: 'bg-danger-soft text-danger',
} as const;

export type BadgeTone = keyof typeof STATUS_TONES;

export function Badge({
  tone = 'neutral',
  children,
}: {
  tone?: BadgeTone;
  children: React.ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-md text-2xs font-semibold whitespace-nowrap ${STATUS_TONES[tone]}`}
    >
      {children}
    </span>
  );
}
