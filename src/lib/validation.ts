import type {
  AssignmentPriority,
  AssignmentScope,
  AssignmentStatus,
  BookStatus,
  CertificateStatus,
  CharacterStats,
  CharacterStatus,
  EventStatus,
  EventType,
  InventoryCategory,
  InventoryCondition,
  ProjectDifficulty,
  ProjectStatus,
} from '../types';

const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function cleanText(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value.trim() : fallback;
  return str.slice(0, maxLen);
}

export function cleanId(value: unknown): string {
  const str = typeof value === 'string' ? value.trim().slice(0, 128) : '';
  return str && ID_REGEX.test(str) ? str : '';
}

export function cleanDate(value: unknown, fallback: string): string {
  const str = typeof value === 'string' ? value.trim() : '';
  return DATE_REGEX.test(str) ? str : fallback;
}

export function cleanOptionalDate(value: unknown): string {
  const str = typeof value === 'string' ? value.trim() : '';
  if (!str) return '';
  return DATE_REGEX.test(str) ? str : '';
}

export function cleanInt(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

export function cleanFloat(value: unknown, min: number, max: number, fallback: number): number {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const clamped = Math.min(max, Math.max(min, num));
  return Math.round(clamped * 100) / 100;
}

export function cleanSafeUrl(value: unknown, maxLen = 300): string {
  const str = typeof value === 'string' ? value.trim().slice(0, maxLen) : '';
  if (!str) return '';
  if (str.startsWith('/') || str.startsWith('https://')) return str;
  return '';
}

export function cleanEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === 'string' && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function cleanSkills(raw: string[] | string): string[] {
  const list = Array.isArray(raw)
    ? raw
    : raw
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
  return list
    .map((s) => cleanText(s, 80))
    .filter(Boolean)
    .slice(0, 20);
}

export function cleanStats(stats: Partial<CharacterStats> | undefined): CharacterStats {
  return {
    might: cleanInt(stats?.might, 0, 100, 10),
    agility: cleanInt(stats?.agility, 0, 100, 10),
    intellect: cleanInt(stats?.intellect, 0, 100, 10),
    presence: cleanInt(stats?.presence, 0, 100, 10),
    lore: cleanInt(stats?.lore, 0, 100, 10),
    resolve: cleanInt(stats?.resolve, 0, 100, 10),
  };
}

export function makeDocId(prefix: string): string {
  const safePrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 12) || 'item';
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return `${safePrefix}_${rand}`;
}

export const CHARACTER_STATUSES: readonly CharacterStatus[] = ['active', 'reserve', 'retired'];
export const INVENTORY_CATEGORIES: readonly InventoryCategory[] = ['weapon', 'armor', 'garb', 'alchemy', 'camp', 'prop'];
export const INVENTORY_CONDITIONS: readonly InventoryCondition[] = ['ready', 'repair', 'missing'];
export const EVENT_TYPES: readonly EventType[] = ['larp', 'workshop', 'social', 'prep'];
export const EVENT_STATUSES: readonly EventStatus[] = ['planned', 'confirmed', 'packed', 'done'];
export const BOOK_STATUSES: readonly BookStatus[] = ['to_read', 'reading', 'finished'];
export const CERT_STATUSES: readonly CertificateStatus[] = ['wishlist', 'studying', 'scheduled', 'earned'];
export const ASSIGNMENT_SCOPES: readonly AssignmentScope[] = ['class', 'personal'];
export const ASSIGNMENT_PRIORITIES: readonly AssignmentPriority[] = ['low', 'medium', 'high'];
export const ASSIGNMENT_STATUSES: readonly AssignmentStatus[] = ['todo', 'in_progress', 'done'];
export const PROJECT_DIFFICULTIES: readonly ProjectDifficulty[] = ['beginner', 'intermediate', 'advanced'];
export const PROJECT_STATUSES: readonly ProjectStatus[] = ['idea', 'building', 'built'];
