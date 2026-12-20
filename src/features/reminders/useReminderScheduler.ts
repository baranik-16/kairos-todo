import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { addHours, subMinutes } from 'date-fns';
import type { Task } from '@/features/tasks/types';
import { playSoftChime } from '@/lib/sound';
import { useTaskStore } from '@/store/useTaskStore';

export interface UpcomingReminder {
  task: Task;
  triggerAt: Date;
}

export interface FiredReminder {
  id: string;
  task: Task;
  firedAt: Date;
}

export interface UseReminderSchedulerOptions {
  muted: boolean;
  onReminderFire: (reminder: FiredReminder) => void;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

/**
 * In-built reminder engine.
 * Checks every 15 seconds while open and on load; marks remindedAt in persisted
 * storage so reminders never duplicate after refresh.
 */
export function useReminderScheduler({
  muted,
  onReminderFire,
}: UseReminderSchedulerOptions) {
  const tasks = useTaskStore((s) => s.tasks);
  const markReminded = useTaskStore((s) => s.markReminded);
  const chimeEnabled = useTaskStore((s) => s.chimeEnabled);

  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(
    getNotificationPermission,
  );
  const [tickNow, setTickNow] = useState(() => new Date());

  const onFireRef = useRef(onReminderFire);
  onFireRef.current = onReminderFire;

  const requestPermission = useCallback(async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported' as const;
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result;
    } catch {
      return Notification.permission;
    }
  }, []);

  const checkDueReminders = useCallback(() => {
    const now = new Date();
    setTickNow(now);

    if (muted) return;

    const currentTasks = useTaskStore.getState().tasks;
    for (const task of currentTasks) {
      if (task.deletedAt || task.status !== 'open') continue;
      if (!task.dueAt || task.reminderOffsetMin === null) continue;
      if (task.remindedAt) continue;

      const dueDate = new Date(task.dueAt);
      if (Number.isNaN(dueDate.getTime())) continue;

      const triggerAt = subMinutes(dueDate, task.reminderOffsetMin);
      if (now.getTime() >= triggerAt.getTime()) {
        // Persist remindedAt immediately so a refresh cannot re-fire
        markReminded(task.id);

        if (chimeEnabled) {
          playSoftChime();
        }

        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification(`Kairos · ${task.title}`, {
              body:
                task.reminderOffsetMin === 0
                  ? 'Due right now'
                  : `Due in ${task.reminderOffsetMin} min`,
              tag: `kairos-task-${task.id}`,
            });
          } catch {
            // Fall through gracefully to in-app toast
          }
        }

        onFireRef.current({
          id: `rem-${task.id}-${now.getTime()}`,
          task,
          firedAt: now,
        });
      }
    }
  }, [muted, markReminded, chimeEnabled]);

  // Run on mount, when tasks/muted change, and every 15 seconds while open
  useEffect(() => {
    checkDueReminders();
    const interval = window.setInterval(checkDueReminders, 15_000);
    return () => window.clearInterval(interval);
  }, [checkDueReminders, tasks.length]);

  // Upcoming reminders within the next 24 hours
  const upcomingReminders = useMemo<UpcomingReminder[]>(() => {
    const horizon = addHours(tickNow, 24).getTime();
    const list: UpcomingReminder[] = [];

    for (const task of tasks) {
      if (task.deletedAt || task.status !== 'open' || !task.dueAt || task.reminderOffsetMin === null) {
        continue;
      }
      const due = new Date(task.dueAt);
      if (Number.isNaN(due.getTime())) continue;
      const triggerAt = subMinutes(due, task.reminderOffsetMin);
      if (triggerAt.getTime() >= tickNow.getTime() - 60_000 && triggerAt.getTime() <= horizon) {
        list.push({ task, triggerAt });
      }
    }

    return list.sort((a, b) => a.triggerAt.getTime() - b.triggerAt.getTime());
  }, [tasks, tickNow]);

  const hasArmedReminders = useMemo(
    () =>
      tasks.some(
        (t) => !t.deletedAt && t.status === 'open' && t.dueAt !== null && t.reminderOffsetMin !== null,
      ),
    [tasks],
  );

  return {
    permission,
    requestPermission,
    upcomingReminders,
    hasArmedReminders,
  };
}
