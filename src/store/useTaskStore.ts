import { addDays, addHours, addMinutes, setHours, setMinutes, subHours } from 'date-fns';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type { NewTaskInput, Priority, Task } from '@/features/tasks/types';

/** Fixed early timestamp so untouched demo tasks yield to real cloud tasks on first pair */
export const SEED_EPOCH = '2020-01-01T00:00:00.000Z';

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
      updatedAt: SEED_EPOCH,
      completedAt: null,
      remindedAt: null,
      deletedAt: null,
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
      updatedAt: SEED_EPOCH,
      completedAt: null,
      remindedAt: iso(subHours(now, 2)),
      deletedAt: null,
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
      updatedAt: SEED_EPOCH,
      completedAt: null,
      remindedAt: null,
      deletedAt: null,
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
      updatedAt: SEED_EPOCH,
      completedAt: null,
      remindedAt: null,
      deletedAt: null,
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
      updatedAt: SEED_EPOCH,
      completedAt: null,
      remindedAt: null,
      deletedAt: null,
      order: 4,
    },
  ];
}

interface TaskStoreState {
  tasks: Task[];
  hasSeeded: boolean;
  chimeEnabled: boolean;
  /** Monotonic local mutation counter used by cloud sync to trigger debounced pushes */
  mutationRevision: number;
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
  mergeSyncedTasks: (remoteTasks: Task[]) => void;
  exportJSON: () => string;
  importJSON: (raw: string) => { ok: boolean; count: number; error?: string };
}

function isValidPriority(value: unknown): value is Priority {
  return value === 'now' || value === 'next' || value === 'later';
}

function parseTs(iso: string | undefined | null): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

function isUntouchedSeed(task: Task): boolean {
  return task.id.startsWith('seed-') && parseTs(task.updatedAt) <= Date.parse('2021-01-01T00:00:00.000Z');
}

function sanitizeImportedTask(raw: unknown, idx: number): Task | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.title !== 'string' || !obj.title.trim()) return null;

  const createdAt =
    typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString();
  const updatedAt =
    typeof obj.updatedAt === 'string' ? obj.updatedAt : new Date().toISOString();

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
    createdAt,
    updatedAt,
    completedAt: typeof obj.completedAt === 'string' ? obj.completedAt : null,
    remindedAt: typeof obj.remindedAt === 'string' ? obj.remindedAt : null,
    deletedAt: typeof obj.deletedAt === 'string' ? obj.deletedAt : null,
    order: typeof obj.order === 'number' ? obj.order : idx,
  };
}

