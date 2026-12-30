import React from 'react';
import { X } from 'lucide-react';

export function Panel({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`bg-white border border-[#E2E6EC] rounded-xl ${className}`}
    >
      {children}
    </div>
  );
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
    <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-dashed border-[#D6DCE5]">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold text-[#111827] tracking-[-0.01em] truncate">
          {title}
        </h2>
        {meta && (
          <p className="text-xs text-[#6B7280] mt-0.5 truncate">{meta}</p>
        )}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function ProgressBar({
  value,
  tone = 'accent',
  height = 'h-1.5',
}: {
  value: number;
  tone?: 'accent' | 'emerald' | 'amber' | 'rose' | 'slate';
  height?: string;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  const fill =
    tone === 'emerald'
      ? 'bg-emerald-600'
      : tone === 'amber'
        ? 'bg-amber-600'
        : tone === 'rose'
          ? 'bg-rose-600'
          : tone === 'slate'
            ? 'bg-slate-600'
            : 'bg-[#1D4ED8]';
  return (
    <div className={`w-full ${height} bg-[#EEF1F5] rounded-full overflow-hidden`}>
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
    <div className="inline-flex items-center gap-0.5 p-1 bg-[#EEF1F5] rounded-lg overflow-x-auto max-w-full">
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              active
                ? 'bg-white text-[#111827] border border-[#E2E6EC]'
                : 'text-[#525B6B] hover:text-[#111827] border border-transparent'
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
    <div className="px-6 py-12 text-center border border-dashed border-[#D1D8E2] rounded-xl bg-[#FAFBFC]">
      <h3 className="text-[15px] font-semibold text-[#111827]">{title}</h3>
      <p className="mt-1.5 text-sm text-[#525B6B] max-w-md mx-auto">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap"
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
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="fixed inset-0 bg-[#111827]/25 backdrop-blur-[1px]"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg h-full bg-white border-l border-[#E2E6EC] flex flex-col">
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-dashed border-[#D6DCE5]">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-[#111827] truncate">{title}</h2>
            {subtitle && (
              <p className="text-xs text-[#6B7280] mt-0.5 truncate">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="p-2 text-[#6B7280] hover:text-[#111827] hover:bg-[#F0F2F5] rounded-lg transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto stitch-scroll px-6 py-5">{children}</div>
      </div>
    </div>
  );
}

export function FieldLabel({ children }: { children: React.ReactNode }) {
  return (
    <label className="block text-xs font-medium text-[#374151] mb-1.5">
      {children}
    </label>
  );
}

export const inputCls =
  'w-full px-3 py-2 text-sm text-[#111827] bg-white border border-[#D8DEE6] rounded-lg focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 focus:outline-none transition-colors placeholder:text-[#9CA3AF]';

export const btnPrimaryCls =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed';

export const btnSecondaryCls =
  'inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#1F2937] bg-white border border-[#D8DEE6] hover:bg-[#F5F6F8] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 disabled:cursor-not-allowed';
