import type { CertificateGoal, ProjectDifficulty, ProjectIdea } from '../types';

export type PriceBucket = 'all' | 'free' | 'free_prep' | 'paid' | 'unknown';
export type LengthBucket = 'all' | 'short' | 'medium' | 'long' | 'unknown';
export type CertSortOption =
  | 'default'
  | 'provider_asc'
  | 'title_asc'
  | 'price_asc'
  | 'price_desc'
  | 'length_asc'
  | 'length_desc'
  | 'progress_desc'
  | 'progress_asc'
  | 'target_asc';

export type ProjectSortOption =
  | 'default'
  | 'title_asc'
  | 'category_asc'
  | 'difficulty_asc'
  | 'difficulty_desc'
  | 'progress_desc'
  | 'progress_asc';

export interface ParsedCost {
  bucket: Exclude<PriceBucket, 'all'>;
  numericValue: number | null;
  label: string;
}

export function parseCertificateCost(cert: CertificateGoal): ParsedCost {
  const raw = `${cert.costNote || ''} `.trim();
  const lower = raw.toLowerCase();
  const notesLower = (cert.notes || '').toLowerCase();

  const amountMatch = raw.match(/\$\s*(\d+(?:,\d{3})*(?:\.\d+)?)/);
  const euroMatch = raw.match(/[€£]\s*(\d+(?:,\d{3})*(?:\.\d+)?)/);
  const parsedAmount = amountMatch
    ? parseFloat(amountMatch[1].replace(/,/g, ''))
    : euroMatch
      ? parseFloat(euroMatch[1].replace(/,/g, ''))
      : null;

  if (lower.includes('free prep') || (lower.includes('free') && lower.includes('paid'))) {
    return {
      bucket: 'free_prep',
      numericValue: parsedAmount,
      label: 'Free prep / Paid exam',
    };
  }

  if (parsedAmount !== null) {
    if (parsedAmount === 0) {
      return { bucket: 'free', numericValue: 0, label: 'Free' };
    }
    return {
      bucket: 'paid',
      numericValue: parsedAmount,
      label: raw,
    };
  }

  if (/\bfree\b/.test(lower)) {
    return { bucket: 'free', numericValue: 0, label: raw || 'Free' };
  }

  if (/\bpaid\b|\bexam\b|\/mo\b|subscription/.test(lower)) {
    return { bucket: 'paid', numericValue: null, label: raw || 'Paid' };
  }

  if (!raw && /\bfree\b/.test(notesLower) && !/\bpaid\b|\$\d+/.test(notesLower)) {
    return { bucket: 'free', numericValue: 0, label: 'Free' };
  }

  return { bucket: 'unknown', numericValue: null, label: '' };
}

export interface ParsedLength {
  bucket: Exclude<LengthBucket, 'all'>;
  hours: number | null;
}

export function parseCertificateLength(cert: CertificateGoal): ParsedLength {
  const text = `${cert.title || ''} ${cert.notes || ''} ${cert.costNote || ''}`;

  // Match ranges like "6-10 hours" or "6–10 hrs" or single values like "2 hours", "1.5 hr", "45 min"
  const hourRange = text.match(/(\d+(?:\.\d+)?)\s*(?:-|–|—|to)\s*(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\b/i);
  if (hourRange) {
    const low = parseFloat(hourRange[1]);
    const high = parseFloat(hourRange[2]);
    const avg = (low + high) / 2;
    return { bucket: classifyHours(avg), hours: avg };
  }

  const singleHour = text.match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b/i);
  if (singleHour) {
    const val = parseFloat(singleHour[1]);
    if (val > 0 && val <= 2000) {
      return { bucket: classifyHours(val), hours: val };
    }
  }

  const minMatch = text.match(/(\d+)\s*(?:minutes?|mins?)\b/i);
  if (minMatch) {
    const hrs = parseFloat(minMatch[1]) / 60;
    if (hrs > 0) {
      return { bucket: classifyHours(hrs), hours: Math.round(hrs * 100) / 100 };
    }
  }

  if (cert.hoursLogged > 0) {
    return { bucket: classifyHours(cert.hoursLogged), hours: cert.hoursLogged };
  }

  return { bucket: 'unknown', hours: null };
}

function classifyHours(hours: number): Exclude<LengthBucket, 'all' | 'unknown'> {
  if (hours <= 2) return 'short';
  if (hours <= 10) return 'medium';
  return 'long';
}

