import { useMemo, useState } from 'react';
import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { fetchCharacterHooks } from '../lib/aiClient';
import type { AiCharacterHooksResponse, CharacterSheet, InventoryItem } from '../types';
import {
  btnPrimaryCls,
  btnSecondaryCls,
  EmptyState,
  Panel,
  PanelHeader,
  ProgressBar,
  SegmentedTabs,
} from './StitchUi';

const STAT_LABELS: Array<{ key: keyof CharacterSheet['stats']; label: string }> = [
  { key: 'might', label: 'Might' },
  { key: 'agility', label: 'Agility' },
  { key: 'intellect', label: 'Intellect' },
  { key: 'presence', label: 'Presence' },
  { key: 'lore', label: 'Lore' },
  { key: 'resolve', label: 'Resolve' },
];

const STATUS_LABELS: Record<CharacterSheet['status'], string> = {
  active: 'Active',
  reserve: 'Reserve',
  retired: 'Retired',
};

export function CharactersView({
  characters,
  inventory,
  onCreate,
  onEdit,
  onDelete,
  onUpdateVitals,
}: {
  characters: CharacterSheet[];
  inventory: InventoryItem[];
  onCreate: () => void;
  onEdit: (char: CharacterSheet) => void;
  onDelete: (char: CharacterSheet) => void;
  onUpdateVitals: (char: CharacterSheet, hpDelta: number, energyDelta: number) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'reserve' | 'retired'>('all');
  const [selectedId, setSelectedId] = useState<string>(characters[0]?.id ?? '');
  const [hooks, setHooks] = useState<Record<string, AiCharacterHooksResponse>>({});
  const [hooksLoading, setHooksLoading] = useState(false);
  const [hooksError, setHooksError] = useState('');

  const filtered = useMemo(
    () =>
      statusFilter === 'all' ? characters : characters.filter((c) => c.status === statusFilter),
    [characters, statusFilter],
  );

  const selected = filtered.find((c) => c.id === selectedId) ?? filtered[0] ?? null;

  const assignedGear = useMemo(
    () => (selected ? inventory.filter((i) => i.characterId === selected.id) : []),
    [inventory, selected],
  );

  const gearWeight = useMemo(
    () => Math.round(assignedGear.reduce((s, i) => s + i.weightKg * i.quantity, 0) * 10) / 10,
    [assignedGear],
  );

  const handleGenerateHooks = async () => {
    if (!selected) return;
    setHooksLoading(true);
    setHooksError('');
    try {
      const result = await fetchCharacterHooks(selected, assignedGear);
      setHooks((prev) => ({ ...prev, [selected.id]: result }));
    } catch (err) {
      setHooksError(err instanceof Error ? err.message : 'Unable to generate character hooks.');
    } finally {
      setHooksLoading(false);
    }
  };

  if (characters.length === 0) {
    return (
      <div className="space-y-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="page-title">Characters</h1>
            <p className="text-sm text-muted mt-1">
              Keep every LARP persona, vital counter, stat block, and campaign note organized.
            </p>
          </div>
          <button type="button" onClick={onCreate} className={btnPrimaryCls}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add character</span>
          </button>
        </div>
        <EmptyState
          title="No character sheets yet"
          description="Create your first LARP character to track HP, energy, attributes, skills, backstory, and assigned gear."
          actionLabel="Create first character"
          onAction={onCreate}
        />
      </div>
    );
  }

  const currentHook = selected ? hooks[selected.id] : null;
  const statScale = selected ? Math.max(20, ...Object.values(selected.stats)) : 20;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Characters</h1>
          <p className="text-sm text-muted mt-1">
            {characters.length} character{characters.length === 1 ? '' : 's'} tracked.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <SegmentedTabs
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'active', label: 'Active' },
              { value: 'reserve', label: 'Reserve' },
              { value: 'retired', label: 'Retired' },
            ]}
          />
          <button type="button" onClick={onCreate} className={btnPrimaryCls}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add character</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Roster list */}
        <div className="lg:col-span-4 space-y-2.5">
          {filtered.map((char) => {
            const active = selected?.id === char.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => {
                  setSelectedId(char.id);
                  setHooksError('');
                }}
                className={`w-full text-left p-4 rounded-xl border transition-colors flex items-center gap-3.5 ${
                  active
                    ? 'bg-accent-soft border-accent'
                    : 'bg-surface border-line hover:border-faint'
                }`}
              >
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-subtle border border-line shrink-0">
                  {char.portraitUrl ? (
                    <img
                      src={char.portraitUrl}
                      alt={char.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-semibold text-muted">
                      {char.name.slice(0, 1)}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-ink truncate">{char.name}</span>
                    <span className="text-2xs tabular-nums text-faint shrink-0">
                      Level {char.level}
                    </span>
                  </div>
                  <div className="text-xs text-muted truncate mt-0.5">{char.role}</div>
                  <div className="text-2xs text-faint mt-1 first-letter:capitalize">
                    {char.status}, {char.system}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Sheet */}
        {selected && (
          <div className="lg:col-span-8 space-y-6">
            <Panel className="overflow-hidden">
              <div className="flex flex-col sm:flex-row">
                <div className="sm:w-56 h-64 sm:h-auto shrink-0 bg-subtle flex items-center justify-center">
                  {selected.portraitUrl ? (
                    <img
                      src={selected.portraitUrl}
                      alt={selected.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <span className="text-6xl font-bold text-faint">
                      {selected.name.slice(0, 1)}
                    </span>
                  )}
                </div>
                <div className="p-6 flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <h2 className="text-3xl font-bold text-ink tracking-[-0.025em] leading-tight">
                        {selected.name}
                      </h2>
                      <p className="text-base text-body mt-1">{selected.role}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEdit(selected)}
                        className={btnSecondaryCls}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(selected)}
                        aria-label={`Delete ${selected.name}`}
                        className="p-2 text-faint hover:text-danger hover:bg-danger-soft border border-line-strong rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
                    {[
                      ['System', selected.system],
                      ['Level', String(selected.level)],
                      ['Faction', selected.faction || 'None'],
                      ['Status', STATUS_LABELS[selected.status]],
                    ].map(([term, value]) => (
                      <div key={term}>
                        <dt className="text-xs text-faint">{term}</dt>
                        <dd className="font-semibold text-ink">{value}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              </div>

              <div className="p-6 space-y-6 border-t border-dashed border-seam">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
                  <div>
                    <div className="flex items-baseline justify-between mb-2">
                      <span className="text-sm text-muted">Health</span>
                      <span className="tabular-nums text-ink">
                        <span className="text-2xl font-bold">{selected.hpCurrent}</span>
                        <span className="text-sm text-muted"> / {selected.hpMax}</span>
                      </span>
                    </div>
                    <ProgressBar
                      value={selected.hpMax > 0 ? (selected.hpCurrent / selected.hpMax) * 100 : 0}
                      tone="emerald"
                      height="h-2.5"
                      label="Health"
                    />
                    <div className="mt-3 flex border border-line-strong rounded-lg overflow-hidden">
                      {[-5, -1, 1, 5].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => onUpdateVitals(selected, d, 0)}
                          aria-label={`Health ${d > 0 ? 'up' : 'down'} ${Math.abs(d)}`}
                          className="flex-1 h-9 text-sm tabular-nums text-body hover:bg-subtle border-l border-line-strong first:border-l-0"
                        >
                          {d > 0 ? `+${d}` : `−${Math.abs(d)}`}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <div className="flex items-baseline justify-between mb-2">
                      <span className="text-sm text-muted">Energy</span>
                      <span className="tabular-nums text-ink">
                        <span className="text-2xl font-bold">{selected.energyCurrent}</span>
                        <span className="text-sm text-muted"> / {selected.energyMax}</span>
                      </span>
                    </div>
                    <ProgressBar
                      value={
                        selected.energyMax > 0
                          ? (selected.energyCurrent / selected.energyMax) * 100
                          : 0
                      }
                      tone="accent"
                      height="h-2.5"
                      label="Energy"
                    />
                    <div className="mt-3 flex border border-line-strong rounded-lg overflow-hidden">
                      {[-2, -1, 1, 2].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => onUpdateVitals(selected, 0, d)}
                          aria-label={`Energy ${d > 0 ? 'up' : 'down'} ${Math.abs(d)}`}
                          className="flex-1 h-9 text-sm tabular-nums text-body hover:bg-subtle border-l border-line-strong first:border-l-0"
                        >
                          {d > 0 ? `+${d}` : `−${Math.abs(d)}`}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="pt-5 border-t border-dashed border-seam">
                  <h3 className="text-sm font-semibold text-ink mb-3">Attributes</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
                    {STAT_LABELS.map(({ key, label }) => (
                      <div key={key} className="flex items-center gap-3">
                        <span className="w-20 text-sm text-muted">{label}</span>
                        <div className="flex-1">
                          {/* Bars share one scale: 20, or the highest stat if it goes past that. */}
                          <ProgressBar
                            value={(selected.stats[key] / statScale) * 100}
                            tone="accent"
                            height="h-1.5"
                            label={label}
                          />
                        </div>
                        <span className="w-7 text-right text-lg font-bold tabular-nums text-ink">
                          {selected.stats[key]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Skills */}
                <div className="pt-5 border-t border-dashed border-seam">
                  <h3 className="text-sm font-semibold text-ink mb-2">Skills &amp; traits</h3>
                  {selected.skills.length === 0 ? (
                    <p className="text-xs text-faint">No skills listed yet.</p>
                  ) : (
                    <ul className="flex flex-wrap gap-2">
                      {selected.skills.map((skill) => (
                        <li
                          key={skill}
                          className="px-2.5 py-1 text-sm text-body border border-line-strong rounded-md"
                        >
                          {skill}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Backstory & Campaign Notes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-dashed border-seam">
                  <div>
                    <h3 className="text-sm font-semibold text-ink mb-1.5">Backstory</h3>
                    <p className="text-sm text-body leading-relaxed whitespace-pre-wrap">
                      {selected.backstory || 'No backstory written yet.'}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-ink mb-1.5">Campaign notes</h3>
                    <p className="text-sm text-body leading-relaxed whitespace-pre-wrap">
                      {selected.campaignNotes || 'Add notes for your next event.'}
                    </p>
                  </div>
                </div>

                {/* Assigned Inventory */}
                <div className="pt-5 border-t border-dashed border-seam">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-sm font-semibold text-ink">
                      Assigned kit ({assignedGear.length})
                    </h3>
                    <span className="text-xs tabular-nums text-faint">{gearWeight} kg total</span>
                  </div>
                  {assignedGear.length === 0 ? (
                    <p className="text-xs text-faint">
                      No gear items assigned to {selected.name} yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-subtle">
                      {assignedGear.map((item) => (
                        <div
                          key={item.id}
                          className="py-2 flex items-center justify-between gap-3 text-xs"
                        >
                          <span className="text-ink font-medium truncate">
                            {item.name}
                            {item.quantity > 1 ? ` ×${item.quantity}` : ''}
                          </span>
                          <span className="text-faint shrink-0 tabular-nums">
                            {item.weightKg} kg, {item.packed ? 'packed' : 'not packed'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </Panel>

            {/* AI Plot Hooks */}
            <Panel>
              <PanelHeader
                title="AI Plot Hooks &amp; Kit Ideas"
                meta={`Tailored suggestions for ${selected.name}`}
                action={
                  <button
                    type="button"
                    onClick={handleGenerateHooks}
                    disabled={hooksLoading}
                    className={btnSecondaryCls}
                  >
                    <Sparkles className="w-3.5 h-3.5 text-accent" />
                    <span>{hooksLoading ? 'Generating...' : 'Suggest hooks'}</span>
                  </button>
                }
              />
              <div className="p-5">
                {hooksError && (
                  <p className="text-xs text-danger bg-danger-soft border border-danger-line rounded-lg px-3 py-2 mb-3">
                    {hooksError}
                  </p>
                )}
                {!currentHook && !hooksLoading && (
                  <p className="text-sm text-faint">
                    Ask Gemini for next-event side quests and practical costume or prop upgrades
                    tied to {selected.name}&apos;s skills and kit.
                  </p>
                )}
                {currentHook && (
                  <div className="space-y-4">
                    <p className="text-sm text-body leading-relaxed">{currentHook.hookSummary}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-dashed border-seam">
                      <div>
                        <div className="text-xs font-semibold text-ink mb-2">Side quest ideas</div>
                        <ul className="space-y-1.5 text-xs text-body">
                          {currentHook.sideQuests.map((q, i) => (
                            <li key={i}>
                              <span className="text-accent mr-1.5">·</span>
                              {q}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-ink mb-2">
                          Prop &amp; kit upgrades
                        </div>
                        <ul className="space-y-1.5 text-xs text-body">
                          {currentHook.propIdeas.map((p, i) => (
                            <li key={i}>
                              <span className="text-done mr-1.5">·</span>
                              {p}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Panel>
          </div>
        )}
      </div>
    </div>
  );
}
