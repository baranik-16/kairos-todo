import { addDays, format, isBefore } from 'date-fns';

export interface SplitDateTime {
  date: string; // YYYY-MM-DD or ''
  time: string; // HH:mm or ''
}

export function splitIsoToDateTime(iso: string | null): SplitDateTime {
  if (!iso) return { date: '', time: '' };
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return { date: '', time: '' };
  return {
    date: format(d, 'yyyy-MM-dd'),
    time: format(d, 'HH:mm'),
  };
}

/**
 * Combines separate HTML date (`YYYY-MM-DD`) and time (`HH:mm`) inputs into an ISO string.
 * - If date is given without time, defaults to 18:00.
 * - If time is given without date, defaults to today (or tomorrow if that time already passed).
 * - If both are empty, returns null.
 */
export function combineDateTimeToIso(
  dateStr: string,
  timeStr: string,
  now: Date = new Date(),
): string | null {
  const cleanDate = dateStr.trim();
  const cleanTime = timeStr.trim();

  if (!cleanDate && !cleanTime) return null;

  let targetDateStr = cleanDate;
  const targetTimeStr = cleanTime || '18:00';

  if (!targetDateStr) {
    const todayStr = format(now, 'yyyy-MM-dd');
    const candidate = new Date(`${todayStr}T${targetTimeStr}`);
    if (!Number.isNaN(candidate.getTime()) && isBefore(candidate, now)) {
      targetDateStr = format(addDays(now, 1), 'yyyy-MM-dd');
    } else {
      targetDateStr = todayStr;
    }
  }

  const combined = new Date(`${targetDateStr}T${targetTimeStr}`);
  if (Number.isNaN(combined.getTime())) return null;
  return combined.toISOString();
}