export const useTaskStore = create<TaskStoreState>()(
  persist(
    (set, get) => ({
      tasks: createSeedTasks(),
      hasSeeded: true,
      chimeEnabled: false,
      mutationRevision: 0,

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
          updatedAt: now,
          completedAt: null,
          remindedAt: null,
          deletedAt: null,
          order: get().tasks.length,
        };
        set((state) => ({
          tasks: [task, ...state.tasks],
          mutationRevision: state.mutationRevision + 1,
        }));
        return task;
      },

      update: (id, patch) => {
        const now = new Date().toISOString();
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== id) return task;
            const dueChanged = 'dueAt' in patch && patch.dueAt !== task.dueAt;
            const offsetChanged =
              'reminderOffsetMin' in patch &&
              patch.reminderOffsetMin !== task.reminderOffsetMin;
            return {
              ...task,
              ...patch,
              updatedAt: now,
              remindedAt:
                dueChanged || offsetChanged
                  ? null
                  : patch.remindedAt !== undefined
                    ? patch.remindedAt
                    : task.remindedAt,
            };
          }),
          mutationRevision: state.mutationRevision + 1,
        }));
      },

      toggle: (id) => {
        const now = new Date().toISOString();
        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.id !== id) return task;
            const nextStatus = task.status === 'open' ? 'done' : 'open';
            return {
              ...task,
              status: nextStatus,
              completedAt: nextStatus === 'done' ? now : null,
              updatedAt: now,
            };
          }),
          mutationRevision: state.mutationRevision + 1,
        }));
      },

      remove: (id) => {
        const now = new Date().toISOString();
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id
              ? { ...task, deletedAt: now, updatedAt: now }
              : task,
          ),
          mutationRevision: state.mutationRevision + 1,
        }));
      },

      snooze: (id, minutes = 10) => {
        const now = new Date();
        const nowIso = now.toISOString();
        const nextDue = addMinutes(now, minutes).toISOString();
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id
              ? {
                  ...task,
                  dueAt: nextDue,
                  reminderOffsetMin: 0,
                  remindedAt: null,
                  updatedAt: nowIso,
                }
              : task,
          ),
          mutationRevision: state.mutationRevision + 1,
        }));
      },

      reorder: (sourceId, targetId) => {
        if (sourceId === targetId) return;
        const now = new Date().toISOString();
        set((state) => {
          const list = [...state.tasks];
          const fromIdx = list.findIndex((t) => t.id === sourceId);
          const toIdx = list.findIndex((t) => t.id === targetId);
          if (fromIdx === -1 || toIdx === -1) return state;
          const [moved] = list.splice(fromIdx, 1);
          list.splice(toIdx, 0, moved);
          return {
            tasks: list.map((t, index) => ({
              ...t,
              order: index,
              updatedAt: t.id === sourceId ? now : (t.updatedAt ?? t.createdAt),
            })),
            mutationRevision: state.mutationRevision + 1,
          };
        });
      },

      markReminded: (id) => {
        const now = new Date().toISOString();
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === id
              ? { ...task, remindedAt: now, updatedAt: now }
              : task,
          ),
          mutationRevision: state.mutationRevision + 1,
        }));
      },

      clearCompleted: () => {
        const now = new Date().toISOString();
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.status === 'done' && !task.deletedAt
              ? { ...task, deletedAt: now, updatedAt: now }
              : task,
          ),
          mutationRevision: state.mutationRevision + 1,
        }));
      },

      rescheduleOverdueToToday: () => {
        const now = new Date();
        const nowIso = now.toISOString();
        let moved = 0;
        const target = addHours(now, 2);

        set((state) => ({
          tasks: state.tasks.map((task) => {
            if (task.deletedAt || task.status !== 'open' || !task.dueAt) return task;
            const due = new Date(task.dueAt);
            if (!Number.isNaN(due.getTime()) && due.getTime() < now.getTime()) {
              moved += 1;
              return {
                ...task,
                dueAt: target.toISOString(),
                remindedAt: null,
                updatedAt: nowIso,
              };
            }
            return task;
          }),
          mutationRevision: state.mutationRevision + 1,
        }));

        return moved;
      },

      toggleChime: () => {
        set((state) => ({ chimeEnabled: !state.chimeEnabled }));
      },

      mergeSyncedTasks: (remoteTasks) => {
        set((state) => {
          const remoteHasReal = remoteTasks.some((t) => !isUntouchedSeed(t));
          const map = new Map<string, Task>();

          for (const local of state.tasks) {
            if (remoteHasReal && isUntouchedSeed(local)) continue;
            map.set(local.id, local);
          }

          for (const remote of remoteTasks) {
            const existing = map.get(remote.id);
            if (!existing) {
              map.set(remote.id, remote);
              continue;
            }
            const remoteTs = parseTs(remote.updatedAt ?? remote.createdAt);
            const localTs = parseTs(existing.updatedAt ?? existing.createdAt);
            if (remoteTs >= localTs) {
              map.set(remote.id, remote);
            }
          }

          return { tasks: Array.from(map.values()) };
        });
      },

      exportJSON: () => {
        const visibleTasks = get().tasks.filter((t) => !t.deletedAt);
        const payload = {
          app: 'kairos',
          version: 1,
          exportedAt: new Date().toISOString(),
          tasks: visibleTasks,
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

          set((state) => ({
            tasks: sanitized,
            hasSeeded: true,
            mutationRevision: state.mutationRevision + 1,
          }));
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
