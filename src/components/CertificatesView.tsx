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
import {
  filterUniqueBatch,
  findDuplicateCertificate,
  isSameCertificate,
  planCertificateDedupe,
} from '../lib/dedupe';
import {
  compareCertificates,
  formatEstimatedHours,
  parseCertificateCost,
  parseCertificateLength,
  type CertSortOption,
  type LengthBucket,
  type PriceBucket,
} from '../lib/filters';
import { formatRelativeDue, formatShortDate } from '../lib/dates';
import type {
  CertificateGoal,
  CertificateStatus,
  ParsedCertificateItem,
} from '../types';
import { ImageTranscribePicker } from './ImageTranscribePicker';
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
  onRemoveDuplicates,
}: {
  certificates: CertificateGoal[];
  onCreate: () => void;
  onEdit: (cert: CertificateGoal) => void;
  onDelete: (cert: CertificateGoal) => void;
  onLogStudy: (cert: CertificateGoal, progressDelta: number, hoursDelta: number) => void;
  onToggleEarned: (cert: CertificateGoal) => void;
  onBatchAdd: (items: ParsedCertificateItem[]) => Promise<void>;
  onRemoveDuplicates: (ids: string[]) => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | CertificateStatus>('all');
  const [providerFilter, setProviderFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [priceFilter, setPriceFilter] = useState<PriceBucket>('all');
  const [lengthFilter, setLengthFilter] = useState<LengthBucket>('all');
  const [sortBy, setSortBy] = useState<CertSortOption>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'cards'>('list');

  // Duplicate cleanup state
  const [dedupeOpen, setDedupeOpen] = useState(false);
  const [deduping, setDeduping] = useState(false);

  // Paste & Import drawer state
  const [importOpen, setImportOpen] = useState(false);
  const [importMode, setImportMode] = useState<'text' | 'image'>('text');
  const [rawText, setRawText] = useState('');
  const [parsing, setParsing] = useState(false);
  const [parseError, setParseError] = useState('');
  const [parsedItems, setParsedItems] = useState<ParsedCertificateItem[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<Set<number>>(new Set());
  const [importing, setImporting] = useState(false);

  const dedupePlan = useMemo(
    () => planCertificateDedupe(certificates),
    [certificates],
  );

  const duplicateMatchFlags = useMemo(
    () => parsedItems.map((item) => Boolean(findDuplicateCertificate(item, certificates))),
    [parsedItems, certificates],
  );

  const existingDuplicateCount = useMemo(
    () => duplicateMatchFlags.filter(Boolean).length,
    [duplicateMatchFlags],
  );

  const providerOptions = useMemo(() => {
    const set = new Set<string>();
    for (const c of certificates) {
      if (c.provider?.trim()) set.add(c.provider.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [certificates]);

  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    for (const c of certificates) {
      if (c.category?.trim()) set.add(c.category.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [certificates]);

  const hasActiveFilters =
    statusFilter !== 'all' ||
    providerFilter !== 'all' ||
    categoryFilter !== 'all' ||
    priceFilter !== 'all' ||
    lengthFilter !== 'all' ||
    sortBy !== 'default' ||
    searchQuery.trim().length > 0;

  const clearFilters = () => {
    setStatusFilter('all');
    setProviderFilter('all');
    setCategoryFilter('all');
    setPriceFilter('all');
    setLengthFilter('all');
    setSortBy('default');
    setSearchQuery('');
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return certificates
      .filter((c) => {
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (providerFilter !== 'all' && c.provider.trim() !== providerFilter) return false;
        if (categoryFilter !== 'all' && (c.category || '').trim() !== categoryFilter) return false;
        if (priceFilter !== 'all' && parseCertificateCost(c).bucket !== priceFilter) return false;
        if (lengthFilter !== 'all' && parseCertificateLength(c).bucket !== lengthFilter) return false;
        if (q) {
          const hay = `${c.title} ${c.provider} ${c.category} ${c.costNote} ${c.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => compareCertificates(a, b, sortBy));
  }, [
    certificates,
    statusFilter,
    providerFilter,
    categoryFilter,
    priceFilter,
    lengthFilter,
    sortBy,
    searchQuery,
  ]);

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
      const { unique } = filterUniqueBatch(result.certificates ?? [], [], isSameCertificate);
      if (unique.length === 0) {
        setParseError('No courses or certificates were found in the pasted text.');
        return;
      }
      setParsedItems(unique);
      const nextSelected = new Set<number>();
      unique.forEach((item, i) => {
        if (!findDuplicateCertificate(item, certificates)) {
          nextSelected.add(i);
        }
      });
      setSelectedIdx(nextSelected);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse pasted list.');
    } finally {
      setParsing(false);
    }
  };

  const toggleSelectIdx = (idx: number) => {
    if (duplicateMatchFlags[idx]) return;
    setSelectedIdx((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleConfirmDedupe = async () => {
    if (dedupePlan.duplicateIds.length === 0) return;
    setDeduping(true);
    try {
      await onRemoveDuplicates(dedupePlan.duplicateIds);
      setDedupeOpen(false);
    } finally {
      setDeduping(false);
    }
  };

  const handleImportSelected = async () => {
    const picked = parsedItems.filter((_, i) => selectedIdx.has(i) && !duplicateMatchFlags[i]);
    if (picked.length === 0) return;
    setImporting(true);
    setParseError('');
    try {
      await onBatchAdd(picked);
      setImportOpen(false);
      setImportMode('text');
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
            <span>Import text / file</span>
          </button>
          <button type="button" onClick={onCreate} className={btnPrimaryCls}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add certificate</span>
          </button>
        </div>
      </div>

      {dedupePlan.duplicateIds.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-amber-900">
              <span className="font-semibold">
                {dedupePlan.duplicateIds.length} duplicate certificate
                {dedupePlan.duplicateIds.length === 1 ? '' : 's'} found.
              </span>{' '}
              Cleanup keeps the most complete entry (earned/highest progress/URL/notes).
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDedupeOpen((v) => !v)}
                className="px-3 py-1.5 text-xs font-medium text-amber-900 bg-white border border-amber-300 hover:bg-amber-100 rounded-lg"
              >
                {dedupeOpen ? 'Hide details' : 'Review'}
              </button>
              <button
                type="button"
                onClick={handleConfirmDedupe}
                disabled={deduping}
                className="px-3 py-1.5 text-xs font-medium text-white bg-amber-700 hover:bg-amber-800 disabled:opacity-60 rounded-lg"
              >
                {deduping
                  ? 'Removing...'
                  : `Remove ${dedupePlan.duplicateIds.length} duplicate${dedupePlan.duplicateIds.length === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>
          {dedupeOpen && (
            <div className="pt-2.5 border-t border-dashed border-amber-300 space-y-1.5 text-xs text-amber-900">
              {dedupePlan.duplicateGroups.map((group) => (
                <div key={group.keep.id}>
                  Keeping <span className="font-semibold">{group.keep.title}</span> — removing{' '}
                  {group.remove.length} duplicate{group.remove.length === 1 ? '' : 's'}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {certificates.length === 0 ? (
        <EmptyState
          title="No certificate goals yet"
          description="Paste a list of courses and links to extract a checklist automatically, or add one manually."
          actionLabel="Import from text"
          onAction={() => setImportOpen(true)}
        />
      ) : (
        <>
          <div className="space-y-3">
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

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={providerFilter}
                onChange={(e) => setProviderFilter(e.target.value)}
                aria-label="Filter by company"
                className="px-2.5 py-1.5 text-xs font-medium text-[#1F2937] bg-white border border-[#D8DEE6] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="all">All companies</option>
                {providerOptions.map((prov) => (
                  <option key={prov} value={prov}>
                    {prov}
                  </option>
                ))}
              </select>

              {categoryOptions.length > 0 && (
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter by topic"
                  className="px-2.5 py-1.5 text-xs font-medium text-[#1F2937] bg-white border border-[#D8DEE6] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                >
                  <option value="all">All topics</option>
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={priceFilter}
                onChange={(e) => setPriceFilter(e.target.value as PriceBucket)}
                aria-label="Filter by price"
                className="px-2.5 py-1.5 text-xs font-medium text-[#1F2937] bg-white border border-[#D8DEE6] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="all">All prices</option>
                <option value="free">Free</option>
                <option value="free_prep">Free prep / Paid exam</option>
                <option value="paid">Paid</option>
                <option value="unknown">Price unspecified</option>
              </select>

              <select
                value={lengthFilter}
                onChange={(e) => setLengthFilter(e.target.value as LengthBucket)}
                aria-label="Filter by length"
                className="px-2.5 py-1.5 text-xs font-medium text-[#1F2937] bg-white border border-[#D8DEE6] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="all">All lengths</option>
                <option value="short">Quick (≤ 2h)</option>
                <option value="medium">Medium (2–10h)</option>
                <option value="long">Long (10h+)</option>
                <option value="unknown">Length unspecified</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as CertSortOption)}
                aria-label="Sort certificates"
                className="px-2.5 py-1.5 text-xs font-medium text-[#1F2937] bg-white border border-[#D8DEE6] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="default">Sort: Default</option>
                <option value="provider_asc">Sort: Company (A–Z)</option>
                <option value="title_asc">Sort: Title (A–Z)</option>
                <option value="price_asc">Sort: Price (Low → High)</option>
                <option value="price_desc">Sort: Price (High → Low)</option>
                <option value="length_asc">Sort: Length (Shortest)</option>
                <option value="length_desc">Sort: Length (Longest)</option>
                <option value="progress_desc">Sort: Progress (High → Low)</option>
                <option value="progress_asc">Sort: Progress (Low → High)</option>
                <option value="target_asc">Sort: Target date</option>
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="px-2.5 py-1.5 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
                >
                  Clear filters
                </button>
              )}

              <span className="ml-auto text-xs text-[#6B7280] font-mono tabular-nums">
                {filtered.length} / {certificates.length}
              </span>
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
                    const estLen = formatEstimatedHours(parseCertificateLength(cert).hours);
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
                              {estLen && cert.hoursLogged === 0 && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">~{estLen}</span>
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

      {/* AI Paste & Image Import Drawer */}
      <SlideDrawer
        open={importOpen}
        onClose={() => setImportOpen(false)}
        title="Import certificates"
        subtitle="Paste notes or upload screenshots and PDFs — Gemini transcribes them and extracts a clean checklist."
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <SegmentedTabs
              value={importMode}
              onChange={setImportMode}
              options={[
                { value: 'text', label: 'Paste text' },
                { value: 'image', label: 'Image or PDF' },
              ]}
            />
          </div>

          {importMode === 'image' && (
            <div className="space-y-2">
              <ImageTranscribePicker
                mode="list"
                compact
                maxFiles={5}
                autoClearOnSuccess
                onTranscribed={(text) => {
                  setRawText((prev) => (prev.trim() ? `${prev.trim()}\n\n${text}` : text));
                  setImportMode('text');
                  setParseError('');
                }}
              />
              <p className="text-[11px] text-[#6B7280]">
                Only the extracted text is kept — uploaded images and PDFs are discarded immediately and never saved.
              </p>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#374151] mb-1.5">
              {rawText.trim() ? 'Text ready to extract (editable)' : 'Paste your list or notes'}
            </label>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste bullet points, markdown links, or upload an image/PDF to transcribe..."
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
                  {selectedIdx.size} new selected
                  {existingDuplicateCount > 0 && (
                    <span className="font-normal text-[#6B7280]">
                      {' '}· {existingDuplicateCount} already in list
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const selectableCount = parsedItems.length - existingDuplicateCount;
                    setSelectedIdx((prev) => {
                      if (selectableCount <= 0 || prev.size === selectableCount) return new Set();
                      const next = new Set<number>();
                      parsedItems.forEach((_, i) => {
                        if (!duplicateMatchFlags[i]) next.add(i);
                      });
                      return next;
                    });
                  }}
                  className="text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF]"
                >
                  {selectedIdx.size === parsedItems.length - existingDuplicateCount &&
                  selectedIdx.size > 0
                    ? 'Clear all'
                    : 'Select all new'}
                </button>
              </div>

              <div className="border border-[#E2E6EC] rounded-xl divide-y divide-[#F0F2F5] max-h-[380px] overflow-y-auto stitch-scroll">
                {parsedItems.map((item, idx) => {
                  const isDup = duplicateMatchFlags[idx];
                  const isSelected = !isDup && selectedIdx.has(idx);
                  const href = safeHref(item.url);
                  return (
                    <div
                      key={`${item.title}_${idx}`}
                      className={`p-3.5 flex items-start gap-3 ${
                        isDup ? 'bg-[#FAFBFC] opacity-70' : 'hover:bg-[#FAFBFC]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSelectIdx(idx)}
                        disabled={isDup}
                        aria-label={isDup ? `${item.title} already exists` : `Select ${item.title}`}
                        className={`mt-1.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          isDup
                            ? 'bg-[#E5E7EB] border-[#D1D5DB] text-[#6B7280] cursor-not-allowed'
                            : isSelected
                              ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                              : 'bg-white border-[#CBD2DC]'
                        }`}
                      >
                        {(isSelected || isDup) && <Check className="w-3 h-3" />}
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
                            {isDup && (
                              <span className="ml-2 text-[11px] font-normal text-[#6B7280]">
                                Already added
                              </span>
                            )}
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
