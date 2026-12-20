export type Priority = 'now' | 'next' | 'later';
export type TaskStatus = 'open' | 'done';
export type FilterTab = 'all' | 'today' | 'upcoming' | 'done';

export interface Task {
  id: string;
  title: string;
  notes: string;
  priority: Priority;
  dueAt: string | null;
  reminderOffsetMin: number | null;
  tag: string | null;
  status: TaskStatus;
  createdAt: string;
  updatedAt?: string;
  completedAt: string | null;
  remindedAt: string | null;
  deletedAt?: string | null;
  order?: number;
}

export interface NewTaskInput {
  title: string;
  notes?: string;
  priority?: Priority;
  dueAt?: string | null;
  reminderOffsetMin?: number | null;
  tag?: string | null;
}

export interface EffectiveHeat {
  lane: Priority;
  basePriority: Priority;
  /** Thermal intensity from 0 (coolest) to 1 (hottest/overdue) */
  intensity: number;
  isOverdue: boolean;
  /** True when approaching deadline has automatically elevated the task's lane */
  warmedUp: boolean;
  accentVar: string;
  fgVar: string;
  bgVar: string;
  glowVar: string;
}

export const REMINDER_OFFSETS: Array<{ label: string; value: number | null }> = [
  { label: 'No reminder', value: null },
  { label: 'At due time', value: 0 },
  { label: '10 min before', value: 10 },
  { label: '1 hour before', value: 60 },
  { label: '1 day before', value: 1440 },
];
