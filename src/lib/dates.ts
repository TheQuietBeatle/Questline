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

export interface CalendarDay {
  dateStr: string;
  dayNum: number;
  monthShort: string;
  weekdayShort: string;
  isToday: boolean;
  isPast: boolean;
  isWeekend: boolean;
  offset: number;
}

export interface CalendarMonthBlock {
  key: string;
  label: string;
  monthShort: string;
  year: number;
  monthIndex: number;
  leading: number;
  trailing: number;
  days: CalendarDay[];
}

export function clampMonthCount(months: number): number {
  const n = Math.round(Number(months));
  if (!Number.isFinite(n)) return 1;
  return Math.max(1, Math.min(6, n));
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

export function buildCalendarMonths(monthCount: number): CalendarMonthBlock[] {
  const count = clampMonthCount(monthCount);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = toDateStr(today);
  const months: CalendarMonthBlock[] = [];

  for (let i = 0; i < count; i += 1) {
    const first = new Date(today.getFullYear(), today.getMonth() + i, 1);
    const year = first.getFullYear();
    const monthIndex = first.getMonth();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const leading = first.getDay();
    const trailing = (7 - ((leading + daysInMonth) % 7)) % 7;
    const monthShort = first.toLocaleDateString('en-US', { month: 'short' });
    const label = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const days: CalendarDay[] = [];

    for (let dayNum = 1; dayNum <= daysInMonth; dayNum += 1) {
      const d = new Date(year, monthIndex, dayNum);
      const dateStr = toDateStr(d);
      const dow = d.getDay();
      const offset = Math.round((d.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
      days.push({
        dateStr,
        dayNum,
        monthShort,
        weekdayShort: d.toLocaleDateString('en-US', { weekday: 'short' }),
        isToday: dateStr === todayKey,
        isPast: dateStr < todayKey,
        isWeekend: dow === 0 || dow === 6,
        offset,
      });
    }

    months.push({
      key: `${year}-${String(monthIndex + 1).padStart(2, '0')}`,
      label,
      monthShort,
      year,
      monthIndex,
      leading,
      trailing,
      days,
    });
  }

  return months;
}

export function getRangeDaysAhead(monthCount: number): number {
  const months = buildCalendarMonths(monthCount);
  const lastMonth = months[months.length - 1];
  const lastDay = lastMonth?.days[lastMonth.days.length - 1];
  if (!lastDay) return 30;
  return Math.max(30, lastDay.offset + 1);
}

