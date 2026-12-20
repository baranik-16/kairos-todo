import {
  differenceInCalendarDays,
  differenceInMinutes,
  isAfter,
  isBefore,
  isToday,
  startOfDay,
  subDays,
} from 'date-fns';
import type {
  EffectiveHeat,
  FilterTab,
  Priority,
  Task,
} from '@/features/tasks/types';

const PRIORITY_RANK: Record<Priority, number> = {
  now: 0,
  next: 1,
  later: 2,
};

function heatTokens(lane: Priority) {
  switch (lane) {
    case 'now':
      return {
        accentVar: 'var(--heat-now)',
        fgVar: 'var(--heat-now-fg)',
        bgVar: 'var(--heat-now-bg)',
        glowVar: 'var(--heat-now-glow)',
      };
    case 'next':
      return {
        accentVar: 'var(--heat-next)',
        fgVar: 'var(--heat-next-fg)',
        bgVar: 'var(--heat-next-bg)',
        glowVar: 'var(--heat-next-glow)',
      };
    case 'later':
      return {
        accentVar: 'var(--heat-later)',
        fgVar: 'var(--heat-later-fg)',
        bgVar: 'var(--heat-later-bg)',
        glowVar: 'var(--heat-later-glow)',
      };
  }
}

/**
 * Computes a task's dynamic colour temperature ("heat").
 * As a deadline draws near, even a "Later" task gently warms into "Next" and then "Now".
 */
export function computeEffectiveHeat(
  task: Task,
  now: Date = new Date(),
): EffectiveHeat {
  if (task.status === 'done') {
    const tokens = heatTokens(task.priority);
    return {
      lane: task.priority,
      basePriority: task.priority,
      intensity: 0.15,
      isOverdue: false,
      warmedUp: false,
      ...tokens,
    };
  }

  let lane: Priority = task.priority;
  let intensity =
    task.priority === 'now' ? 0.78 : task.priority === 'next' ? 0.5 : 0.24;
  let isOverdue = false;

  if (task.dueAt) {
    const due = new Date(task.dueAt);
    if (!Number.isNaN(due.getTime())) {
      const diffMin = differenceInMinutes(due, now);

      if (diffMin < 0) {
        lane = 'now';
        intensity = 1;
        isOverdue = true;
      } else if (diffMin <= 180) {
        // Within 3 hours -> heats up to Now
        lane = 'now';
        intensity = 0.86 + (1 - diffMin / 180) * 0.12;
      } else if (diffMin <= 1440) {
        // Within 24 hours -> Later warms into Next; Next gets warmer
        if (lane === 'later') {
          lane = 'next';
        }
        intensity = Math.max(intensity, lane === 'now' ? 0.84 : 0.66);
      } else if (diffMin <= 2880) {
        // Within 48 hours -> subtle warming
        intensity = Math.max(intensity, 0.38);
      }
    }
  }

  const warmedUp = PRIORITY_RANK[lane] < PRIORITY_RANK[task.priority];
  return {
    lane,
    basePriority: task.priority,
    intensity,
    isOverdue,
    warmedUp,
    ...heatTokens(lane),
  };
}

/**
 * Auto-prioritised ordering:
 * 1. Overdue tasks float to the top
 * 2. Effective priority (Now -> Next -> Later)
 * 3. Due time ascending (dated before undated)
 * 4. Manual order (if set) -> Creation time ascending
 */
export function sortTasksByHeat(tasks: Task[], now: Date = new Date()): Task[] {
  return [...tasks].sort((a, b) => {
    const heatA = computeEffectiveHeat(a, now);
    const heatB = computeEffectiveHeat(b, now);

    if (heatA.isOverdue !== heatB.isOverdue) {
      return heatA.isOverdue ? -1 : 1;
    }

    const rankDiff = PRIORITY_RANK[heatA.lane] - PRIORITY_RANK[heatB.lane];
    if (rankDiff !== 0) return rankDiff;

    const dueA = a.dueAt ? new Date(a.dueAt).getTime() : Number.POSITIVE_INFINITY;
    const dueB = b.dueAt ? new Date(b.dueAt).getTime() : Number.POSITIVE_INFINITY;
    if (dueA !== dueB) return dueA - dueB;

    if (typeof a.order === 'number' && typeof b.order === 'number' && a.order !== b.order) {
      return a.order - b.order;
    }

    return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
  });
}

export interface LaneBuckets {
  now: Task[];
  next: Task[];
  later: Task[];
}

