import { useMemo, useState } from 'react';
import {
  Check,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { parseCertificatesFromText } from '../lib/aiClient';
import { formatRelativeDue, formatShortDate } from '../lib/dates';
import type {
  CertificateGoal,
  CertificateStatus,
  ParsedCertificateItem,
} from '../types';
import { ProviderLogo } from './ProviderLogo';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  EmptyState,
  inputCls,
  Panel,
  ProgressBar,
  SegmentedTabs,
  SlideDrawer,
} from './StitchUi';

const STATUS_LABELS: Record<'all' | CertificateStatus, string> = {
  all: 'All',
  wishlist: 'Wishlist',
  studying: 'Studying',
  scheduled: 'Scheduled',
  earned: 'Earned',
};

function safeHref(url: string | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  return trimmed.startsWith('https://') ? trimmed : '';
}

export function CertificatesView({
  certificates,
  onCreate,
  onEdit,
  onDelete,
  onLogStudy,
  onToggleEarned,
  onBatchAdd,
}: {
  certificates: CertificateGoal[];
  onCreate: () => void;
  onEdit: (cert: CertificateGoal) => void;
  onDelete: (cert: CertificateGoal) => void;
  onLogStudy: (cert: CertificateGoal, progressDelta: number, hoursDelta: number) => void;
  onToggleEarned: (cert: CertificateGoal) => void;
  onBatchAdd: (items: ParsedCertificateItem[]) => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | CertificateStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'cards'>('list');

  // Paste & Import drawer state
  const [importOpen, setImportOpen] = useState(false);
  const [rawText, setRawText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState('');
  const [parsedItems, setParsedItems] = useState<ParsedCertificateItem[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<Set<number>>(new Set());
  const [importing, setImporting] = useState(false);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return certificates.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (q) {
        const hay = `${c.title} ${c.provider} ${c.category} ${c.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [certificates, statusFilter, searchQuery]);

  const totalHours = useMemo(
    () => Math.round(certificates.reduce((s, c) => s + c.hoursLogged, 0) * 10) / 10,
    [certificates],
  );

  const earnedCount = useMemo(
    () => certificates.filter((c) => c.status === 'earned').length,
    [certificates],
  );

  const handleExtract = async () => {
    const text = rawText.trim();
    if (!text) return;
    setParsing(true);
    setParseError('');
    setParsedItems([]);
    setSelectedIdx(new Set());
    try {
      const result = await parseCertificatesFromText(text);
      const list = result.certificates ?? [];
      if (list.length === 0) {
        setParseError('No courses or certificates were found in the pasted text.');
        return;
      }
      setParsedItems(list);
      setSelectedIdx(new Set(list.map((_, i) => i)));
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse pasted list.');
    } finally {
      setParsing(false);
    }
  };

  const toggleSelectIdx = (idx: number) => {
    setSelectedIdx((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleImportSelected = async () => {
    const picked = parsedItems.filter((_, i) => selectedIdx.has(i));
    if (picked.length === 0) return;
    setImporting(true);
    setParseError('');
    try {
      await onBatchAdd(picked);
      setImportOpen(false);
      setRawText('');
      setParsedItems([]);
      setSelectedIdx(new Set());
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to save selected certificates.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827] tracking-[-0.02em]">
            Certificates &amp; Courses
          </h1>
          <p className="text-sm text-[#525B6B] mt-1 tabular-nums">
            {earnedCount} / {certificates.length} checked off · {totalHours} study hours logged
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setParseError('');
              setImportOpen(true);
            }}
            className={btnSecondaryCls}
          >
            <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8]" />
            <span>Import from text</span>
          </button>
          <button type="button" onClick={onCreate} className={btnPrimaryCls}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add certificate</span>
          </button>
        </div>
      </div>

      {certificates.length === 0 ? (
        <EmptyState
          title="No certificate goals yet"
          description="Paste a list of courses and links to extract a checklist automatically, or add one manually."
          actionLabel="Import from text"
          onAction={() => setImportOpen(true)}
        />
      ) : (
        <>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <SegmentedTabs
              value={statusFilter}
              onChange={setStatusFilter}
              options={(Object.keys(STATUS_LABELS) as Array<'all' | CertificateStatus>).map((k) => ({
                value: k,
                label: STATUS_LABELS[k],
              }))}
            />
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search certs..."
                  className={`${inputCls} pl-8 py-1.5 text-xs w-44 sm:w-52`}
                />
              </div>
              <SegmentedTabs
                value={viewMode}
                onChange={setViewMode}
                options={[
                  { value: 'list', label: 'Checklist' },
                  { value: 'cards', label: 'Cards' },
                ]}
              />
            </div>
          </div>

          {viewMode === 'list' ? (
            <Panel className="overflow-hidden">
              <div className="divide-y divide-[#F0F2F5]">
                {filtered.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#6B7280]">
                    No certificates match your filters.
                  </div>
                ) : (
                  filtered.map((cert) => {
                    const checked = cert.status === 'earned';
                    const href = safeHref(cert.url);
                    return (
                      <div
                        key={cert.id}
                        className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAFBFC] transition-colors"
                      >
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => onToggleEarned(cert)}
                            aria-label={
                              checked
                                ? `Mark ${cert.title} not completed`
                                : `Check off ${cert.title} as earned`
                            }
                            title={checked ? 'Mark incomplete' : 'Check off as done'}
                            className={`mt-2 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-white border-[#CBD2DC] hover:border-[#1D4ED8]'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </button>

                          <ProviderLogo
                            provider={cert.provider}
                            title={cert.title}
                            url={cert.url}
                          />

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                              <span
                                className={`text-[14px] font-semibold ${
                                  checked
                                    ? 'line-through text-[#9CA3AF]'
                                    : 'text-[#111827]'
                                }`}
                              >
                                {cert.title}
                              </span>
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B7280]">
                              <span>{cert.provider}</span>
                              {cert.category && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{cert.category}</span>
                                </>
                              )}
                              {cert.costNote && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{cert.costNote}</span>
                                </>
                              )}
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {checked ? 'Earned' : `${cert.progress}%`}
                                {cert.hoursLogged > 0 ? ` · ${cert.hoursLogged}h` : ''}
                              </span>
                              {cert.targetDate && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">
                                    Target {formatShortDate(cert.targetDate)}
                                  </span>
                                </>
                              )}
                            </div>
                            {cert.notes && (
                              <p className="mt-1 text-xs text-[#525B6B] line-clamp-2">
                                {cert.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 pl-8 sm:pl-0">
                          {href ? (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] rounded-lg transition-colors whitespace-nowrap"
                            >
                              <span>Open link</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-[11px] text-[#9CA3AF] px-2">No link</span>
                          )}
                          {!checked && (
                            <button
                              type="button"
                              onClick={() => onLogStudy(cert, 10, 1)}
                              title="Log 1 hour and +10% progress"
                              className="px-2.5 py-1.5 text-[11px] font-mono text-[#374151] bg-white border border-[#D8DEE6] hover:bg-[#F5F6F8] rounded-lg whitespace-nowrap"
                            >
                              +1h
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEdit(cert)}
                            aria-label={`Edit ${cert.title}`}
                            className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F0F2F5] rounded-md"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(cert)}
                            aria-label={`Delete ${cert.title}`}
                            className="p-1.5 text-[#6B7280] hover:text-rose-700 hover:bg-rose-50 rounded-md"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Panel>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.length === 0 ? (
                <Panel className="md:col-span-2 p-8 text-center text-xs text-[#6B7280]">
                  No certificates match this filter.
                </Panel>
              ) : (
                filtered.map((cert) => {
                  const checked = cert.status === 'earned';
                  const href = safeHref(cert.url);
                  return (
                    <Panel key={cert.id} className="p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() => onToggleEarned(cert)}
                              aria-label={checked ? `Uncheck ${cert.title}` : `Check ${cert.title}`}
                              className={`mt-2 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                checked
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'bg-white border-[#CBD2DC] hover:border-[#1D4ED8]'
                              }`}
                            >
                              {checked && <Check className="w-3.5 h-3.5" />}
                            </button>
                            <ProviderLogo
                              provider={cert.provider}
                              title={cert.title}
                              url={cert.url}
                            />
                            <div className="min-w-0">
                              <div className="text-xs text-[#6B7280]">
                                {cert.provider}
                                {cert.category ? ` · ${cert.category}` : ''} · {STATUS_LABELS[cert.status]}
                              </div>
                              <h3
                                className={`text-base font-semibold mt-1 ${
                                  checked ? 'line-through text-[#9CA3AF]' : 'text-[#111827]'
                                }`}
                              >
                                {cert.title}
                              </h3>
                              <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-[#525B6B]">
                                <span className="font-mono tabular-nums">{cert.hoursLogged} hrs</span>
                                {cert.costNote && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span>{cert.costNote}</span>
                                  </>
                                )}
                                {cert.targetDate && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="font-mono tabular-nums">
                                      Target {formatShortDate(cert.targetDate)} ({formatRelativeDue(cert.targetDate)})
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onEdit(cert)}
                              aria-label={`Edit ${cert.title}`}
                              className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F0F2F5] rounded-md"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(cert)}
                              aria-label={`Delete ${cert.title}`}
                              className="p-1.5 text-[#6B7280] hover:text-rose-700 hover:bg-rose-50 rounded-md"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        {cert.notes && (
                          <p className="mt-3 text-xs text-[#525B6B] leading-relaxed">{cert.notes}</p>
                        )}
                      </div>

                      <div className="mt-5 pt-4 border-t border-dashed border-[#D6DCE5]">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-[#374151]">Readiness progress</span>
                          <span className="font-mono tabular-nums text-[#111827]">{cert.progress}%</span>
                        </div>
                        <ProgressBar
                          value={cert.progress}
                          tone={checked || cert.status === 'scheduled' ? 'emerald' : 'accent'}
                        />
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            {!checked && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => onLogStudy(cert, 5, 1)}
                                  className="px-2.5 py-1 text-xs font-mono border border-[#D8DEE6] rounded-md hover:bg-[#F5F6F8] text-[#1F2937]"
                                >
                                  +1h / +5%
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onLogStudy(cert, 10, 2)}
                                  className="px-2.5 py-1 text-xs font-mono border border-[#D8DEE6] rounded-md hover:bg-[#F5F6F8] text-[#1F2937]"
                                >
                                  +2h / +10%
                                </button>
                              </>
                            )}
                          </div>
                          {href && (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
                            >
                              <span>Open link</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    </Panel>
                  );
                })
              )}
            </div>
          )}
        </>
      )}

      {/* AI Paste & Import Drawer */}
      <SlideDrawer
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import certificates from text"
        subtitle="Paste notes, markdown, or links and Gemini will extract a clean checklist with links."
      >
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1.5">
              Paste your list or notes
            </label>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste bullet points, markdown links, or course summaries here..."
              className={`${inputCls} min-h-[160px] text-xs leading-relaxed font-mono`}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#6B7280]">
              Only keeps real https:// links found in your text.
            </span>
            <button
              type="button"
              onClick={handleExtract}
              disabled={parsing || !rawText.trim()}
              className={btnPrimaryCls}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{parsing ? 'Extracting...' : 'Extract list'}</span>
            </button>
          </div>

          {parseError && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {parseError}
            </p>
          )}

          {parsedItems.length > 0 && (
            <div className="pt-4 border-t border-dashed border-[#D6DCE5] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#111827] tabular-nums">
                  {selectedIdx.size} of {parsedItems.length} selected
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedIdx((prev) =>
                      prev.size === parsedItems.length
                        ? new Set()
                        : new Set(parsedItems.map((_, i) => i)),
                    )
                  }
                  className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
                >
                  {selectedIdx.size === parsedItems.length ? 'Clear all' : 'Select all'}
                </button>
              </div>

              <div className="border border-[#E2E6EC] rounded-xl divide-y divide-[#F0F2F5] max-h-[380px] overflow-y-auto stitch-scroll">
                {parsedItems.map((item, idx) => {
                  const isSelected = selectedIdx.has(idx);
                  const href = safeHref(item.url);
                  return (
                    <div
                      key={`${item.title}_${idx}`}
                      className="p-3.5 flex items-start gap-3 hover:bg-[#FAFBFC]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleSelectIdx(idx)}
                        aria-label={`Select ${item.title}`}
                        className={`mt-1.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                            : 'bg-white border-[#CBD2DC]'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3" />}
                      </button>
                      <ProviderLogo
                        provider={item.provider}
                        title={item.title}
                        url={item.url}
                        size="sm"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-[#111827]">
                            {item.title}
                          </span>
                          {href && (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1D4ED8] hover:text-[#1E40AF] shrink-0"
                            >
                              <span>Link</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <div className="text-[11px] text-[#6B7280] mt-0.5">
                          {[item.provider, item.category, item.costNote]
                            .filter(Boolean)
                            .join(' · ')}
                        </div>
                        {item.notes && (
                          <p className="text-[11px] text-[#525B6B] mt-1">{item.notes}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className={btnSecondaryCls}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleImportSelected}
                  disabled={importing || selectedIdx.size === 0}
                  className={btnPrimaryCls}
                >
                  {importing
                    ? 'Saving...'
                    : `Add ${selectedIdx.size} certificate${selectedIdx.size === 1 ? '' : 's'}`}
                </button>
              </div>
            </div>
          )}
        </div>
      </SlideDrawer>
    </div>
  );
}
