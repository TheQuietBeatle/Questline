import { useMemo, useState } from 'react';
import { Pencil, Plus, Sparkles, Trash2 } from 'lucide-react';
import { fetchCharacterHooks } from '../lib/aiClient';
import type {
  AiCharacterHooksResponse,
  CharacterSheet,
  InventoryItem,
} from '../types';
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
      statusFilter === 'all'
        ? characters
        : characters.filter((c) => c.status === statusFilter),
    [characters, statusFilter],
  );

  const selected =
    filtered.find((c) => c.id === selectedId) ?? filtered[0] ?? null;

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
            <h1 className="text-2xl font-semibold text-[#111827] tracking-[-0.02em]">
              Character Sheets
            </h1>
            <p className="text-sm text-[#525B6B] mt-1">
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

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#111827] tracking-[-0.02em]">
            Character Sheets
          </h1>
          <p className="text-sm text-[#525B6B] mt-1">
            {characters.length} character{characters.length === 1 ? '' : 's'} tracked across your active campaigns.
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
                    ? 'bg-[#EFF6FF] border-[#1D4ED8]'
                    : 'bg-white border-[#E2E6EC] hover:border-[#94A3B8]'
                }`}
              >
                <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#EEF1F5] border border-[#E2E6EC] shrink-0">
                  {char.portraitUrl ? (
                    <img
                      src={char.portraitUrl}
                      alt={char.name}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center font-semibold text-[#525B6B]">
                      {char.name.slice(0, 1)}
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#111827] truncate">
                      {char.name}
                    </span>
                    <span className="text-[11px] font-mono tabular-nums text-[#6B7280] shrink-0">
                      Lv.{char.level}
                    </span>
                  </div>
                  <div className="text-xs text-[#525B6B] truncate mt-0.5">
                    {char.system} · {char.role}
                  </div>
                  <div className="text-[11px] text-[#6B7280] mt-1 capitalize">
                    {char.status}
                    {char.faction ? ` · ${char.faction}` : ''}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Sheet */}
        {selected && (
          <div className="lg:col-span-8 space-y-6">
            <Panel>
              <div className="p-6 flex flex-col sm:flex-row sm:items-start justify-between gap-5 border-b border-dashed border-[#D6DCE5]">
                <div className="flex items-start gap-4 min-w-0">
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-[#EEF1F5] border border-[#E2E6EC] shrink-0">
                    {selected.portraitUrl ? (
                      <img
                        src={selected.portraitUrl}
                        alt={selected.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-2xl font-semibold text-[#525B6B]">
                        {selected.name.slice(0, 1)}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs text-[#6B7280]">
                      {selected.system} · Level {selected.level} ·{' '}
                      <span className="capitalize">{selected.status}</span>
                    </div>
                    <h2 className="text-2xl font-semibold text-[#111827] tracking-[-0.02em] mt-0.5">
                      {selected.name}
                    </h2>
                    <p className="text-sm text-[#525B6B] mt-0.5">
                      {selected.role}
                      {selected.faction ? ` · ${selected.faction}` : ''}
                    </p>
                  </div>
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
                    aria-label="Delete character"
                    className="p-2 text-[#6B7280] hover:text-rose-700 hover:bg-rose-50 border border-[#D8DEE6] rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-6 space-y-6">
                {/* Vitals */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-[#374151]">Health points</span>
                      <span className="font-mono tabular-nums font-semibold text-[#111827]">
                        {selected.hpCurrent} / {selected.hpMax}
                      </span>
                    </div>
                    <ProgressBar
                      value={(selected.hpCurrent / Math.max(1, selected.hpMax)) * 100}
                      tone="emerald"
                      height="h-2"
                    />
                    <div className="mt-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateVitals(selected, -5, 0)}
                        className="px-2.5 py-1 text-xs font-mono border border-[#D8DEE6] rounded hover:bg-[#F5F6F8]"
                      >
                        -5
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateVitals(selected, -1, 0)}
                        className="px-2.5 py-1 text-xs font-mono border border-[#D8DEE6] rounded hover:bg-[#F5F6F8]"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateVitals(selected, 1, 0)}
                        className="px-2.5 py-1 text-xs font-mono border border-[#D8DEE6] rounded hover:bg-[#F5F6F8]"
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateVitals(selected, 5, 0)}
                        className="px-2.5 py-1 text-xs font-mono border border-[#D8DEE6] rounded hover:bg-[#F5F6F8]"
                      >
                        +5
                      </button>
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="font-medium text-[#374151]">Energy / Mana</span>
                      <span className="font-mono tabular-nums font-semibold text-[#111827]">
                        {selected.energyCurrent} / {selected.energyMax}
                      </span>
                    </div>
                    <ProgressBar
                      value={
                        selected.energyMax > 0
                          ? (selected.energyCurrent / selected.energyMax) * 100
                          : 0
                      }
                      tone="accent"
                      height="h-2"
                    />
                    <div className="mt-2.5 flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateVitals(selected, 0, -2)}
                        className="px-2.5 py-1 text-xs font-mono border border-[#D8DEE6] rounded hover:bg-[#F5F6F8]"
                      >
                        -2
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateVitals(selected, 0, -1)}
                        className="px-2.5 py-1 text-xs font-mono border border-[#D8DEE6] rounded hover:bg-[#F5F6F8]"
                      >
                        -1
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateVitals(selected, 0, 1)}
                        className="px-2.5 py-1 text-xs font-mono border border-[#D8DEE6] rounded hover:bg-[#F5F6F8]"
                      >
                        +1
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateVitals(selected, 0, 2)}
                        className="px-2.5 py-1 text-xs font-mono border border-[#D8DEE6] rounded hover:bg-[#F5F6F8]"
                      >
                        +2
                      </button>
                    </div>
                  </div>
                </div>

                {/* 6 Core Attributes */}
                <div className="pt-5 border-t border-dashed border-[#D6DCE5]">
                  <h3 className="text-xs font-semibold text-[#374151] mb-3">Attributes</h3>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
                    {STAT_LABELS.map(({ key, label }) => (
                      <div
                        key={key}
                        className="bg-[#F7F8FA] border border-[#E2E6EC] rounded-lg px-3 py-2.5 text-center"
                      >
                        <div className="text-[11px] text-[#6B7280]">{label}</div>
                        <div className="text-lg font-mono font-semibold tabular-nums text-[#111827] mt-0.5">
                          {selected.stats[key]}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Skills */}
                <div className="pt-5 border-t border-dashed border-[#D6DCE5]">
                  <h3 className="text-xs font-semibold text-[#374151] mb-2">Skills &amp; traits</h3>
                  {selected.skills.length === 0 ? (
                    <p className="text-xs text-[#6B7280]">No skills listed yet.</p>
                  ) : (
                    <p className="text-sm text-[#1F2937] leading-relaxed">
                      {selected.skills.join(' · ')}
                    </p>
                  )}
                </div>

                {/* Backstory & Campaign Notes */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-5 border-t border-dashed border-[#D6DCE5]">
                  <div>
                    <h3 className="text-xs font-semibold text-[#374151] mb-1.5">Backstory</h3>
                    <p className="text-sm text-[#374151] leading-relaxed whitespace-pre-wrap">
                      {selected.backstory || 'No backstory written yet.'}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-xs font-semibold text-[#374151] mb-1.5">Campaign notes</h3>
                    <p className="text-sm text-[#374151] leading-relaxed whitespace-pre-wrap">
                      {selected.campaignNotes || 'Add notes for your next event.'}
                    </p>
                  </div>
                </div>

                {/* Assigned Inventory */}
                <div className="pt-5 border-t border-dashed border-[#D6DCE5]">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <h3 className="text-xs font-semibold text-[#374151]">
                      Assigned kit ({assignedGear.length})
                    </h3>
                    <span className="text-xs font-mono tabular-nums text-[#6B7280]">
                      {gearWeight} kg total
                    </span>
                  </div>
                  {assignedGear.length === 0 ? (
                    <p className="text-xs text-[#6B7280]">
                      No gear items assigned to {selected.name} yet.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#F0F2F5]">
                      {assignedGear.map((item) => (
                        <div
                          key={item.id}
                          className="py-2 flex items-center justify-between gap-3 text-xs"
                        >
                          <span className="text-[#111827] font-medium truncate">
                            {item.name}
                            {item.quantity > 1 ? ` ×${item.quantity}` : ''}
                          </span>
                          <span className="text-[#6B7280] shrink-0 font-mono tabular-nums">
                            {item.weightKg} kg · {item.packed ? 'Packed' : 'Unpacked'}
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
                    <Sparkles className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>{hooksLoading ? 'Generating...' : 'Suggest hooks'}</span>
                  </button>
                }
              />
              <div className="p-5">
                {hooksError && (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 mb-3">
                    {hooksError}
                  </p>
                )}
                {!currentHook && !hooksLoading && (
                  <p className="text-sm text-[#6B7280]">
                    Ask Gemini for next-event side quests and practical costume or prop upgrades tied to {selected.name}&apos;s skills and kit.
                  </p>
                )}
                {currentHook && (
                  <div className="space-y-4">
                    <p className="text-sm text-[#374151] leading-relaxed">
                      {currentHook.hookSummary}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-dashed border-[#D6DCE5]">
                      <div>
                        <div className="text-xs font-semibold text-[#111827] mb-2">
                          Side quest ideas
                        </div>
                        <ul className="space-y-1.5 text-xs text-[#374151]">
                          {currentHook.sideQuests.map((q, i) => (
                            <li key={i}>
                              <span className="text-[#1D4ED8] mr-1.5">·</span>
                              {q}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-[#111827] mb-2">
                          Prop &amp; kit upgrades
                        </div>
                        <ul className="space-y-1.5 text-xs text-[#374151]">
                          {currentHook.propIdeas.map((p, i) => (
                            <li key={i}>
                              <span className="text-emerald-700 mr-1.5">·</span>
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
