import React, { useEffect, useState } from 'react';
import { todayStr } from '../lib/dates';
import { PORTRAIT_OPTIONS } from '../lib/sampleData';
import type {
  AssignmentPriority,
  AssignmentScope,
  AssignmentStatus,
  AssignmentTask,
  BookEntry,
  BookStatus,
  CertificateGoal,
  CertificateStatus,
  CharacterSheet,
  CharacterStatus,
  EventStatus,
  EventType,
  InventoryCategory,
  InventoryCondition,
  InventoryItem,
  ProjectDifficulty,
  ProjectIdea,
  ProjectStatus,
  QuickCreateKind,
  ScheduleEvent,
} from '../types';
import { btnPrimaryCls, btnSecondaryCls, FieldLabel, inputCls, SlideDrawer } from './StitchUi';

export interface DrawerTarget {
  kind: QuickCreateKind;
  record?:
    | CharacterSheet
    | InventoryItem
    | ScheduleEvent
    | BookEntry
    | CertificateGoal
    | AssignmentTask
    | ProjectIdea
    | null;
  defaultDate?: string;
}

export function EntityFormDrawer({
  target,
  characters,
  onClose,
  onSubmitCharacter,
  onSubmitInventory,
  onSubmitEvent,
  onSubmitBook,
  onSubmitCertificate,
  onSubmitAssignment,
  onSubmitProject,
}: {
  target: DrawerTarget | null;
  characters: CharacterSheet[];
  onClose: () => void;
  onSubmitCharacter: (
    data: Partial<CharacterSheet> & { name: string },
    id?: string,
  ) => Promise<void>;
  onSubmitInventory: (
    data: Partial<InventoryItem> & { name: string },
    id?: string,
  ) => Promise<void>;
  onSubmitEvent: (data: Partial<ScheduleEvent> & { title: string }, id?: string) => Promise<void>;
  onSubmitBook: (data: Partial<BookEntry> & { title: string }, id?: string) => Promise<void>;
  onSubmitCertificate: (
    data: Partial<CertificateGoal> & { title: string },
    id?: string,
  ) => Promise<void>;
  onSubmitAssignment: (
    data: Partial<AssignmentTask> & { title: string },
    id?: string,
  ) => Promise<void>;
  onSubmitProject: (data: Partial<ProjectIdea> & { title: string }, id?: string) => Promise<void>;
}) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Character state
  const [charName, setCharName] = useState('');
  const [charSystem, setCharSystem] = useState('');
  const [charRole, setCharRole] = useState('');
  const [charFaction, setCharFaction] = useState('');
  const [charLevel, setCharLevel] = useState(1);
  const [charStatus, setCharStatus] = useState<CharacterStatus>('active');
  const [charHpCurrent, setCharHpCurrent] = useState(20);
  const [charHpMax, setCharHpMax] = useState(20);
  const [charEnergyCurrent, setCharEnergyCurrent] = useState(10);
  const [charEnergyMax, setCharEnergyMax] = useState(10);
  const [charStats, setCharStats] = useState({
    might: 10,
    agility: 10,
    intellect: 10,
    presence: 10,
    lore: 10,
    resolve: 10,
  });
  const [charSkills, setCharSkills] = useState('');
  const [charBackstory, setCharBackstory] = useState('');
  const [charNotes, setCharNotes] = useState('');
  const [charPortrait, setCharPortrait] = useState<string>(PORTRAIT_OPTIONS[0].url);

  // Inventory state
  const [invName, setInvName] = useState('');
  const [invCategory, setInvCategory] = useState<InventoryCategory>('garb');
  const [invCharacterId, setInvCharacterId] = useState('');
  const [invQuantity, setInvQuantity] = useState(1);
  const [invWeight, setInvWeight] = useState(0.5);
  const [invCondition, setInvCondition] = useState<InventoryCondition>('ready');
  const [invPacked, setInvPacked] = useState(false);
  const [invLocation, setInvLocation] = useState('');
  const [invNotes, setInvNotes] = useState('');

  // Event state
  const [evTitle, setEvTitle] = useState('');
  const [evType, setEvType] = useState<EventType>('larp');
  const [evStart, setEvStart] = useState(todayStr());
  const [evEnd, setEvEnd] = useState(todayStr());
  const [evTime, setEvTime] = useState('');
  const [evLocation, setEvLocation] = useState('');
  const [evCharId, setEvCharId] = useState('');
  const [evStatus, setEvStatus] = useState<EventStatus>('planned');
  const [evNotes, setEvNotes] = useState('');

  // Book state
  const [bookTitle, setBookTitle] = useState('');
  const [bookAuthor, setBookAuthor] = useState('');
  const [bookGenre, setBookGenre] = useState('');
  const [bookStatus, setBookStatus] = useState<BookStatus>('to_read');
  const [bookPagesRead, setBookPagesRead] = useState(0);
  const [bookTotalPages, setBookTotalPages] = useState(300);
  const [bookTargetDate, setBookTargetDate] = useState('');
  const [bookRating, setBookRating] = useState(0);
  const [bookNotes, setBookNotes] = useState('');

  // Certificate state
  const [certTitle, setCertTitle] = useState('');
  const [certProvider, setCertProvider] = useState('');
  const [certCategory, setCertCategory] = useState('');
  const [certStatus, setCertStatus] = useState<CertificateStatus>('wishlist');
  const [certProgress, setCertProgress] = useState(0);
  const [certHours, setCertHours] = useState(0);
  const [certTargetDate, setCertTargetDate] = useState('');
  const [certCost, setCertCost] = useState('');
  const [certUrl, setCertUrl] = useState('');
  const [certNotes, setCertNotes] = useState('');

  // Assignment state
  const [asgTitle, setAsgTitle] = useState('');
  const [asgScope, setAsgScope] = useState<AssignmentScope>('class');
  const [asgCourse, setAsgCourse] = useState('');
  const [asgDue, setAsgDue] = useState(todayStr());
  const [asgPriority, setAsgPriority] = useState<AssignmentPriority>('medium');
  const [asgStatus, setAsgStatus] = useState<AssignmentStatus>('todo');
  const [asgProgress, setAsgProgress] = useState(0);
  const [asgNotes, setAsgNotes] = useState('');

  // Project state
  const [projTitle, setProjTitle] = useState('');
  const [projCategory, setProjCategory] = useState('');
  const [projStack, setProjStack] = useState('');
  const [projDifficulty, setProjDifficulty] = useState<ProjectDifficulty>('intermediate');
  const [projStatus, setProjStatus] = useState<ProjectStatus>('idea');
  const [projProgress, setProjProgress] = useState(0);
  const [projUrl, setProjUrl] = useState('');
  const [projNotes, setProjNotes] = useState('');

  useEffect(() => {
    setError('');
    if (!target) return;
    const rec = target.record;

    if (target.kind === 'character') {
      const c = rec as CharacterSheet | undefined;
      setCharName(c?.name ?? '');
      setCharSystem(c?.system ?? '');
      setCharRole(c?.role ?? '');
      setCharFaction(c?.faction ?? '');
      setCharLevel(c?.level ?? 1);
      setCharStatus(c?.status ?? 'active');
      setCharHpCurrent(c?.hpCurrent ?? 20);
      setCharHpMax(c?.hpMax ?? 20);
      setCharEnergyCurrent(c?.energyCurrent ?? 10);
      setCharEnergyMax(c?.energyMax ?? 10);
      setCharStats(
        c?.stats ?? { might: 10, agility: 10, intellect: 10, presence: 10, lore: 10, resolve: 10 },
      );
      setCharSkills(c?.skills?.join(', ') ?? '');
      setCharBackstory(c?.backstory ?? '');
      setCharNotes(c?.campaignNotes ?? '');
      setCharPortrait(c?.portraitUrl || PORTRAIT_OPTIONS[0].url);
    } else if (target.kind === 'inventory') {
      const i = rec as InventoryItem | undefined;
      setInvName(i?.name ?? '');
      setInvCategory(i?.category ?? 'garb');
      setInvCharacterId(i?.characterId ?? '');
      setInvQuantity(i?.quantity ?? 1);
      setInvWeight(i?.weightKg ?? 0.5);
      setInvCondition(i?.condition ?? 'ready');
      setInvPacked(i?.packed ?? false);
      setInvLocation(i?.location ?? '');
      setInvNotes(i?.notes ?? '');
    } else if (target.kind === 'event') {
      const e = rec as ScheduleEvent | undefined;
      const start = e?.startDate ?? target.defaultDate ?? todayStr();
      setEvTitle(e?.title ?? '');
      setEvType(e?.type ?? 'larp');
      setEvStart(start);
      setEvEnd(e?.endDate ?? start);
      setEvTime(e?.timeLabel ?? '');
      setEvLocation(e?.location ?? '');
      setEvCharId(e?.characterId ?? '');
      setEvStatus(e?.status ?? 'planned');
      setEvNotes(e?.notes ?? '');
    } else if (target.kind === 'book') {
      const b = rec as BookEntry | undefined;
      setBookTitle(b?.title ?? '');
      setBookAuthor(b?.author ?? '');
      setBookGenre(b?.genre ?? '');
      setBookStatus(b?.status ?? 'to_read');
      setBookPagesRead(b?.pagesRead ?? 0);
      setBookTotalPages(b?.totalPages ?? 300);
      setBookTargetDate(b?.targetDate ?? '');
      setBookRating(b?.rating ?? 0);
      setBookNotes(b?.notes ?? '');
    } else if (target.kind === 'certificate') {
      const cert = rec as CertificateGoal | undefined;
      setCertTitle(cert?.title ?? '');
      setCertProvider(cert?.provider ?? '');
      setCertCategory(cert?.category ?? '');
      setCertStatus(cert?.status ?? 'wishlist');
      setCertProgress(cert?.progress ?? 0);
      setCertHours(cert?.hoursLogged ?? 0);
      setCertTargetDate(cert?.targetDate ?? '');
      setCertCost(cert?.costNote ?? '');
      setCertUrl(cert?.url ?? '');
      setCertNotes(cert?.notes ?? '');
    } else if (target.kind === 'assignment') {
      const a = rec as AssignmentTask | undefined;
      setAsgTitle(a?.title ?? '');
      setAsgScope(a?.scope ?? 'class');
      setAsgCourse(a?.courseOrProject ?? '');
      setAsgDue(a?.dueDate ?? target.defaultDate ?? todayStr());
      setAsgPriority(a?.priority ?? 'medium');
      setAsgStatus(a?.status ?? 'todo');
      setAsgProgress(a?.progress ?? 0);
      setAsgNotes(a?.notes ?? '');
    } else if (target.kind === 'project') {
      const p = rec as ProjectIdea | undefined;
      setProjTitle(p?.title ?? '');
      setProjCategory(p?.category ?? '');
      setProjStack(p?.stack ?? '');
      setProjDifficulty(p?.difficulty ?? 'intermediate');
      setProjStatus(p?.status ?? 'idea');
      setProjProgress(p?.progress ?? 0);
      setProjUrl(p?.url ?? '');
      setProjNotes(p?.notes ?? '');
    }
  }, [target]);

  if (!target) return null;

  const isEdit = Boolean(target.record?.id);
  const titles: Record<QuickCreateKind, string> = {
    character: isEdit ? 'Edit character sheet' : 'New character sheet',
    inventory: isEdit ? 'Edit gear item' : 'New gear item',
    event: isEdit ? 'Edit event' : 'New event',
    book: isEdit ? 'Edit book' : 'New book',
    certificate: isEdit ? 'Edit certificate' : 'New certificate',
    assignment: isEdit ? 'Edit assignment / project' : 'New assignment / project',
    project: isEdit ? 'Edit project' : 'New project to build',
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const id = target.record?.id;
      if (target.kind === 'character') {
        if (!charName.trim()) throw new Error('Character name is required.');
        await onSubmitCharacter(
          {
            name: charName,
            system: charSystem || 'Custom LARP',
            role: charRole || 'Adventurer',
            faction: charFaction,
            level: charLevel,
            status: charStatus,
            hpCurrent: charHpCurrent,
            hpMax: charHpMax,
            energyCurrent: charEnergyCurrent,
            energyMax: charEnergyMax,
            stats: charStats,
            skills: charSkills
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
            backstory: charBackstory,
            campaignNotes: charNotes,
            portraitUrl: charPortrait,
          },
          id,
        );
      } else if (target.kind === 'inventory') {
        if (!invName.trim()) throw new Error('Item name is required.');
        await onSubmitInventory(
          {
            name: invName,
            category: invCategory,
            characterId: invCharacterId,
            quantity: invQuantity,
            weightKg: invWeight,
            condition: invCondition,
            packed: invPacked,
            location: invLocation,
            notes: invNotes,
          },
          id,
        );
      } else if (target.kind === 'event') {
        if (!evTitle.trim()) throw new Error('Event title is required.');
        await onSubmitEvent(
          {
            title: evTitle,
            type: evType,
            startDate: evStart,
            endDate: evEnd >= evStart ? evEnd : evStart,
            timeLabel: evTime,
            location: evLocation,
            characterId: evCharId,
            status: evStatus,
            notes: evNotes,
          },
          id,
        );
      } else if (target.kind === 'book') {
        if (!bookTitle.trim()) throw new Error('Book title is required.');
        await onSubmitBook(
          {
            title: bookTitle,
            author: bookAuthor || 'Unknown Author',
            genre: bookGenre,
            status: bookStatus,
            pagesRead: bookPagesRead,
            totalPages: bookTotalPages,
            targetDate: bookTargetDate,
            rating: bookRating,
            notes: bookNotes,
          },
          id,
        );
      } else if (target.kind === 'certificate') {
        if (!certTitle.trim()) throw new Error('Certificate title is required.');
        await onSubmitCertificate(
          {
            title: certTitle,
            provider: certProvider || 'Independent',
            category: certCategory,
            status: certStatus,
            progress: certProgress,
            hoursLogged: certHours,
            targetDate: certTargetDate,
            costNote: certCost,
            url: certUrl,
            notes: certNotes,
          },
          id,
        );
      } else if (target.kind === 'assignment') {
        if (!asgTitle.trim()) throw new Error('Title is required.');
        await onSubmitAssignment(
          {
            title: asgTitle,
            scope: asgScope,
            courseOrProject: asgCourse || 'General',
            dueDate: asgDue,
            priority: asgPriority,
            status: asgStatus,
            progress: asgProgress,
            notes: asgNotes,
          },
          id,
        );
      } else if (target.kind === 'project') {
        if (!projTitle.trim()) throw new Error('Project title is required.');
        await onSubmitProject(
          {
            title: projTitle,
            category: projCategory,
            stack: projStack,
            difficulty: projDifficulty,
            status: projStatus,
            progress: projProgress,
            url: projUrl,
            notes: projNotes,
          },
          id,
        );
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SlideDrawer
      open={Boolean(target)}
      onClose={onClose}
      title={titles[target.kind]}
      subtitle="Changes sync directly to your workspace."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <p className="text-xs text-danger bg-danger-soft border border-danger-line rounded-lg px-3 py-2">
            {error}
          </p>
        )}

        {target.kind === 'character' && (
          <>
            <div>
              <FieldLabel>Name *</FieldLabel>
              <input
                className={inputCls}
                value={charName}
                onChange={(e) => setCharName(e.target.value)}
                maxLength={100}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>LARP system</FieldLabel>
                <input
                  className={inputCls}
                  value={charSystem}
                  onChange={(e) => setCharSystem(e.target.value)}
                  placeholder="Bicolline, Empire..."
                  maxLength={80}
                />
              </div>
              <div>
                <FieldLabel>Role / archetype</FieldLabel>
                <input
                  className={inputCls}
                  value={charRole}
                  onChange={(e) => setCharRole(e.target.value)}
                  placeholder="Scout, Apothecary..."
                  maxLength={80}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <FieldLabel>Faction / guild</FieldLabel>
                <input
                  className={inputCls}
                  value={charFaction}
                  onChange={(e) => setCharFaction(e.target.value)}
                  maxLength={80}
                />
              </div>
              <div>
                <FieldLabel>Level</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={1}
                  max={100}
                  value={charLevel}
                  onChange={(e) => setCharLevel(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Status</FieldLabel>
                <select
                  className={inputCls}
                  value={charStatus}
                  onChange={(e) => setCharStatus(e.target.value as CharacterStatus)}
                >
                  <option value="active">Active</option>
                  <option value="reserve">Reserve</option>
                  <option value="retired">Retired</option>
                </select>
              </div>
              <div>
                <FieldLabel>Portrait preset</FieldLabel>
                <select
                  className={inputCls}
                  value={charPortrait}
                  onChange={(e) => setCharPortrait(e.target.value)}
                >
                  {PORTRAIT_OPTIONS.map((p) => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                  <option value="">None</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-4 gap-2">
              <div>
                <FieldLabel>HP</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={9999}
                  value={charHpCurrent}
                  onChange={(e) => setCharHpCurrent(Number(e.target.value))}
                />
              </div>
              <div>
                <FieldLabel>Max HP</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={1}
                  max={9999}
                  value={charHpMax}
                  onChange={(e) => setCharHpMax(Number(e.target.value))}
                />
              </div>
              <div>
                <FieldLabel>Energy</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={9999}
                  value={charEnergyCurrent}
                  onChange={(e) => setCharEnergyCurrent(Number(e.target.value))}
                />
              </div>
              <div>
                <FieldLabel>Max</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={9999}
                  value={charEnergyMax}
                  onChange={(e) => setCharEnergyMax(Number(e.target.value))}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Attributes (0–100)</FieldLabel>
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(charStats) as Array<keyof typeof charStats>).map((key) => (
                  <div key={key} className="bg-raised border border-line rounded-lg px-2.5 py-2">
                    <span className="block text-2xs text-faint capitalize">{key}</span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={charStats[key]}
                      onChange={(e) =>
                        setCharStats((prev) => ({ ...prev, [key]: Number(e.target.value) }))
                      }
                      className="w-full mt-0.5 bg-transparent tabular-nums text-sm font-semibold text-ink focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <FieldLabel>Skills (comma-separated)</FieldLabel>
              <input
                className={inputCls}
                value={charSkills}
                onChange={(e) => setCharSkills(e.target.value)}
                placeholder="Woodcraft, Alchemy, Shield Wall"
              />
            </div>
            <div>
              <FieldLabel>Backstory</FieldLabel>
              <textarea
                className={`${inputCls} min-h-[80px]`}
                value={charBackstory}
                onChange={(e) => setCharBackstory(e.target.value)}
                maxLength={2000}
              />
            </div>
            <div>
              <FieldLabel>Campaign notes</FieldLabel>
              <textarea
                className={`${inputCls} min-h-[70px]`}
                value={charNotes}
                onChange={(e) => setCharNotes(e.target.value)}
                maxLength={2000}
              />
            </div>
          </>
        )}

        {target.kind === 'inventory' && (
          <>
            <div>
              <FieldLabel>Item name *</FieldLabel>
              <input
                className={inputCls}
                value={invName}
                onChange={(e) => setInvName(e.target.value)}
                maxLength={120}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Category</FieldLabel>
                <select
                  className={inputCls}
                  value={invCategory}
                  onChange={(e) => setInvCategory(e.target.value as InventoryCategory)}
                >
                  <option value="weapon">Weapon</option>
                  <option value="armor">Armor</option>
                  <option value="garb">Garb</option>
                  <option value="alchemy">Alchemy</option>
                  <option value="camp">Camp</option>
                  <option value="prop">Prop</option>
                </select>
              </div>
              <div>
                <FieldLabel>Assigned character</FieldLabel>
                <select
                  className={inputCls}
                  value={invCharacterId}
                  onChange={(e) => setInvCharacterId(e.target.value)}
                >
                  <option value="">Shared kit</option>
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <FieldLabel>Quantity</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={9999}
                  value={invQuantity}
                  onChange={(e) => setInvQuantity(Number(e.target.value))}
                />
              </div>
              <div>
                <FieldLabel>Weight (kg)</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  step="0.1"
                  min={0}
                  max={500}
                  value={invWeight}
                  onChange={(e) => setInvWeight(Number(e.target.value))}
                />
              </div>
              <div>
                <FieldLabel>Condition</FieldLabel>
                <select
                  className={inputCls}
                  value={invCondition}
                  onChange={(e) => setInvCondition(e.target.value as InventoryCondition)}
                >
                  <option value="ready">Ready</option>
                  <option value="repair">Needs repair</option>
                  <option value="missing">Missing</option>
                </select>
              </div>
            </div>
            <div>
              <FieldLabel>Storage location</FieldLabel>
              <input
                className={inputCls}
                value={invLocation}
                onChange={(e) => setInvLocation(e.target.value)}
                placeholder="Gear trunk, craft desk..."
                maxLength={160}
              />
            </div>
            <label className="inline-flex items-center gap-2 text-xs text-body cursor-pointer">
              <input
                type="checkbox"
                checked={invPacked}
                onChange={(e) => setInvPacked(e.target.checked)}
                className="rounded border-line-strong text-accent"
              />
              <span>Already packed for the next event</span>
            </label>
            <div>
              <FieldLabel>Notes</FieldLabel>
              <textarea
                className={`${inputCls} min-h-[70px]`}
                value={invNotes}
                onChange={(e) => setInvNotes(e.target.value)}
                maxLength={1000}
              />
            </div>
          </>
        )}

        {target.kind === 'event' && (
          <>
            <div>
              <FieldLabel>Event title *</FieldLabel>
              <input
                className={inputCls}
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                maxLength={140}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Type</FieldLabel>
                <select
                  className={inputCls}
                  value={evType}
                  onChange={(e) => setEvType(e.target.value as EventType)}
                >
                  <option value="larp">LARP</option>
                  <option value="workshop">Workshop</option>
                  <option value="social">Social / Tavern</option>
                  <option value="prep">Kit Prep</option>
                </select>
              </div>
              <div>
                <FieldLabel>Status</FieldLabel>
                <select
                  className={inputCls}
                  value={evStatus}
                  onChange={(e) => setEvStatus(e.target.value as EventStatus)}
                >
                  <option value="planned">Planned</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="packed">Packed</option>
                  <option value="done">Completed</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Start date *</FieldLabel>
                <input
                  className={inputCls}
                  type="date"
                  value={evStart}
                  onChange={(e) => setEvStart(e.target.value)}
                  required
                />
              </div>
              <div>
                <FieldLabel>End date</FieldLabel>
                <input
                  className={inputCls}
                  type="date"
                  value={evEnd}
                  onChange={(e) => setEvEnd(e.target.value)}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Time label</FieldLabel>
                <input
                  className={inputCls}
                  value={evTime}
                  onChange={(e) => setEvTime(e.target.value)}
                  placeholder="Fri 6 PM – Sun 3 PM"
                  maxLength={60}
                />
              </div>
              <div>
                <FieldLabel>Character</FieldLabel>
                <select
                  className={inputCls}
                  value={evCharId}
                  onChange={(e) => setEvCharId(e.target.value)}
                >
                  <option value="">None / Out of character</option>
                  {characters.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <FieldLabel>Location</FieldLabel>
              <input
                className={inputCls}
                value={evLocation}
                onChange={(e) => setEvLocation(e.target.value)}
                maxLength={160}
              />
            </div>
            <div>
              <FieldLabel>Notes</FieldLabel>
              <textarea
                className={`${inputCls} min-h-[80px]`}
                value={evNotes}
                onChange={(e) => setEvNotes(e.target.value)}
                maxLength={1500}
              />
            </div>
          </>
        )}

        {target.kind === 'book' && (
          <>
            <div>
              <FieldLabel>Book title *</FieldLabel>
              <input
                className={inputCls}
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                maxLength={140}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Author</FieldLabel>
                <input
                  className={inputCls}
                  value={bookAuthor}
                  onChange={(e) => setBookAuthor(e.target.value)}
                  maxLength={120}
                />
              </div>
              <div>
                <FieldLabel>Genre</FieldLabel>
                <input
                  className={inputCls}
                  value={bookGenre}
                  onChange={(e) => setBookGenre(e.target.value)}
                  placeholder="Fantasy, History..."
                  maxLength={60}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <FieldLabel>Status</FieldLabel>
                <select
                  className={inputCls}
                  value={bookStatus}
                  onChange={(e) => setBookStatus(e.target.value as BookStatus)}
                >
                  <option value="to_read">To read</option>
                  <option value="reading">Reading</option>
                  <option value="finished">Finished</option>
                </select>
              </div>
              <div>
                <FieldLabel>Pages read</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={10000}
                  value={bookPagesRead}
                  onChange={(e) => setBookPagesRead(Number(e.target.value))}
                />
              </div>
              <div>
                <FieldLabel>Total pages</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={1}
                  max={10000}
                  value={bookTotalPages}
                  onChange={(e) => setBookTotalPages(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Target finish date</FieldLabel>
                <input
                  className={inputCls}
                  type="date"
                  value={bookTargetDate}
                  onChange={(e) => setBookTargetDate(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Rating (0–5)</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={5}
                  value={bookRating}
                  onChange={(e) => setBookRating(Number(e.target.value))}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Notes</FieldLabel>
              <textarea
                className={`${inputCls} min-h-[80px]`}
                value={bookNotes}
                onChange={(e) => setBookNotes(e.target.value)}
                maxLength={1500}
              />
            </div>
          </>
        )}

        {target.kind === 'certificate' && (
          <>
            <div>
              <FieldLabel>Certificate title *</FieldLabel>
              <input
                className={inputCls}
                value={certTitle}
                onChange={(e) => setCertTitle(e.target.value)}
                maxLength={140}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Provider</FieldLabel>
                <input
                  className={inputCls}
                  value={certProvider}
                  onChange={(e) => setCertProvider(e.target.value)}
                  placeholder="AWS, Coursera, Red Cross"
                  maxLength={100}
                />
              </div>
              <div>
                <FieldLabel>Category</FieldLabel>
                <input
                  className={inputCls}
                  value={certCategory}
                  onChange={(e) => setCertCategory(e.target.value)}
                  placeholder="Cloud, Safety, Design"
                  maxLength={60}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <FieldLabel>Status</FieldLabel>
                <select
                  className={inputCls}
                  value={certStatus}
                  onChange={(e) => setCertStatus(e.target.value as CertificateStatus)}
                >
                  <option value="wishlist">Wishlist</option>
                  <option value="studying">Studying</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="earned">Earned</option>
                </select>
              </div>
              <div>
                <FieldLabel>Progress %</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={100}
                  value={certProgress}
                  onChange={(e) => setCertProgress(Number(e.target.value))}
                />
              </div>
              <div>
                <FieldLabel>Hours logged</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  step="0.5"
                  min={0}
                  max={10000}
                  value={certHours}
                  onChange={(e) => setCertHours(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Target exam date</FieldLabel>
                <input
                  className={inputCls}
                  type="date"
                  value={certTargetDate}
                  onChange={(e) => setCertTargetDate(e.target.value)}
                />
              </div>
              <div>
                <FieldLabel>Exam cost note</FieldLabel>
                <input
                  className={inputCls}
                  value={certCost}
                  onChange={(e) => setCertCost(e.target.value)}
                  placeholder="$100 exam"
                  maxLength={80}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Course / exam link (https://)</FieldLabel>
              <input
                className={inputCls}
                type="url"
                value={certUrl}
                onChange={(e) => setCertUrl(e.target.value)}
                placeholder="https://learn.microsoft.com/..."
                maxLength={500}
              />
            </div>
            <div>
              <FieldLabel>Notes</FieldLabel>
              <textarea
                className={`${inputCls} min-h-[80px]`}
                value={certNotes}
                onChange={(e) => setCertNotes(e.target.value)}
                maxLength={1500}
              />
            </div>
          </>
        )}

        {target.kind === 'assignment' && (
          <>
            <div>
              <FieldLabel>Title *</FieldLabel>
              <input
                className={inputCls}
                value={asgTitle}
                onChange={(e) => setAsgTitle(e.target.value)}
                maxLength={140}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Scope</FieldLabel>
                <select
                  className={inputCls}
                  value={asgScope}
                  onChange={(e) => setAsgScope(e.target.value as AssignmentScope)}
                >
                  <option value="class">Class assignment</option>
                  <option value="personal">Personal project</option>
                </select>
              </div>
              <div>
                <FieldLabel>Course or project</FieldLabel>
                <input
                  className={inputCls}
                  value={asgCourse}
                  onChange={(e) => setAsgCourse(e.target.value)}
                  placeholder="CS 310 or Portfolio"
                  maxLength={100}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Due date *</FieldLabel>
                <input
                  className={inputCls}
                  type="date"
                  value={asgDue}
                  onChange={(e) => setAsgDue(e.target.value)}
                  required
                />
              </div>
              <div>
                <FieldLabel>Priority</FieldLabel>
                <select
                  className={inputCls}
                  value={asgPriority}
                  onChange={(e) => setAsgPriority(e.target.value as AssignmentPriority)}
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Status</FieldLabel>
                <select
                  className={inputCls}
                  value={asgStatus}
                  onChange={(e) => setAsgStatus(e.target.value as AssignmentStatus)}
                >
                  <option value="todo">To do</option>
                  <option value="in_progress">In progress</option>
                  <option value="done">Done</option>
                </select>
              </div>
              <div>
                <FieldLabel>Progress %</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={100}
                  value={asgProgress}
                  onChange={(e) => setAsgProgress(Number(e.target.value))}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Notes</FieldLabel>
              <textarea
                className={`${inputCls} min-h-[80px]`}
                value={asgNotes}
                onChange={(e) => setAsgNotes(e.target.value)}
                maxLength={1500}
              />
            </div>
          </>
        )}

        {target.kind === 'project' && (
          <>
            <div>
              <FieldLabel>Project title *</FieldLabel>
              <input
                className={inputCls}
                value={projTitle}
                onChange={(e) => setProjTitle(e.target.value)}
                placeholder="AI Study Buddy, Prop Scanner..."
                maxLength={140}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <FieldLabel>Category</FieldLabel>
                <input
                  className={inputCls}
                  value={projCategory}
                  onChange={(e) => setProjCategory(e.target.value)}
                  placeholder="Web App, AI, Hardware"
                  maxLength={60}
                />
              </div>
              <div>
                <FieldLabel>Tech stack</FieldLabel>
                <input
                  className={inputCls}
                  value={projStack}
                  onChange={(e) => setProjStack(e.target.value)}
                  placeholder="React, Python, ESP32"
                  maxLength={160}
                />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div>
                <FieldLabel>Difficulty</FieldLabel>
                <select
                  className={inputCls}
                  value={projDifficulty}
                  onChange={(e) => setProjDifficulty(e.target.value as ProjectDifficulty)}
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <div>
                <FieldLabel>Status</FieldLabel>
                <select
                  className={inputCls}
                  value={projStatus}
                  onChange={(e) => setProjStatus(e.target.value as ProjectStatus)}
                >
                  <option value="idea">Idea</option>
                  <option value="building">Building</option>
                  <option value="built">Built</option>
                </select>
              </div>
              <div>
                <FieldLabel>Progress %</FieldLabel>
                <input
                  className={inputCls}
                  type="number"
                  min={0}
                  max={100}
                  value={projProgress}
                  onChange={(e) => setProjProgress(Number(e.target.value))}
                />
              </div>
            </div>
            <div>
              <FieldLabel>Reference link (https://)</FieldLabel>
              <input
                className={inputCls}
                type="url"
                value={projUrl}
                onChange={(e) => setProjUrl(e.target.value)}
                placeholder="https://github.com/..."
                maxLength={500}
              />
            </div>
            <div>
              <FieldLabel>Notes</FieldLabel>
              <textarea
                className={`${inputCls} min-h-[80px]`}
                value={projNotes}
                onChange={(e) => setProjNotes(e.target.value)}
                maxLength={1500}
              />
            </div>
          </>
        )}

        <div className="pt-4 border-t border-dashed border-seam flex items-center justify-end gap-2.5">
          <button type="button" onClick={onClose} className={btnSecondaryCls}>
            Cancel
          </button>
          <button type="submit" disabled={saving} className={btnPrimaryCls}>
            {saving ? 'Saving...' : isEdit ? 'Save changes' : 'Create entry'}
          </button>
        </div>
      </form>
    </SlideDrawer>
  );
}