export function compareCertificates(
  a: CertificateGoal,
  b: CertificateGoal,
  sort: CertSortOption,
): number {
  switch (sort) {
    case 'provider_asc': {
      const p = a.provider.localeCompare(b.provider);
      return p !== 0 ? p : a.title.localeCompare(b.title);
    }
    case 'title_asc':
      return a.title.localeCompare(b.title);
    case 'price_asc': {
      const pa = parseCertificateCost(a).numericValue;
      const pb = parseCertificateCost(b).numericValue;
      if (pa === null && pb === null) return a.title.localeCompare(b.title);
      if (pa === null) return 1;
      if (pb === null) return -1;
      return pa !== pb ? pa - pb : a.title.localeCompare(b.title);
    }
    case 'price_desc': {
      const pa = parseCertificateCost(a).numericValue;
      const pb = parseCertificateCost(b).numericValue;
      if (pa === null && pb === null) return a.title.localeCompare(b.title);
      if (pa === null) return 1;
      if (pb === null) return -1;
      return pa !== pb ? pb - pa : a.title.localeCompare(b.title);
    }
    case 'length_asc': {
      const la = parseCertificateLength(a).hours;
      const lb = parseCertificateLength(b).hours;
      if (la === null && lb === null) return a.title.localeCompare(b.title);
      if (la === null) return 1;
      if (lb === null) return -1;
      return la !== lb ? la - lb : a.title.localeCompare(b.title);
    }
    case 'length_desc': {
      const la = parseCertificateLength(a).hours;
      const lb = parseCertificateLength(b).hours;
      if (la === null && lb === null) return a.title.localeCompare(b.title);
      if (la === null) return 1;
      if (lb === null) return -1;
      return la !== lb ? lb - la : a.title.localeCompare(b.title);
    }
    case 'progress_desc':
      return b.progress !== a.progress ? b.progress - a.progress : a.title.localeCompare(b.title);
    case 'progress_asc':
      return a.progress !== b.progress ? a.progress - b.progress : a.title.localeCompare(b.title);
    case 'target_asc': {
      if (a.targetDate && b.targetDate) {
        const d = a.targetDate.localeCompare(b.targetDate);
        return d !== 0 ? d : a.title.localeCompare(b.title);
      }
      if (a.targetDate) return -1;
      if (b.targetDate) return 1;
      return a.title.localeCompare(b.title);
    }
    case 'default':
    default: {
      if (a.targetDate && b.targetDate) {
        const d = a.targetDate.localeCompare(b.targetDate);
        return d !== 0 ? d : a.title.localeCompare(b.title);
      }
      if (a.targetDate) return -1;
      if (b.targetDate) return 1;
      return a.title.localeCompare(b.title);
    }
  }
}

const DIFFICULTY_RANK: Record<ProjectDifficulty, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

export function compareProjects(
  a: ProjectIdea,
  b: ProjectIdea,
  sort: ProjectSortOption,
): number {
  switch (sort) {
    case 'title_asc':
      return a.title.localeCompare(b.title);
    case 'category_asc': {
      const ca = a.category || 'zzz';
      const cb = b.category || 'zzz';
      const diff = ca.localeCompare(cb);
      return diff !== 0 ? diff : a.title.localeCompare(b.title);
    }
    case 'difficulty_asc': {
      const diff = DIFFICULTY_RANK[a.difficulty] - DIFFICULTY_RANK[b.difficulty];
      return diff !== 0 ? diff : a.title.localeCompare(b.title);
    }
    case 'difficulty_desc': {
      const diff = DIFFICULTY_RANK[b.difficulty] - DIFFICULTY_RANK[a.difficulty];
      return diff !== 0 ? diff : a.title.localeCompare(b.title);
    }
    case 'progress_desc':
      return b.progress !== a.progress ? b.progress - a.progress : a.title.localeCompare(b.title);
    case 'progress_asc':
      return a.progress !== b.progress ? a.progress - b.progress : a.title.localeCompare(b.title);
    case 'default':
    default: {
      const rank = (s: ProjectIdea['status']) => (s === 'building' ? 0 : s === 'idea' ? 1 : 2);
      const diff = rank(a.status) - rank(b.status);
      return diff !== 0 ? diff : a.title.localeCompare(b.title);
    }
  }
}

export function formatEstimatedHours(hours: number | null): string {
  if (hours === null) return '';
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  const rounded = Math.round(hours * 10) / 10;
  return `${rounded}h`;
}
