export function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayStr(): string {
  return toDateStr(new Date());
}

export function addDaysStr(daysOffset: number, baseDate = new Date()): string {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + daysOffset);
  return toDateStr(d);
}

export function parseDateStr(dateStr: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function diffDaysFromToday(dateStr: string): number {
  const target = parseDateStr(dateStr);
  if (!target) return 9999;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatShortDate(dateStr: string): string {
  const d = parseDateStr(dateStr);
  if (!d) return dateStr || 'No date';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatWeekdayShort(dateStr: string): string {
  const d = parseDateStr(dateStr);
  if (!d) return '';
  return d.toLocaleDateString('en-US', { weekday: 'short' });
}

export function formatRelativeDue(dateStr: string): string {
  if (!dateStr) return 'No date';
  const diff = diffDaysFromToday(dateStr);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  if (diff > 1) return `In ${diff}d`;
  return `${Math.abs(diff)}d overdue`;
}

export function isDateInRange(dayStr: string, startStr: string, endStr: string): boolean {
  if (!startStr) return false;
  const end = endStr && endStr >= startStr ? endStr : startStr;
  return dayStr >= startStr && dayStr <= end;
}

export function buildNext30Days(): Array<{
  dateStr: string;
  dayNum: number;
  monthShort: string;
  weekdayShort: string;
  isToday: boolean;
  isWeekend: boolean;
  offset: number;
}> {
  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Array.from({ length: 30 }, (_, offset) => {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + offset);
    const dow = d.getDay();
    return {
      dateStr: toDateStr(d),
      dayNum: d.getDate(),
      monthShort: d.toLocaleDateString('en-US', { month: 'short' }),
      weekdayShort: d.toLocaleDateString('en-US', { weekday: 'short' }),
      isToday: offset === 0,
      isWeekend: dow === 0 || dow === 6,
      offset,
    };
  });
}
