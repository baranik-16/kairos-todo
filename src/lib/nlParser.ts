import {
  addDays,
  addHours,
  addMinutes,
  isBefore,
  nextDay,
  setHours,
  setMilliseconds,
  setMinutes,
  setSeconds,
  type Day,
} from 'date-fns';
import type { Priority } from '@/features/tasks/types';

export interface ParsedQuickTask {
  title: string;
  priority: Priority | null;
  dueAt: string | null;
  reminderOffsetMin: number | null;
  tag: string | null;
}

const WEEKDAYS: Record<string, Day> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tues: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thur: 4,
  thurs: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  sept: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

function cleanTime(date: Date, hours: number, minutes: number): Date {
  return setMilliseconds(setSeconds(setMinutes(setHours(date, hours), minutes), 0), 0);
}

/**
 * Tiny hand-written natural-language parser for Quick Add.
 * Examples:
 *   "call mom tomorrow 6pm !now #family"
 *   "submit compiler lab in 2h #cs @10m"
 *   "review slides fri 10:30am !next"
 */
export function parseQuickAdd(input: string, now: Date = new Date()): ParsedQuickTask {
  let working = input;
  let priority: Priority | null = null;
  let tag: string | null = null;
  let reminderOffsetMin: number | null = null;

  // 1. Priority token: !now / !next / !later / !urgent / !high / !low
  working = working.replace(
    /(?:^|\s)!(now|urgent|high|next|med|medium|later|low)\b/i,
    (_, raw: string) => {
      const lower = raw.toLowerCase();
      if (lower === 'now' || lower === 'urgent' || lower === 'high') priority = 'now';
      else if (lower === 'next' || lower === 'med' || lower === 'medium') priority = 'next';
      else priority = 'later';
      return ' ';
    },
  );

  // 2. Tag token: #family, #work, #cs-401
  working = working.replace(/(?:^|\s)#([a-z0-9][a-z0-9_-]{0,20})/i, (_, raw: string) => {
    tag = raw.toLowerCase();
    return ' ';
  });

  // 3. Reminder shorthand: @at, @10m, @1h, @1d
  working = working.replace(/(?:^|\s)@(at|0m|10m|1h|60m|1d)\b/i, (_, raw: string) => {
    const lower = raw.toLowerCase();
    if (lower === 'at' || lower === '0m') reminderOffsetMin = 0;
    else if (lower === '10m') reminderOffsetMin = 10;
    else if (lower === '1h' || lower === '60m') reminderOffsetMin = 60;
    else if (lower === '1d') reminderOffsetMin = 1440;
    return ' ';
  });

  let dueDate: Date | null = null;
  let hasExplicitTime = false;

  // 4. Relative duration: "in 15m", "in 30 min", "in 2h", "in 2 hours", "in 3d"
  const relMatch = working.match(
    /\bin\s+(\d{1,3})\s*(m|min|mins|minute|minutes|h|hr|hrs|hour|hours|d|day|days)\b/i,
  );
  if (relMatch) {
    const amount = Number.parseInt(relMatch[1], 10);
    const unit = relMatch[2].toLowerCase();
    if (unit.startsWith('m')) dueDate = addMinutes(now, amount);
    else if (unit.startsWith('h')) dueDate = addHours(now, amount);
    else dueDate = cleanTime(addDays(now, amount), 18, 0);
    hasExplicitTime = !unit.startsWith('d');
    working = working.replace(relMatch[0], ' ');
  }

  // 5. Date keywords: today, tonight, tomorrow/tmrw, next week, weekday, month day
  if (!dueDate) {
    const todayMatch = working.match(/\b(today|tonight)\b/i);
    if (todayMatch) {
      const word = todayMatch[1].toLowerCase();
      dueDate = cleanTime(now, word === 'tonight' ? 20 : 18, 0);
      if (word === 'tonight') hasExplicitTime = true;
      working = working.replace(todayMatch[0], ' ');
    }
  }

  if (!dueDate) {
    const tmrwMatch = working.match(/\b(tomorrow|tmrw|tmr)\b/i);
    if (tmrwMatch) {
      dueDate = cleanTime(addDays(now, 1), 18, 0);
      working = working.replace(tmrwMatch[0], ' ');
    }
  }

  if (!dueDate) {
    const nextWeekMatch = working.match(/\bnext\s+week\b/i);
    if (nextWeekMatch) {
      dueDate = cleanTime(addDays(now, 7), 10, 0);
      working = working.replace(nextWeekMatch[0], ' ');
    }
  }

  if (!dueDate) {
    const weekdayMatch = working.match(
      /\b(?:next\s+|on\s+)?(sun|sunday|mon|monday|tue|tues|tuesday|wed|wednesday|thu|thur|thurs|thursday|fri|friday|sat|saturday)\b/i,
    );
    if (weekdayMatch) {
      const targetDay = WEEKDAYS[weekdayMatch[1].toLowerCase()];
      dueDate = cleanTime(nextDay(now, targetDay), 18, 0);
      working = working.replace(weekdayMatch[0], ' ');
    }
  }

  if (!dueDate) {
    const monthDayMatch = working.match(
      /\b(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)\s+(\d{1,2})\b/i,
    );
    if (monthDayMatch) {
      const monthIdx = MONTHS[monthDayMatch[1].toLowerCase()];
      const dayNum = Number.parseInt(monthDayMatch[2], 10);
      if (dayNum >= 1 && dayNum <= 31) {
        let candidate = cleanTime(new Date(now.getFullYear(), monthIdx, dayNum), 18, 0);
        if (isBefore(candidate, now)) {
          candidate = cleanTime(new Date(now.getFullYear() + 1, monthIdx, dayNum), 18, 0);
        }
        dueDate = candidate;
        working = working.replace(monthDayMatch[0], ' ');
      }
    }
  }

  // 6. Time of day: 5pm, 5:30pm, 18:30, noon, morning, afternoon, evening
  const clock12Match = working.match(/\b(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)\b/i);
  if (clock12Match) {
    let hour = Number.parseInt(clock12Match[1], 10);
    const minute = clock12Match[2] ? Number.parseInt(clock12Match[2], 10) : 0;
    const meridiem = clock12Match[3].toLowerCase();
    if (hour >= 1 && hour <= 12 && minute >= 0 && minute <= 59) {
      if (meridiem === 'pm' && hour < 12) hour += 12;
      if (meridiem === 'am' && hour === 12) hour = 0;

      const base = dueDate ?? now;
      let candidate = cleanTime(base, hour, minute);
      if (!dueDate && isBefore(candidate, now)) {
        candidate = addDays(candidate, 1);
      }
      dueDate = candidate;
      hasExplicitTime = true;
      working = working.replace(clock12Match[0], ' ');
    }
  } else {
    const clock24Match = working.match(/\b(?:at\s+)?([01]?\d|2[0-3]):([0-5]\d)\b/i);
    if (clock24Match) {
      const hour = Number.parseInt(clock24Match[1], 10);
      const minute = Number.parseInt(clock24Match[2], 10);
      const base = dueDate ?? now;
      let candidate = cleanTime(base, hour, minute);
      if (!dueDate && isBefore(candidate, now)) {
        candidate = addDays(candidate, 1);
      }
      dueDate = candidate;
      hasExplicitTime = true;
      working = working.replace(clock24Match[0], ' ');
    } else {
      const namedTimeMatch = working.match(/\b(noon|morning|afternoon|evening)\b/i);
      if (namedTimeMatch) {
        const word = namedTimeMatch[1].toLowerCase();
        const hour =
          word === 'morning' ? 9 : word === 'noon' ? 12 : word === 'afternoon' ? 15 : 18;
        const base = dueDate ?? now;
        let candidate = cleanTime(base, hour, 0);
        if (!dueDate && isBefore(candidate, now)) {
          candidate = addDays(candidate, 1);
        }
        dueDate = candidate;
        hasExplicitTime = true;
        working = working.replace(namedTimeMatch[0], ' ');
      }
    }
  }

  // Auto-arm a helpful 10-minute reminder when a concrete time was supplied
  if (dueDate && hasExplicitTime && reminderOffsetMin === null) {
    reminderOffsetMin = 10;
  }

  const cleanedTitle = working.replace(/\s{2,}/g, ' ').trim();

  return {
    title: cleanedTitle || input.trim(),
    priority,
    dueAt: dueDate ? dueDate.toISOString() : null,
    reminderOffsetMin,
    tag,
  };
}
