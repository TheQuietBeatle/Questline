import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import type { CharacterSheet, InventoryCategory, InventoryItem } from '../types';
import {
  Badge,
  btnPrimaryCls,
  CheckBox,
  EmptyState,
  inputCls,
  Panel,
  selectCls,
  ProgressBar,
  SegmentedTabs,
} from './StitchUi';

const CATEGORY_LABELS: Record<'all' | InventoryCategory, string> = {
  all: 'All gear',
  weapon: 'Weapons',
  armor: 'Armor',
  garb: 'Garb',
  alchemy: 'Alchemy',
  camp: 'Camp',
  prop: 'Props',
};

export function InventoryView({
  items,
  characters,
  onCreate,
  onEdit,
  onDelete,
  onTogglePacked,
}: {
  items: InventoryItem[];
  characters: CharacterSheet[];
  onCreate: () => void;
  onEdit: (item: InventoryItem) => void;
  onDelete: (item: InventoryItem) => void;
  onTogglePacked: (item: InventoryItem) => void;
}) {
  const [category, setCategory] = useState<'all' | InventoryCategory>('all');
  const [queryText, setQueryText] = useState('');
  const [charFilter, setCharFilter] = useState<string>('all');

  const charMap = useMemo(() => new Map(characters.map((c) => [c.id, c.name])), [characters]);

  const filtered = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return items.filter((item) => {
      if (category !== 'all' && item.category !== category) return false;
      if (charFilter === 'shared' && item.characterId) return false;
      if (charFilter !== 'all' && charFilter !== 'shared' && item.characterId !== charFilter) {
        return false;
      }
      if (q) {
        const hay = `${item.name} ${item.location} ${item.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, category, queryText, charFilter]);

  const summary = useMemo(() => {
    const packedCount = items.filter((i) => i.packed).length;
    const totalWeight =
      Math.round(items.reduce((s, i) => s + i.weightKg * i.quantity, 0) * 10) / 10;
    const filteredWeight =
      Math.round(filtered.reduce((s, i) => s + i.weightKg * i.quantity, 0) * 10) / 10;
    const repairCount = items.filter((i) => i.condition === 'repair').length;
    const missingCount = items.filter((i) => i.condition === 'missing').length;
    return {
      packedCount,
      packPct: items.length ? Math.round((packedCount / items.length) * 100) : 0,
      totalWeight,
      filteredWeight,
      repairCount,
      missingCount,
    };
  }, [items, filtered]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="page-title">Inventory</h1>
          <p className="text-sm text-muted mt-1">
            {items.length} items, {summary.totalWeight} kg. {summary.repairCount} to repair,{' '}
            {summary.missingCount} missing.
          </p>
        </div>
        <button type="button" onClick={onCreate} className={btnPrimaryCls}>
          <Plus className="w-3.5 h-3.5" />
          <span>Add gear</span>
        </button>
      </div>

      {items.length === 0 ? (
        <EmptyState
          title="No gear logged yet"
          description="Track weapons, armor, garb, alchemy props, and camp gear with weight, condition, and one-click packing."
          actionLabel="Add first item"
          onAction={onCreate}
        />
      ) : (
        <>
          <Panel className="p-4 sm:p-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex-1 max-w-sm">
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="font-medium text-body">Packing progress</span>
                  <span className="tabular-nums text-ink">
                    {summary.packedCount}/{items.length} ({summary.packPct}%)
                  </span>
                </div>
                <ProgressBar
                  value={summary.packPct}
                  tone={summary.packPct >= 85 ? 'emerald' : 'accent'}
                />
              </div>
              <div className="text-xs text-muted tabular-nums">
                Showing {filtered.length} item{filtered.length === 1 ? '' : 's'},{' '}
                {summary.filteredWeight} kg
              </div>
            </div>
          </Panel>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <SegmentedTabs
              value={category}
              onChange={setCategory}
              options={(Object.keys(CATEGORY_LABELS) as Array<'all' | InventoryCategory>).map(
                (k) => ({
                  value: k,
                  label: CATEGORY_LABELS[k],
                }),
              )}
            />
            <div className="flex items-center gap-2.5">
              <select
                value={charFilter}
                onChange={(e) => setCharFilter(e.target.value)}
                aria-label="Filter by character"
                className={selectCls}
              >
                <option value="all">All characters</option>
                <option value="shared">Shared kit</option>
                {characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-faint absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder="Search gear..."
                  className={`${inputCls} pl-8 py-1.5 text-xs w-44 sm:w-52`}
                />
              </div>
            </div>
          </div>

          <Panel className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-dashed border-seam text-2xs font-medium text-faint bg-raised">
                    <th className="py-3 pl-5 pr-2 w-12">Pack</th>
                    <th className="py-3 px-3">Item</th>
                    <th className="py-3 px-3">Category</th>
                    <th className="py-3 px-3">Assigned</th>
                    <th className="py-3 px-3">Condition</th>
                    <th className="py-3 px-3 text-right">Qty</th>
                    <th className="py-3 px-3 text-right">Weight</th>
                    <th className="py-3 pl-3 pr-5 text-right w-24">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-subtle text-sm">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-8 px-5 text-center text-xs text-faint">
                        No items match your filters.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr key={item.id} className="hover:bg-raised transition-colors">
                        <td className="py-3 pl-5 pr-2">
                          <CheckBox
                            checked={item.packed}
                            onToggle={() => onTogglePacked(item)}
                            label={`Mark ${item.name} ${item.packed ? 'unpacked' : 'packed'}`}
                          />
                        </td>
                        <td className="py-3 px-3 min-w-[200px]">
                          <div className={`font-medium ${item.packed ? 'text-muted' : 'text-ink'}`}>
                            {item.name}
                          </div>
                          {/* The condition column is off-screen on phones, so problems show here too. */}
                          {item.condition !== 'ready' && (
                            <div className="sm:hidden my-1">
                              <Badge tone={item.condition === 'missing' ? 'danger' : 'warn'}>
                                {item.condition === 'missing' ? 'Missing' : 'Needs repair'}
                              </Badge>
                            </div>
                          )}
                          {(item.location || item.notes) && (
                            <div className="text-xs text-faint truncate max-w-[58vw] sm:max-w-[340px]">
                              {[item.location, item.notes].filter(Boolean).join('. ')}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-3 text-xs text-muted capitalize whitespace-nowrap">
                          {item.category}
                        </td>
                        <td className="py-3 px-3 text-xs text-muted whitespace-nowrap">
                          {item.characterId
                            ? charMap.get(item.characterId) || 'Character'
                            : 'Shared kit'}
                        </td>
                        <td className="py-3 px-3 text-xs whitespace-nowrap">
                          <Badge
                            tone={
                              item.condition === 'missing'
                                ? 'danger'
                                : item.condition === 'repair'
                                  ? 'warn'
                                  : 'done'
                            }
                          >
                            {item.condition === 'missing'
                              ? 'Missing'
                              : item.condition === 'repair'
                                ? 'Needs repair'
                                : 'Ready'}
                          </Badge>
                        </td>
                        <td className="py-3 px-3 text-xs tabular-nums text-right text-body">
                          {item.quantity}
                        </td>
                        <td className="py-3 px-3 text-xs tabular-nums text-right text-body whitespace-nowrap">
                          {(Math.round(item.weightKg * item.quantity * 100) / 100).toFixed(1)} kg
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            aria-label={`Edit ${item.name}`}
                            className="p-1.5 text-faint hover:text-ink hover:bg-subtle rounded-md"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(item)}
                            aria-label={`Delete ${item.name}`}
                            className="p-1.5 text-faint hover:text-danger hover:bg-danger-soft rounded-md ml-0.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </Panel>
        </>
      )}
    </div>
  );
}
