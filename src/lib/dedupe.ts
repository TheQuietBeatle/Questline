import type { CertificateGoal, ProjectIdea } from '../types';

const GENERIC_URL_PATTERNS = [
  /\.pdf$/i,
  /\/catalog\/?$/i,
  /\/courses\/?$/i,
  /\/simulations\/?$/i,
  /\/certifications?\/?$/i,
  /\/training\/?$/i,
  /\/learn\/?$/i,
];

const TRACKING_PARAMS = new Set([
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'ref',
  'fbclid',
  'gclid',
  'igsh',
  'igshid',
]);

export function normalizeTitle(raw: string | undefined): string {
  if (!raw) return '';
  return raw
    .toLowerCase()
    .replace(/[™®©]/g, '')
    .replace(/['"`“”‘’]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

export function normalizeUrl(raw: string | undefined): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return '';
  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const pathname = parsed.pathname.replace(/\/+$/, '');
    const keptParams: string[] = [];
    parsed.searchParams.forEach((value, key) => {
      if (!TRACKING_PARAMS.has(key.toLowerCase())) {
        keptParams.push(`${key.toLowerCase()}=${value}`);
      }
    });
    keptParams.sort();
    const query = keptParams.length > 0 ? `?${keptParams.join('&')}` : '';
    return `${host}${pathname}${query}`.toLowerCase();
  } catch {
    return trimmed.toLowerCase().replace(/\/+$/, '');
  }
}

export function isGenericListingUrl(raw: string | undefined): boolean {
  if (!raw) return true;
  const trimmed = raw.trim();
  if (!trimmed.startsWith('https://')) return true;
  try {
    const parsed = new URL(trimmed);
    const pathname = parsed.pathname.replace(/\/+$/, '');
    if (!pathname) return true;
    return GENERIC_URL_PATTERNS.some((re) => re.test(pathname));
  } catch {
    return true;
  }
}

export function isSameCertificate(
  a: { title: string; url?: string },
  b: { title: string; url?: string },
): boolean {
  const titleA = normalizeTitle(a.title);
  const titleB = normalizeTitle(b.title);
  if (titleA && titleB && titleA === titleB) return true;

  if (!isGenericListingUrl(a.url) && !isGenericListingUrl(b.url)) {
    const urlA = normalizeUrl(a.url);
    const urlB = normalizeUrl(b.url);
    if (urlA && urlB && urlA === urlB) return true;
  }
  return false;
}

export function isSameProject(
  a: { title: string; url?: string },
  b: { title: string; url?: string },
): boolean {
  const titleA = normalizeTitle(a.title);
  const titleB = normalizeTitle(b.title);
  if (titleA && titleB && titleA === titleB) return true;

  if (!isGenericListingUrl(a.url) && !isGenericListingUrl(b.url)) {
    const urlA = normalizeUrl(a.url);
    const urlB = normalizeUrl(b.url);
    if (urlA && urlB && urlA === urlB) return true;
  }
  return false;
}

function certScore(c: CertificateGoal): number {
  const statusRank: Record<CertificateGoal['status'], number> = {
    earned: 400,
    scheduled: 300,
    studying: 200,
    wishlist: 100,
  };
  return (
    (statusRank[c.status] ?? 0) +
    Math.min(100, c.progress) +
    (c.hoursLogged > 0 ? 40 : 0) +
    (c.url && c.url.startsWith('https://') ? 30 : 0) +
    (c.targetDate ? 20 : 0) +
    (c.costNote ? 5 : 0) +
    Math.min(20, Math.floor((c.notes?.length ?? 0) / 10))
  );
}

function projectScore(p: ProjectIdea): number {
  const statusRank: Record<ProjectIdea['status'], number> = {
    built: 400,
    building: 250,
    idea: 100,
  };
  return (
    (statusRank[p.status] ?? 0) +
    Math.min(100, p.progress) +
    (p.url && p.url.startsWith('https://') ? 30 : 0) +
    (p.stack ? 15 : 0) +
    (p.category ? 10 : 0) +
    Math.min(20, Math.floor((p.notes?.length ?? 0) / 10))
  );
}

function createdMillis(item: { createdAt?: unknown }): number {
  const ts = item.createdAt;
  if (!ts) return Number.MAX_SAFE_INTEGER;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (ts instanceof Date) return ts.getTime();
  return Number.MAX_SAFE_INTEGER;
}

export interface DedupePlan<T> {
  duplicateIds: string[];
  duplicateGroups: Array<{ keep: T; remove: T[] }>;
}

function buildDedupePlan<T extends { id: string; createdAt?: unknown }>(
  items: T[],
  isSame: (a: T, b: T) => boolean,
  score: (item: T) => number,
): DedupePlan<T> {
  const groups: T[][] = [];
  for (const item of items) {
    const match = groups.find((group) => group.some((member) => isSame(member, item)));
    if (match) {
      match.push(item);
    } else {
      groups.push([item]);
    }
  }

  const duplicateGroups: Array<{ keep: T; remove: T[] }> = [];
  const duplicateIds: string[] = [];

  for (const group of groups) {
    if (group.length < 2) continue;
    const sorted = [...group].sort((a, b) => {
      const diff = score(b) - score(a);
      if (diff !== 0) return diff;
      return createdMillis(a) - createdMillis(b);
    });
    const [keep, ...remove] = sorted;
    duplicateGroups.push({ keep, remove });
    for (const rem of remove) duplicateIds.push(rem.id);
  }

  return { duplicateIds, duplicateGroups };
}

export function planCertificateDedupe(certs: CertificateGoal[]): DedupePlan<CertificateGoal> {
  return buildDedupePlan(certs, isSameCertificate, certScore);
}

export function planProjectDedupe(projects: ProjectIdea[]): DedupePlan<ProjectIdea> {
  return buildDedupePlan(projects, isSameProject, projectScore);
}

export function findDuplicateCertificate(
  candidate: { title: string; url?: string },
  existing: CertificateGoal[],
  ignoreId?: string,
): CertificateGoal | undefined {
  return existing.find((item) => item.id !== ignoreId && isSameCertificate(item, candidate));
}

export function findDuplicateProject(
  candidate: { title: string; url?: string },
  existing: ProjectIdea[],
  ignoreId?: string,
): ProjectIdea | undefined {
  return existing.find((item) => item.id !== ignoreId && isSameProject(item, candidate));
}

export function filterUniqueBatch<T extends { title: string; url?: string }>(
  candidates: T[],
  existing: Array<{ title: string; url?: string }>,
  isSame: (a: { title: string; url?: string }, b: { title: string; url?: string }) => boolean,
): { unique: T[]; skippedCount: number } {
  const unique: T[] = [];
  const seen: Array<{ title: string; url?: string }> = [...existing];
  let skippedCount = 0;

  for (const item of candidates) {
    if (!item.title?.trim()) {
      skippedCount += 1;
      continue;
    }
    if (seen.some((prev) => isSame(prev, item))) {
      skippedCount += 1;
      continue;
    }
    unique.push(item);
    seen.push(item);
  }

  return { unique, skippedCount };
}
