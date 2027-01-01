import { useMemo, useState } from 'react';
import {
  Check,
  Code2,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { parseProjectsFromText } from '../lib/aiClient';
import {
  filterUniqueBatch,
  findDuplicateProject,
  isSameProject,
  planProjectDedupe,
} from '../lib/dedupe';
import { compareProjects, type ProjectSortOption } from '../lib/filters';
import type {
  ParsedProjectItem,
  ProjectDifficulty,
  ProjectIdea,
  ProjectStatus,
} from '../types';
import { ImageTranscribePicker } from './ImageTranscribePicker';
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

const STATUS_LABELS: Record<'all' | ProjectStatus, string> = {
  all: 'All',
  idea: 'Ideas',
  building: 'Building',
  built: 'Built',
};

const DIFFICULTY_LABELS: Record<ProjectDifficulty, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
};

function safeHref(url: string | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  return trimmed.startsWith('https://') ? trimmed : '';
}

export function ProjectsView({
  projects,
  onCreate,
  onEdit,
  onDelete,
  onToggleBuilt,
  onBumpProgress,
  onBatchAdd,
  onRemoveDuplicates,
}: {
  projects: ProjectIdea[];
  onCreate: () => void;
  onEdit: (proj: ProjectIdea) => void;
  onDelete: (proj: ProjectIdea) => void;
  onToggleBuilt: (proj: ProjectIdea) => void;
  onBumpProgress: (proj: ProjectIdea, delta: number) => void;
  onBatchAdd: (items: ParsedProjectItem[]) => Promise<void>;
  onRemoveDuplicates: (ids: string[]) => Promise<void>;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | ProjectStatus>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<'all' | ProjectDifficulty>('all');
  const [linkFilter, setLinkFilter] = useState<'all' | 'has_link' | 'no_link'>('all');
  const [sortBy, setSortBy] = useState<ProjectSortOption>('default');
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
  const [parsedItems, setParsedItems] = useState<ParsedProjectItem[]>([]);
  const [selectedIdx, setSelectedIdx] = useState<Set<number>>(new Set());
  const [importing, setImporting] = useState(false);

  const dedupePlan = useMemo(() => planProjectDedupe(projects), [projects]);

  const duplicateMatchFlags = useMemo(
    () => parsedItems.map((item) => Boolean(findDuplicateProject(item, projects))),
    [parsedItems, projects],
  );

  const existingDuplicateCount = useMemo(
    () => duplicateMatchFlags.filter(Boolean).length,
    [duplicateMatchFlags],
  );

  const categoryOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of projects) {
      if (p.category?.trim()) set.add(p.category.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  const hasActiveFilters =
    statusFilter !== 'all' ||
    categoryFilter !== 'all' ||
    difficultyFilter !== 'all' ||
    linkFilter !== 'all' ||
    sortBy !== 'default' ||
    searchQuery.trim().length > 0;

  const clearFilters = () => {
    setStatusFilter('all');
    setCategoryFilter('all');
    setDifficultyFilter('all');
    setLinkFilter('all');
    setSortBy('default');
    setSearchQuery('');
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects
      .filter((p) => {
        if (statusFilter !== 'all' && p.status !== statusFilter) return false;
        if (categoryFilter !== 'all' && (p.category || '').trim() !== categoryFilter) return false;
        if (difficultyFilter !== 'all' && p.difficulty !== difficultyFilter) return false;
        const hasLink = Boolean(safeHref(p.url));
        if (linkFilter === 'has_link' && !hasLink) return false;
        if (linkFilter === 'no_link' && hasLink) return false;
        if (q) {
          const hay = `${p.title} ${p.category} ${p.stack} ${p.difficulty} ${p.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => compareProjects(a, b, sortBy));
  }, [projects, statusFilter, categoryFilter, difficultyFilter, linkFilter, sortBy, searchQuery]);

  const builtCount = useMemo(
    () => projects.filter((p) => p.status === 'built').length,
    [projects],
  );

  const buildingCount = useMemo(
    () => projects.filter((p) => p.status === 'building').length,
    [projects],
  );

  const handleExtract = async () => {
    const text = rawText.trim();
    if (!text) return;
    setParsing(true);
    setParseError('');
    setParsedItems([]);
    setSelectedIdx(new Set());
    try {
      const result = await parseProjectsFromText(text);
      const { unique } = filterUniqueBatch(result.projects ?? [], [], isSameProject);
      if (unique.length === 0) {
        setParseError('No project ideas were found in the pasted text.');
        return;
      }
      setParsedItems(unique);
      const nextSelected = new Set<number>();
      unique.forEach((item, i) => {
        if (!findDuplicateProject(item, projects)) {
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
      setParseError(err instanceof Error ? err.message : 'Unable to save selected projects.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827] tracking-[-0.02em]">
            Projects to Build
          </h1>
          <p className="text-sm text-[#525B6B] mt-1 tabular-nums">
            {builtCount} / {projects.length} built · {buildingCount} in progress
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
            <span>Add project</span>
          </button>
        </div>
      </div>

      {dedupePlan.duplicateIds.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-amber-900">
              <span className="font-semibold">
                {dedupePlan.duplicateIds.length} duplicate project
                {dedupePlan.duplicateIds.length === 1 ? '' : 's'} found.
              </span>{' '}
              Cleanup keeps the most complete entry (built/highest progress/URL/notes).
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

      {projects.length === 0 ? (
        <EmptyState
          title="No build projects yet"
          description="Paste a list of coding projects, reel notes, or links to turn them into a build checklist, or add one manually."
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
                options={(Object.keys(STATUS_LABELS) as Array<'all' | ProjectStatus>).map((k) => ({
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
                    placeholder="Search projects..."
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
              {categoryOptions.length > 0 && (
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter by category"
                  className="px-2.5 py-1.5 text-xs font-medium text-[#1F2937] bg-white border border-[#D8DEE6] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
                >
                  <option value="all">All categories</option>
                  {categoryOptions.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              )}

              <select
                value={difficultyFilter}
                onChange={(e) => setDifficultyFilter(e.target.value as 'all' | ProjectDifficulty)}
                aria-label="Filter by difficulty"
                className="px-2.5 py-1.5 text-xs font-medium text-[#1F2937] bg-white border border-[#D8DEE6] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="all">All difficulties</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>

              <select
                value={linkFilter}
                onChange={(e) => setLinkFilter(e.target.value as 'all' | 'has_link' | 'no_link')}
                aria-label="Filter by link"
                className="px-2.5 py-1.5 text-xs font-medium text-[#1F2937] bg-white border border-[#D8DEE6] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="all">All links</option>
                <option value="has_link">Has link</option>
                <option value="no_link">No link</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ProjectSortOption)}
                aria-label="Sort projects"
                className="px-2.5 py-1.5 text-xs font-medium text-[#1F2937] bg-white border border-[#D8DEE6] rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              >
                <option value="default">Sort: Default</option>
                <option value="title_asc">Sort: Title (A–Z)</option>
                <option value="category_asc">Sort: Category (A–Z)</option>
                <option value="difficulty_asc">Sort: Difficulty (Easy → Hard)</option>
                <option value="difficulty_desc">Sort: Difficulty (Hard → Easy)</option>
                <option value="progress_desc">Sort: Progress (High → Low)</option>
                <option value="progress_asc">Sort: Progress (Low → High)</option>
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
                {filtered.length} / {projects.length}
              </span>
            </div>
          </div>

          {viewMode === 'list' ? (
            <Panel className="overflow-hidden">
              <div className="divide-y divide-[#F0F2F5]">
                {filtered.length === 0 ? (
                  <div className="p-8 text-center text-xs text-[#6B7280]">
                    No projects match your filters.
                  </div>
                ) : (
                  filtered.map((proj) => {
                    const checked = proj.status === 'built';
                    const href = safeHref(proj.url);
                    return (
                      <div
                        key={proj.id}
                        className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAFBFC] transition-colors"
                      >
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => onToggleBuilt(proj)}
                            aria-label={
                              checked
                                ? `Mark ${proj.title} not built`
                                : `Check off ${proj.title} as built`
                            }
                            title={checked ? 'Mark incomplete' : 'Check off as built'}
                            className={`mt-1.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                              checked
                                ? 'bg-emerald-600 border-emerald-600 text-white'
                                : 'bg-white border-[#CBD2DC] hover:border-[#1D4ED8]'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </button>

                          <div
                            className="w-8 h-8 rounded-lg bg-[#F3F4F6] border border-[#E2E6EC] flex items-center justify-center shrink-0 mt-0.5 text-[#374151]"
                            aria-hidden="true"
                          >
                            <Code2 className="w-4 h-4" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-[14px] font-semibold ${
                                checked ? 'line-through text-[#9CA3AF]' : 'text-[#111827]'
                              }`}
                            >
                              {proj.title}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B7280]">
                              {proj.category && <span>{proj.category}</span>}
                              {proj.category && <span aria-hidden="true">·</span>}
                              <span
                                className={
                                  proj.difficulty === 'advanced'
                                    ? 'text-rose-700'
                                    : proj.difficulty === 'intermediate'
                                      ? 'text-amber-700'
                                      : 'text-emerald-700'
                                }
                              >
                                {DIFFICULTY_LABELS[proj.difficulty]}
                              </span>
                              {proj.stack && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono text-[11px]">{proj.stack}</span>
                                </>
                              )}
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {checked ? 'Built' : `${proj.progress}%`}
                              </span>
                            </div>
                            {proj.notes && (
                              <p className="mt-1 text-xs text-[#525B6B] line-clamp-2">
                                {proj.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0 pl-8 sm:pl-0">
                          {href && (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] border border-[#BFDBFE] rounded-lg transition-colors whitespace-nowrap"
                            >
                              <span>Open link</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {!checked && (
                            <button
                              type="button"
                              onClick={() => onBumpProgress(proj, 25)}
                              title="Advance build progress by 25%"
                              className="px-2.5 py-1.5 text-[11px] font-mono text-[#374151] bg-white border border-[#D8DEE6] hover:bg-[#F5F6F8] rounded-lg whitespace-nowrap"
                            >
                              +25%
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEdit(proj)}
                            aria-label={`Edit ${proj.title}`}
                            className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F0F2F5] rounded-md"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(proj)}
                            aria-label={`Delete ${proj.title}`}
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
                  No projects match this filter.
                </Panel>
              ) : (
                filtered.map((proj) => {
                  const checked = proj.status === 'built';
                  const href = safeHref(proj.url);
                  return (
                    <Panel key={proj.id} className="p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-start gap-3 min-w-0">
                            <button
                              type="button"
                              onClick={() => onToggleBuilt(proj)}
                              aria-label={checked ? `Uncheck ${proj.title}` : `Check ${proj.title}`}
                              className={`mt-1 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                                checked
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'bg-white border-[#CBD2DC] hover:border-[#1D4ED8]'
                              }`}
                            >
                              {checked && <Check className="w-3.5 h-3.5" />}
                            </button>
                            <div className="min-w-0">
                              <div className="text-xs text-[#6B7280]">
                                {proj.category || 'Project'} · {DIFFICULTY_LABELS[proj.difficulty]} ·{' '}
                                {STATUS_LABELS[proj.status]}
                              </div>
                              <h3
                                className={`text-base font-semibold mt-1 ${
                                  checked ? 'line-through text-[#9CA3AF]' : 'text-[#111827]'
                                }`}
                              >
                                {proj.title}
                              </h3>
                              {proj.stack && (
                                <p className="mt-1 text-xs font-mono text-[#525B6B]">
                                  {proj.stack}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onEdit(proj)}
                              aria-label={`Edit ${proj.title}`}
                              className="p-1.5 text-[#6B7280] hover:text-[#111827] hover:bg-[#F0F2F5] rounded-md"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(proj)}
                              aria-label={`Delete ${proj.title}`}
                              className="p-1.5 text-[#6B7280] hover:text-rose-700 hover:bg-rose-50 rounded-md"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        {proj.notes && (
                          <p className="mt-3 text-xs text-[#525B6B] leading-relaxed">
                            {proj.notes}
                          </p>
                        )}
                      </div>

                      <div className="mt-5 pt-4 border-t border-dashed border-[#D6DCE5]">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-[#374151]">Build progress</span>
                          <span className="font-mono tabular-nums text-[#111827]">
                            {proj.progress}%
                          </span>
                        </div>
                        <ProgressBar
                          value={proj.progress}
                          tone={checked ? 'emerald' : 'accent'}
                        />
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            {!checked && (
                              <button
                                type="button"
                                onClick={() => onBumpProgress(proj, 25)}
                                className="px-2.5 py-1 text-xs font-mono border border-[#D8DEE6] rounded-md hover:bg-[#F5F6F8] text-[#1F2937]"
                              >
                                +25%
                              </button>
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
        title="Import projects"
        subtitle="Paste notes or upload screenshots and PDFs — Gemini transcribes them and extracts a structured build checklist."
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
              {rawText.trim() ? 'Text ready to extract (editable)' : 'Paste your project list or notes'}
            </label>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste bullet points, coding project ideas, GitHub repos, or upload an image/PDF to transcribe..."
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
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          isDup
                            ? 'bg-[#E5E7EB] border-[#D1D5DB] text-[#6B7280] cursor-not-allowed'
                            : isSelected
                              ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                              : 'bg-white border-[#CBD2DC]'
                        }`}
                      >
                        {(isSelected || isDup) && <Check className="w-3 h-3" />}
                      </button>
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
                          {[item.category, DIFFICULTY_LABELS[item.difficulty], item.stack]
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
                    : `Add ${selectedIdx.size} project${selectedIdx.size === 1 ? '' : 's'}`}
                </button>
              </div>
            </div>
          )}
        </div>
      </SlideDrawer>
    </div>
  );
}
