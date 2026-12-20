import { addDays, addHours, addMinutes, setHours, setMinutes, subHours } from 'date-fns';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { NewTaskInput, Priority, Task } from '@/features/tasks/types';

function createSeedTasks(): Task[] {
  const now = new Date();
  const iso = (d: Date) => d.toISOString();

  return [
    {
      id: 'seed-1',
      title: 'Finalize portfolio case study visuals',
      notes: 'Export light & dark screens and double-check contrast ratios before sharing.',
      priority: 'now',
      dueAt: iso(addMinutes(now, 75)),
      reminderOffsetMin: 10,
      tag: 'portfolio',
      status: 'open',
      createdAt: iso(subHours(now, 5)),
      completedAt: null,
      remindedAt: null,
      order: 0,
    },
    {
      id: 'seed-2',
      title: 'Submit final-year capstone abstract',
      notes: 'Upload PDF to the department portal and CC advisor.',
      priority: 'now',
      dueAt: iso(subHours(now, 1)),
      reminderOffsetMin: 10,
      tag: 'uni',
      status: 'open',
      createdAt: iso(subHours(now, 14)),
      completedAt: null,
      remindedAt: iso(subHours(now, 2)),
      order: 1,
    },
    {
      id: 'seed-3',
      title: 'Call Mom about weekend travel plans',
      notes: 'Confirm train arrival time.',
      priority: 'next',
      dueAt: iso(addHours(now, 5)),
      reminderOffsetMin: 60,
      tag: 'family',
      status: 'open',
      createdAt: iso(subHours(now, 3)),
      completedAt: null,
      remindedAt: null,
      order: 2,
    },
    {
      id: 'seed-4',
      title: 'Review distributed systems lecture notes',
      notes: 'Focus on Raft leader election and log compaction diagrams.',
      priority: 'later',
      dueAt: iso(setMinutes(setHours(addDays(now, 1), 17), 0)),
      reminderOffsetMin: 60,
      tag: 'uni',
      status: 'open',
      createdAt: iso(subHours(now, 2)),
      completedAt: null,
      remindedAt: null,
      order: 3,
    },
    {
      id: 'seed-5',
      title: 'Pick up specialty coffee beans & oat milk',
      notes: '',
      priority: 'later',
      dueAt: iso(setMinutes(setHours(addDays(now, 3), 11), 0)),
      reminderOffsetMin: null,
      tag: 'errands',
      status: 'open',
      createdAt: iso(subHours(now, 1)),
      completedAt: null,
      remindedAt: null,
      order: 4,
    },
  ];
}

interface TaskStoreState {
  tasks: Task[];
  hasSeeded: boolean;
  chimeEnabled: boolean;
  add: (input: NewTaskInput) => Task;
  update: (id: string, patch: Partial<Omit<Task, 'id' | 'createdAt'>>) => void;
  toggle: (id: string) => void;
  remove: (id: string) => void;
  snooze: (id: string, minutes?: number) => void;
  reorder: (sourceId: string, targetId: string) => void;
  markReminded: (id: string) => void;
  clearCompleted: () => void;
  rescheduleOverdueToToday: () => number;
  toggleChime: () => void;
  exportJSON: () => string;
  importJSON: (raw: string) => { ok: boolean; count: number; error?: string };
}

function isValidPriority(value: unknown): value is Priority {
  return value === 'now' || value === 'next' || value === 'later';
}

function sanitizeImportedTask(raw: unknown, idx: number): Task | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.title !== 'string' || !obj.title.trim()) return null;

  return {
    id: typeof obj.id === 'string' && obj.id ? obj.id : crypto.randomUUID(),
    title: obj.title.trim(),
    notes: typeof obj.notes === 'string' ? obj.notes : '',
    priority: isValidPriority(obj.priority) ? obj.priority : 'next',
    dueAt: typeof obj.dueAt === 'string' ? obj.dueAt : null,
    reminderOffsetMin:
      typeof obj.reminderOffsetMin === 'number' ? obj.reminderOffsetMin : null,
    tag: typeof obj.tag === 'string' && obj.tag.trim() ? obj.tag.trim().toLowerCase() : null,
    status: obj.status === 'done' ? 'done' : 'open',
    createdAt:
      typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString(),
    completedAt: typeof obj.completedAt === 'string' ? obj.completedAt : null,
    remindedAt: typeof obj.remindedAt === 'string' ? obj.remindedAt : null,
    order: typeof obj.order === 'number' ? obj.order : idx,
  };
}

