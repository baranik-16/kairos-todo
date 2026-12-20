import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CalendarClock, Check, Hash, RotateCcw, X } from 'lucide-react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { ProgressButton } from '@/features/focus/ProgressButton';
import type { Task } from '@/features/tasks/types';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { cn } from '@/lib/cn';
import { computeEffectiveHeat, formatDueSummary } from '@/lib/heat';
import { playSoftChime } from '@/lib/sound';
import { useFocusStore } from '@/store/useFocusStore';
import { useTaskStore } from '@/store/useTaskStore';

export interface FocusStageProps {
  task: Task | null;
  onCompleteTask: (task: Task) => void;
}

const PRESET_MINUTES = [5, 15, 25, 45];

/**
 * Stage the Focus:
 * Expands the selected task card (shared layoutId) into the centre of the
 * screen while the rest of the UI dims to 25% with blur(8px).
 * Timer computes remaining time directly from endAtMs so it never drifts
 * and survives browser reloads.
 */
export function FocusStage({ task, onCompleteTask }: FocusStageProps) {
  const reducedMotion = useReducedMotion();
  const chimeEnabled = useTaskStore((s) => s.chimeEnabled);

  const durationSec = useFocusStore((s) => s.durationSec);
  const storedRemainingSec = useFocusStore((s) => s.remainingSec);
  const status = useFocusStore((s) => s.status);
  const endAtMs = useFocusStore((s) => s.endAtMs);
  const closeStage = useFocusStore((s) => s.closeStage);
  const setDurationMinutes = useFocusStore((s) => s.setDurationMinutes);
  const start = useFocusStore((s) => s.start);
  const pause = useFocusStore((s) => s.pause);
  const resume = useFocusStore((s) => s.resume);
  const extendMinutes = useFocusStore((s) => s.extendMinutes);
  const markCompleted = useFocusStore((s) => s.markCompleted);
  const reset = useFocusStore((s) => s.reset);

  const [liveRemaining, setLiveRemaining] = useState<number>(storedRemainingSec);

  // Sync live remaining time from wall-clock timestamp (zero setInterval drift)
  useEffect(() => {
    if (status !== 'running' || !endAtMs) {
      setLiveRemaining(storedRemainingSec);
      return;
    }

    const update = () => {
      const leftMs = endAtMs - Date.now();
      if (leftMs <= 0) {
        setLiveRemaining(0);
        markCompleted();
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate([12, 40, 12]);
          } catch {
            // Ignore
          }
        }
        if (chimeEnabled) playSoftChime();
        return;
      }
      setLiveRemaining(Math.ceil(leftMs / 1000));
    };

    update();
    const id = window.setInterval(update, 250);
    return () => window.clearInterval(id);
  }, [status, endAtMs, storedRemainingSec, markCompleted, chimeEnabled]);

  // Escape key exits the focus stage cleanly
  useEffect(() => {
    if (!task) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeStage();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [task, closeStage]);

  const heat = task ? computeEffectiveHeat(task) : null;
  const dueText = task ? formatDueSummary(task.dueAt) : null;

  return (
    <AnimatePresence>
      {task && heat && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Focus stage for ${task.title}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
        >
          {/* Dim tap-to-exit backdrop */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reducedMotion ? 0.08 : 0.24 }}
            onClick={closeStage}
            className="absolute inset-0 bg-[oklch(from_var(--bg)_l_c_h/0.45)] cursor-pointer"
          />

          {/* Shared-element staged card */}
          <motion.div
            layoutId={`task-card-${task.id}`}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.95 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
            transition={
              reducedMotion
                ? { duration: 0.1 }
                : { type: 'spring', stiffness: 300, damping: 28 }
            }
            className="relative z-10 w-full max-w-lg rounded-[var(--radius-xl)] bg-[var(--surface)] border border-[var(--border-strong)] shadow-[var(--shadow-floating)] overflow-hidden"
          >
            {/* Subtle top thermal gradient bar */}
            <div
              aria-hidden="true"
              className="h-1.5 w-full"
              style={{
                background:
                  heat.lane === 'now'
                    ? 'var(--grad-progress)'
                    : heat.accentVar,
              }}
            />

            <div className="p-6 sm:p-7 space-y-6">
              {/* Stage header */}
              <div className="flex items-start justify-between gap-3">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full text-[var(--text-xs)] font-semibold border border-[var(--border)]" style={{ background: heat.bgVar, color: heat.fgVar }}>
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{ background: heat.accentVar }}
                  />
                  <span>Focus stage · {heat.lane.toUpperCase()}</span>
                </div>

                <IconButton
                  size="sm"
                  aria-label="Exit focus stage (Esc)"
                  onClick={closeStage}
                >
                  <Icon icon={X} size={20} />
                </IconButton>
              </div>

              {/* Task Title & Context */}
              <div className="space-y-2.5">
                <h2
                  className="font-semibold text-[var(--fg)] leading-tight"
                  style={{
                    fontSize: 'clamp(1.35rem, 3vw, var(--text-xl))',
                    letterSpacing: 'var(--tracking-snug)',
                  }}
                >
                  {task.title}
                </h2>

                {task.notes && (
                  <p className="text-[var(--text-sm)] text-[var(--fg-secondary)] leading-relaxed">
                    {task.notes}
                  </p>
                )}

                {(dueText || task.tag) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[var(--text-xs)] text-[var(--fg-muted)]">
                    {dueText && (
                      <span className="inline-flex items-center gap-1">
                        <Icon icon={CalendarClock} size={16} />
                        {dueText}
                      </span>
                    )}
                    {task.tag && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[var(--surface-2)] text-[var(--fg-secondary)]">
                        <Icon icon={Hash} size={16} />
                        {task.tag}
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Duration presets (adjustable when idle) */}
              {status === 'idle' && (
                <div className="space-y-1.5">
                  <span className="text-[var(--text-xs)] text-[var(--fg-muted)] font-medium block">
                    Session length
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    {PRESET_MINUTES.map((mins) => {
                      const selected = Math.round(durationSec / 60) === mins;
                      return (
                        <button
                          key={mins}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setDurationMinutes(mins)}
                          className={cn(
                            'min-h-[38px] rounded-[var(--radius-md)] text-[var(--text-sm)] font-medium tabular-nums cursor-pointer border transition-all',
                            selected
                              ? 'bg-[var(--surface-2)] text-[var(--fg)] border-[var(--border-strong)] shadow-[var(--shadow-card)]'
                              : 'bg-transparent text-[var(--fg-secondary)] border-[var(--border)] hover:border-[var(--border-hover)] hover:text-[var(--fg)]',
                          )}
                        >
                          {mins}m
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Button-to-Progress primary timer control */}
              <ProgressButton
                status={status}
                remainingSec={liveRemaining}
                durationSec={durationSec}
                onStart={start}
                onTogglePause={() => {
                  if (status === 'running') pause();
                  else resume();
                }}
                onMarkDone={() => {
                  onCompleteTask(task);
                  closeStage();
                }}
                onExtend={() => extendMinutes(5)}
              />

              {/* Secondary footer controls */}
              {status !== 'completed' && (
                <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]">
                  <Button
                    size="sm"
                    variant="ghost"
                    leftIcon={<Icon icon={RotateCcw} size={16} />}
                    disabled={status === 'idle'}
                    onClick={reset}
                  >
                    Reset
                  </Button>

                  <Button
                    size="sm"
                    variant="surface"
                    leftIcon={<Icon icon={Check} size={16} />}
                    onClick={() => {
                      onCompleteTask(task);
                      closeStage();
                    }}
                  >
                    Mark complete
                  </Button>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
