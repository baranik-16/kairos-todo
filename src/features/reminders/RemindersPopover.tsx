import { type RefObject } from 'react';
import { format } from 'date-fns';
import { Bell, BellOff, Check, Clock, Sparkles } from 'lucide-react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Popover } from '@/components/Popover';
import { SwapIcon } from '@/components/SwapIcon';
import type { UpcomingReminder } from '@/features/reminders/useReminderScheduler';
import { useTaskStore } from '@/store/useTaskStore';

export interface RemindersPopoverProps {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  upcoming: UpcomingReminder[];
  muted: boolean;
  onToggleMute: () => void;
  permission: NotificationPermission | 'unsupported';
  onRequestPermission: () => Promise<NotificationPermission | 'unsupported'>;
  onNotify: (msg: string) => void;
}

export function RemindersPopover({
  open,
  onClose,
  anchorRef,
  upcoming,
  muted,
  onToggleMute,
  permission,
  onRequestPermission,
  onNotify,
}: RemindersPopoverProps) {
  const toggleTask = useTaskStore((s) => s.toggle);
  const snoozeTask = useTaskStore((s) => s.snooze);

  return (
    <Popover
      open={open}
      onClose={onClose}
      anchorRef={anchorRef}
      width={320}
      masked
      ariaLabel="Upcoming reminders"
    >
      <div className="p-3.5 space-y-3">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="text-[var(--text-sm)] font-semibold text-[var(--fg)]">
              Reminders · Next 24h
            </h2>
            <p className="text-[11px] text-[var(--fg-muted)]">
              {muted
                ? 'In-app nudges paused'
                : `${upcoming.length} scheduled`}
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleMute}
            className="inline-flex items-center gap-1.5 min-h-[32px] px-2.5 rounded-full text-[var(--text-xs)] font-medium bg-[var(--surface-2)] text-[var(--fg-secondary)] hover:text-[var(--fg)] border border-[var(--border)] cursor-pointer transition-colors"
          >
            <SwapIcon
              activeKey={muted ? 'off' : 'on'}
              icon={muted ? BellOff : Bell}
              size={16}
            />
            <span>{muted ? 'Unmute' : 'Mute'}</span>
          </button>
        </div>

        {/* Friendly Notification permission explanation before calling browser API */}
        {permission === 'default' && (
          <div className="rounded-[var(--radius-md)] p-3 bg-[var(--heat-next-bg)] border border-[var(--border)] space-y-2">
            <div className="flex items-start gap-2">
              <Icon icon={Sparkles} size={16} className="mt-0.5 text-[var(--heat-next-fg)]" />
              <div className="space-y-0.5">
                <p className="text-[var(--text-xs)] font-medium text-[var(--fg)]">
                  Enable browser alerts?
                </p>
                <p className="text-[11px] text-[var(--fg-secondary)] leading-relaxed">
                  Kairos can send a gentle desktop nudge before a task heats up—even when this tab is in the background.
                </p>
              </div>
            </div>
            <Button
              size="sm"
              variant="primary"
              className="w-full"
              onClick={async () => {
                const res = await onRequestPermission();
                if (res === 'granted') {
                  onNotify('Browser reminders enabled');
                } else if (res === 'denied') {
                  onNotify('Using in-app reminder banners instead');
                }
              }}
            >
              Allow notifications
            </Button>
          </div>
        )}

        {permission === 'denied' && (
          <p className="text-[11px] text-[var(--fg-muted)] px-1">
            Browser notifications are blocked — Kairos will deliver reminders via in-app banners while open.
          </p>
        )}

        {/* Upcoming reminder items */}
        {upcoming.length === 0 ? (
          <div className="py-6 text-center space-y-1">
            <p className="text-[var(--text-sm)] font-medium text-[var(--fg-secondary)]">
              All quiet ahead
            </p>
            <p className="text-[var(--text-xs)] text-[var(--fg-muted)]">
              Add a due time like &ldquo;today 5pm&rdquo; to arm a reminder.
            </p>
          </div>
        ) : (
          <ul className="space-y-2">
            {upcoming.map(({ task, triggerAt }) => (
              <li
                key={task.id}
                className="rounded-[var(--radius-md)] p-2.5 bg-[var(--surface)] border border-[var(--border)] space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[var(--text-sm)] font-medium text-[var(--fg)] leading-snug">
                    {task.title}
                  </p>
                  <span className="tabular-nums text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--heat-now-bg)] text-[var(--heat-now-fg)] shrink-0">
                    {format(triggerAt, 'h:mm a')}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      snoozeTask(task.id, 10);
                      onNotify(`Snoozed "${task.title}" for 10 min`);
                    }}
                    className="inline-flex items-center gap-1 min-h-[30px] px-2.5 rounded-[var(--radius-sm)] text-[var(--text-xs)] bg-[var(--surface-2)] text-[var(--fg-secondary)] hover:text-[var(--fg)] border border-[var(--border-subtle)] cursor-pointer"
                  >
                    <Icon icon={Clock} size={16} />
                    <span>Snooze 10m</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      toggleTask(task.id);
                      onNotify(`Completed "${task.title}"`);
                    }}
                    className="inline-flex items-center gap-1 min-h-[30px] px-2.5 rounded-[var(--radius-sm)] text-[var(--text-xs)] bg-[var(--success-bg)] text-[var(--success-fg)] border border-[oklch(from_var(--success)_l_c_h/0.3)] cursor-pointer"
                  >
                    <Icon icon={Check} size={16} />
                    <span>Done</span>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Popover>
  );
}