export const useTaskStore = create<TaskStoreState>()(
  persist(
    (set, get) => ({
      tasks: createSeedTasks(),
      hasSeeded: true,
      chimeEnabled: false,

      add: (input) => {
        const now = new Date().toISOString();
        const task: Task = {
          id: crypto.randomUUID(),
          title: input.title.trim(),
          notes: input.notes?.trim() ?? '',
          priority: input.priority ?? 'next',
          dueAt: input.dueAt ?? null,
          reminderOffsetMin: input.reminderOffsetMin ?? null,
          tag: input.tag ? input.tag.trim().toLowerCase().replace(/^#/, '') : null,
          status: 'open',
          createdAt: now,
          completedAt: null,
          remindedAt: null,
          order: get().tasks.length,
        };
        set((state) => ({ tasks: [task, ...state.tasks] }));
        return task;
      },

      update: (id, patch) => {
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== id) return task;
            const dueChanged =
              'dueAt' in patch && patch.dueAt !== task.dueAt;
            const offsetChanged =
              'reminderOffsetMin' in patch &&
              patch.reminderOffsetMin !== task.reminderOffsetMin;
            return {
              ...task,
              ...patch,
              remindedAt:
                dueChanged || offsetChanged
                  ? null
                  : (patch.remindedAt !== undefined ? patch.remindedAt : task.remindedAt),
            };
          }),
        }));
      },

      toggle: (id) => {
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== id) return task;
            const nextStatus = task.status === 'open' ? 'done' : 'open';
            return {
              ...task,
              status: nextStatus,
              completedAt: nextStatus === 'done' ? new Date().toISOString() : null,
            };
          }),
        }));
      },

      remove: (id) => {
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== id),
        }));
      },

      snooze: (id, minutes = 10) => {
        const nextDue = addMinutes(new Date(), minutes).toISOString();
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id
              ? {
                  ...task,
                  dueAt: nextDue,
                  reminderOffsetMin: 0,
                  remindedAt: null,
                }
              : task,
          ),
        }));
      },

      reorder: (sourceId, targetId) => {
        if (sourceId === targetId) return;
        set((state) => {
          const list = [...state.tasks];
          const fromIdx = list.findIndex((t) => t.id === sourceId);
          const toIdx = list.findIndex((t) => t.id === targetId);
          if (fromIdx === -1 || toIdx === -1) return state;
          const [moved] = list.splice(fromIdx, 1);
          list.splice(toIdx, 0, moved);
          return {
            tasks: list.map((t, index) => ({ ...t, order: index })),
          };
        });
      },

      markReminded: (id) => {
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id
              ? { ...task, remindedAt: new Date().toISOString() }
              : task,
          ),
        }));
      },

      clearCompleted: () => {
        set((state) => ({
          tasks: state.tasks.filter((task) => task.status !== 'done'),
        }));
      },

      rescheduleOverdueToToday: () => {
        const now = new Date();
        let moved = 0;
        const target = addHours(now, 2);

        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.status !== 'open' || !task.dueAt) return task;
            const due = new Date(task.dueAt);
            if (!Number.isNaN(due.getTime()) && due.getTime() < now.getTime()) {
              moved += 1;
              return {
                ...task,
                dueAt: target.toISOString(),
                remindedAt: null,
              };
            }
            return task;
          }),
        }));

        return moved;
      },

      toggleChime: () => {
        set((state) => ({ chimeEnabled: !state.chimeEnabled }));
      },

      exportJSON: () => {
        const payload = {
          app: 'kairos',
          version: 1,
          exportedAt: new Date().toISOString(),
          tasks: get().tasks,
        };
        return JSON.stringify(payload, null, 2);
      },

      importJSON: (raw) => {
        try {
          const parsed: unknown = JSON.parse(raw);
          const rawList = Array.isArray(parsed)
            ? parsed
            : parsed &&
                typeof parsed === 'object' &&
                'tasks' in parsed &&
                Array.isArray((parsed as { tasks: unknown }).tasks)
              ? (parsed as { tasks: unknown[] }).tasks
              : null;

          if (!rawList) {
            return { ok: false, count: 0, error: 'JSON must contain a tasks array.' };
          }

          const sanitized = rawList
            .map((item, idx) => sanitizeImportedTask(item, idx))
            .filter((item): item is Task => item !== null);

          if (sanitized.length === 0) {
            return { ok: false, count: 0, error: 'No valid tasks found in file.' };
          }

          set({ tasks: sanitized, hasSeeded: true });
          return { ok: true, count: sanitized.length };
        } catch {
          return { ok: false, count: 0, error: 'Invalid JSON syntax.' };
        }
      },
    }),
    {
      name: 'kairos-v1',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        tasks: state.tasks,
        hasSeeded: state.hasSeeded,
        chimeEnabled: state.chimeEnabled,
      }),
    },
  ),
);
