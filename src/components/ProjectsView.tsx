import { useMemo, useState } from 'react';
import { Check, Code2, ExternalLink, Pencil, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { parseProjectsFromText } from '../lib/aiClient';
import {
  filterUniqueBatch,
  findDuplicateProject,
  isSameProject,
  planProjectDedupe,
} from '../lib/dedupe';
import { compareProjects, type ProjectSortOption } from '../lib/filters';
import type { ParsedProjectItem, ProjectDifficulty, ProjectIdea, ProjectStatus } from '../types';
import { ImageTranscribePicker } from './ImageTranscribePicker';
import {
  Badge,
  btnPrimaryCls,
  CheckBox,
  btnSecondaryCls,
  EmptyState,
  inputCls,
  Panel,
  selectCls,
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
          const hay =
            `${p.title} ${p.category} ${p.stack} ${p.difficulty} ${p.notes}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => compareProjects(a, b, sortBy));
  }, [projects, statusFilter, categoryFilter, difficultyFilter, linkFilter, sortBy, searchQuery]);

  const builtCount = useMemo(() => projects.filter((p) => p.status === 'built').length, [projects]);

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
          <h1 className="page-title">Projects</h1>
          <p className="text-sm text-muted mt-1 tabular-nums">
            {builtCount} of {projects.length} built, {buildingCount} in progress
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
            <Sparkles className="w-3.5 h-3.5 text-accent" />
            <span>Import text / file</span>
          </button>
          <button type="button" onClick={onCreate} className={btnPrimaryCls}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add project</span>
          </button>
        </div>
      </div>

      {dedupePlan.duplicateIds.length > 0 && (
        <div className="bg-warn-soft border border-warn-line rounded-xl p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-warn">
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
                className="px-3 py-1.5 text-xs font-medium text-warn bg-surface border border-warn-line hover:bg-warn-soft rounded-lg"
              >
                {dedupeOpen ? 'Hide details' : 'Review'}
              </button>
              <button
                type="button"
                onClick={handleConfirmDedupe}
                disabled={deduping}
                className="px-3 py-1.5 text-xs font-medium text-on-accent bg-warn hover:bg-warn-fill disabled:opacity-60 rounded-lg"
              >
                {deduping
                  ? 'Removing...'
                  : `Remove ${dedupePlan.duplicateIds.length} duplicate${dedupePlan.duplicateIds.length === 1 ? '' : 's'}`}
              </button>
            </div>
          </div>
          {dedupeOpen && (
            <div className="pt-2.5 border-t border-dashed border-warn-line space-y-1.5 text-xs text-warn">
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
                <div className="relative min-w-0 flex-1 sm:flex-none">
                  <Search className="w-3.5 h-3.5 text-faint absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search projects..."
                    className={`${inputCls} pl-8 py-1.5 text-xs w-44 sm:w-52`}
                  />
                </div>
                <div className="shrink-0">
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
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {categoryOptions.length > 0 && (
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter by category"
                  className={selectCls}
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
                className={selectCls}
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
                className={selectCls}
              >
                <option value="all">All links</option>
                <option value="has_link">Has link</option>
                <option value="no_link">No link</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as ProjectSortOption)}
                aria-label="Sort projects"
                className={selectCls}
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
                  className="px-2.5 py-1.5 text-xs font-medium text-accent hover:text-accent-hover"
                >
                  Clear filters
                </button>
              )}

              <span className="ml-auto text-xs text-faint tabular-nums">
                {filtered.length} / {projects.length}
              </span>
            </div>
          </div>

          {viewMode === 'list' ? (
            <Panel className="overflow-hidden">
              <div className="divide-y divide-subtle">
                {filtered.length === 0 ? (
                  <div className="p-8 text-center text-xs text-faint">
                    No projects match your filters.
                  </div>
                ) : (
                  filtered.map((proj) => {
                    const checked = proj.status === 'built';
                    const href = safeHref(proj.url);
                    return (
                      <div
                        key={proj.id}
                        className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-raised transition-colors"
                      >
                        <div className="flex items-start gap-3.5 min-w-0 flex-1">
                          <CheckBox
                            checked={checked}
                            onToggle={() => onToggleBuilt(proj)}
                            label={
                              checked ? `Mark ${proj.title} not built` : `Mark ${proj.title} built`
                            }
                            className="mt-1.5"
                          />

                          <div
                            className="w-8 h-8 rounded-lg bg-subtle border border-line flex items-center justify-center shrink-0 mt-0.5 text-body"
                            aria-hidden="true"
                          >
                            <Code2 className="w-4 h-4" />
                          </div>

                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-[15px] font-semibold ${
                                checked ? 'line-through text-faint' : 'text-ink'
                              }`}
                            >
                              {proj.title}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-faint">
                              {proj.category && <span>{proj.category}</span>}
                              <span
                                className={
                                  proj.difficulty === 'advanced'
                                    ? 'text-danger'
                                    : proj.difficulty === 'intermediate'
                                      ? 'text-warn'
                                      : 'text-done'
                                }
                              >
                                {DIFFICULTY_LABELS[proj.difficulty]}
                              </span>
                              {proj.stack && (
                                <span className="tabular-nums text-2xs">{proj.stack}</span>
                              )}
                            </div>
                            {proj.notes && (
                              <p className="mt-1 text-xs text-muted line-clamp-2">{proj.notes}</p>
                            )}
                          </div>
                        </div>

                        <div className="pl-9 sm:pl-0 w-full sm:w-36 shrink-0">
                          {checked ? (
                            <Badge tone="done">Built</Badge>
                          ) : proj.status === 'idea' ? (
                            <Badge>Idea</Badge>
                          ) : (
                            <>
                              <div className="flex items-baseline justify-between text-2xs text-muted mb-1">
                                <span>{STATUS_LABELS[proj.status]}</span>
                                <span className="tabular-nums font-semibold text-ink">
                                  {proj.progress}%
                                </span>
                              </div>
                              <ProgressBar value={proj.progress} label={`${proj.title} progress`} />
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 pl-9 sm:pl-0 sm:w-[212px] sm:justify-end">
                          {href && (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-accent bg-accent-soft hover:bg-accent-soft border border-accent-line rounded-lg transition-colors whitespace-nowrap"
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
                              className="px-2.5 py-1.5 text-2xs tabular-nums text-body bg-surface border border-line-strong hover:bg-canvas rounded-lg whitespace-nowrap"
                            >
                              +25%
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onEdit(proj)}
                            aria-label={`Edit ${proj.title}`}
                            className="p-1.5 text-faint hover:text-ink hover:bg-subtle rounded-md"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(proj)}
                            aria-label={`Delete ${proj.title}`}
                            className="p-1.5 text-faint hover:text-danger hover:bg-danger-soft rounded-md"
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
                <Panel className="md:col-span-2 p-8 text-center text-xs text-faint">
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
                            <CheckBox
                              checked={checked}
                              onToggle={() => onToggleBuilt(proj)}
                              label={
                                checked
                                  ? `Mark ${proj.title} not built`
                                  : `Mark ${proj.title} built`
                              }
                              className="mt-1"
                            />
                            <div className="min-w-0">
                              <div className="text-xs text-faint">
                                {proj.category || 'Project'},{' '}
                                {DIFFICULTY_LABELS[proj.difficulty].toLowerCase()},{' '}
                                {STATUS_LABELS[proj.status].toLowerCase()}
                              </div>
                              <h3
                                className={`text-base font-semibold mt-1 ${
                                  checked ? 'line-through text-faint' : 'text-ink'
                                }`}
                              >
                                {proj.title}
                              </h3>
                              {proj.stack && (
                                <p className="mt-1 text-xs tabular-nums text-muted">{proj.stack}</p>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onEdit(proj)}
                              aria-label={`Edit ${proj.title}`}
                              className="p-1.5 text-faint hover:text-ink hover:bg-subtle rounded-md"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDelete(proj)}
                              aria-label={`Delete ${proj.title}`}
                              className="p-1.5 text-faint hover:text-danger hover:bg-danger-soft rounded-md"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        {proj.notes && (
                          <p className="mt-3 text-xs text-muted leading-relaxed">{proj.notes}</p>
                        )}
                      </div>

                      <div className="mt-5 pt-4 border-t border-line">
                        <div className="flex items-center justify-between text-xs mb-1.5">
                          <span className="font-medium text-body">Build progress</span>
                          <span className="tabular-nums text-ink">{proj.progress}%</span>
                        </div>
                        <ProgressBar value={proj.progress} tone={checked ? 'emerald' : 'accent'} />
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            {!checked && (
                              <button
                                type="button"
                                onClick={() => onBumpProgress(proj, 25)}
                                className="px-2.5 py-1 text-xs tabular-nums border border-line-strong rounded-md hover:bg-canvas text-body"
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
                              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:text-accent-hover"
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
              <p className="text-2xs text-faint">
                Only the extracted text is kept — uploaded images and PDFs are discarded immediately
                and never saved.
              </p>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-body mb-1.5">
              {rawText.trim()
                ? 'Text ready to extract (editable)'
                : 'Paste your project list or notes'}
            </label>
            <textarea
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste bullet points, coding project ideas, GitHub repos, or upload an image/PDF to transcribe..."
              className={`${inputCls} min-h-[160px] text-xs leading-relaxed font-mono`}
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-2xs text-faint">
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
            <p className="text-xs text-danger bg-danger-soft border border-danger-line rounded-lg px-3 py-2">
              {parseError}
            </p>
          )}

          {parsedItems.length > 0 && (
            <div className="pt-4 border-t border-line space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs font-semibold text-ink tabular-nums">
                  {selectedIdx.size} new selected
                  {existingDuplicateCount > 0 && (
                    <span className="font-normal text-faint">
                      {', '}
                      {existingDuplicateCount} already in list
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
                  className="text-xs font-medium text-accent hover:text-accent-hover"
                >
                  {selectedIdx.size === parsedItems.length - existingDuplicateCount &&
                  selectedIdx.size > 0
                    ? 'Clear all'
                    : 'Select all new'}
                </button>
              </div>

              <div className="border border-line rounded-xl divide-y divide-subtle max-h-[380px] overflow-y-auto stitch-scroll">
                {parsedItems.map((item, idx) => {
                  const isDup = duplicateMatchFlags[idx];
                  const isSelected = !isDup && selectedIdx.has(idx);
                  const href = safeHref(item.url);
                  return (
                    <div
                      key={`${item.title}_${idx}`}
                      className={`p-3.5 flex items-start gap-3 ${
                        isDup ? 'bg-raised opacity-70' : 'hover:bg-raised'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSelectIdx(idx)}
                        disabled={isDup}
                        aria-label={isDup ? `${item.title} already exists` : `Select ${item.title}`}
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          isDup
                            ? 'bg-line border-line-strong text-faint cursor-not-allowed'
                            : isSelected
                              ? 'bg-accent border-accent text-on-accent'
                              : 'bg-surface border-line-strong'
                        }`}
                      >
                        {(isSelected || isDup) && <Check className="w-3 h-3" />}
                      </button>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-xs font-semibold text-ink">
                            {item.title}
                            {isDup && (
                              <span className="ml-2 text-2xs font-normal text-faint">
                                Already added
                              </span>
                            )}
                          </span>
                          {href && (
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-2xs font-medium text-accent hover:text-accent-hover shrink-0"
                            >
                              <span>Link</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <div className="text-2xs text-faint mt-0.5">
                          {[item.category, DIFFICULTY_LABELS[item.difficulty], item.stack]
                            .filter(Boolean)
                            .join(', ')}
                        </div>
                        {item.notes && <p className="text-2xs text-muted mt-1">{item.notes}</p>}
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