export function filterTasks(
  tasks: Task[],
  filter: FilterTab,
  tag: string | null,
  searchQuery: string,
  now: Date = new Date(),
): Task[] {
  const q = searchQuery.trim().toLowerCase();
  const todayStart = startOfDay(now);

  return tasks.filter((task) => {
    if (task.deletedAt) return false;
    if (tag && task.tag?.toLowerCase() !== tag.toLowerCase()) {
      return false;
    }

    if (q) {
      const hay = `${task.title} ${task.notes} ${task.tag ?? ''}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }

    if (filter === 'done') {
      return task.status === 'done';
    }

    if (task.status === 'done') {
      return false;
    }

    if (filter === 'all') {
      return true;
    }

    if (filter === 'today') {
      const heat = computeEffectiveHeat(task, now);
      if (heat.isOverdue || heat.lane === 'now') return true;
      if (!task.dueAt) return true;
      const due = new Date(task.dueAt);
      return isToday(due) || isBefore(due, todayStart);
    }

    if (filter === 'upcoming') {
      if (!task.dueAt) return false;
      const due = new Date(task.dueAt);
      return isAfter(due, now) && !isToday(due);
    }

    return true;
  });
}

export function groupTasksIntoLanes(
  tasks: Task[],
  now: Date = new Date(),
): LaneBuckets {
  const sorted = sortTasksByHeat(tasks, now);
  const buckets: LaneBuckets = { now: [], next: [], later: [] };

  for (const task of sorted) {
    const { lane } = computeEffectiveHeat(task, now);
    buckets[lane].push(task);
  }

  return buckets;
}

export interface TaskStats {
  completedToday: number;
  streak: number;
  upcoming: number;
  dueToday: number;
  overdue: number;
  activeNowCount: number;
}

export function computeTaskStats(tasks: Task[], now: Date = new Date()): TaskStats {
  let completedToday = 0;
  let upcoming = 0;
  let dueToday = 0;
  let overdue = 0;
  let activeNowCount = 0;

  const completedDayKeys = new Set<string>();

  for (const task of tasks) {
    if (task.deletedAt) continue;
    if (task.status === 'done' && task.completedAt) {
      const completedDate = new Date(task.completedAt);
      if (!Number.isNaN(completedDate.getTime())) {
        if (isToday(completedDate)) completedToday += 1;
        completedDayKeys.add(startOfDay(completedDate).toISOString());
      }
      continue;
    }

    if (task.status === 'open') {
      const heat = computeEffectiveHeat(task, now);
      if (heat.lane === 'now') activeNowCount += 1;
      if (heat.isOverdue) {
        overdue += 1;
      } else if (task.dueAt) {
        const due = new Date(task.dueAt);
        if (isToday(due)) {
          dueToday += 1;
        } else if (isAfter(due, now)) {
          upcoming += 1;
        }
      }
    }
  }

  // Calculate consecutive day streak (counting from today or yesterday)
  let streak = 0;
  let cursor = startOfDay(now);
  if (!completedDayKeys.has(cursor.toISOString())) {
    cursor = subDays(cursor, 1);
  }
  while (completedDayKeys.has(cursor.toISOString())) {
    streak += 1;
    cursor = subDays(cursor, 1);
  }

  return {
    completedToday,
    streak,
    upcoming,
    dueToday,
    overdue,
    activeNowCount,
  };
}

export function formatDueSummary(dueAt: string | null, now: Date = new Date()): string | null {
  if (!dueAt) return null;
  const due = new Date(dueAt);
  if (Number.isNaN(due.getTime())) return null;

  const diffMin = differenceInMinutes(due, now);
  const timeStr = due.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

  if (diffMin < 0) {
    const absMin = Math.abs(diffMin);
    if (absMin < 60) return `${absMin}m overdue`;
    const hours = Math.round(absMin / 60);
    if (hours < 24) return `${hours}h overdue`;
    const days = Math.abs(differenceInCalendarDays(due, now));
    return `${days}d overdue`;
  }

  if (diffMin <= 60) {
    return diffMin <= 1 ? 'Due now' : `In ${diffMin}m`;
  }

  const dayDiff = differenceInCalendarDays(due, now);
  if (dayDiff === 0) return `Today, ${timeStr}`;
  if (dayDiff === 1) return `Tomorrow, ${timeStr}`;
  if (dayDiff < 7) {
    const weekday = due.toLocaleDateString([], { weekday: 'short' });
    return `${weekday}, ${timeStr}`;
  }

  const datePart = due.toLocaleDateString([], { month: 'short', day: 'numeric' });
  return `${datePart}, ${timeStr}`;
}
