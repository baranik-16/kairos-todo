import { AnimatePresence, motion } from 'motion/react';
import { Check, Pause, Play, Plus } from 'lucide-react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { SwapIcon } from '@/components/SwapIcon';
import type { FocusStatus } from '@/store/useFocusStore';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { cn } from '@/lib/cn';

export interface ProgressButtonProps {
  status: FocusStatus;
  remainingSec: number;
  durationSec: number;
  onStart: () => void;
  onTogglePause: () => void;
  onMarkDone: () => void;
  onExtend: () => void;
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Button to Progress:
 * The "Start focus" button itself morphs into a pill progress bar whose
 * OKLCH gradient background fills left-to-right over the session length,
 * showing remaining time in tabular numerals and swapping play/pause with blur.
 */
export function ProgressButton({
  status,
  remainingSec,
  durationSec,
  onStart,
  onTogglePause,
  onMarkDone,
  onExtend,
}: ProgressButtonProps) {
  const reducedMotion = useReducedMotion();
  const safeDuration = Math.max(1, durationSec);
  const progress =
    status === 'idle'
      ? 0
      : status === 'completed'
        ? 1
        : Math.max(0, Math.min(1, 1 - remainingSec / safeDuration));

  if (status === 'completed') {
    return (
      <div className="space-y-3">
        <div className="relative flex items-center justify-center">
          {/* Pulse to confirm completion */}
          {!reducedMotion && (
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.92, opacity: 0.55 }}
              animate={{ scale: 1.32, opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0 rounded-[var(--radius-pill)] border-2 pointer-events-none"
              style={{ borderColor: 'var(--heat-now)' }}
            />
          )}
          <div
            className="w-full min-h-[54px] px-5 rounded-[var(--radius-pill)] flex items-center justify-center gap-2 text-[var(--text-base)] font-semibold text-white shadow-[var(--shadow-card)]"
            style={{ background: 'var(--grad-progress)' }}
          >
            <Icon icon={Check} size={20} />
            <span>Session complete</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <Button
            variant="primary"
            size="lg"
            leftIcon={<Icon icon={Check} size={20} />}
            onClick={onMarkDone}
          >
            Mark done
          </Button>
          <Button
            variant="surface"
            size="lg"
            leftIcon={<Icon icon={Plus} size={20} />}
            onClick={onExtend}
          >
            +5 min
          </Button>
        </div>
      </div>
    );
  }

  const isRunning = status === 'running';
  const isIdle = status === 'idle';

  return (
    <motion.button
      layout
      type="button"
      onClick={isIdle ? onStart : onTogglePause}
      aria-label={
        isIdle
          ? `Start ${Math.round(durationSec / 60)} minute focus session`
          : isRunning
            ? `Pause focus session, ${formatClock(remainingSec)} remaining`
            : `Resume focus session, ${formatClock(remainingSec)} remaining`
      }
      className={cn(
        'relative overflow-hidden w-full min-h-[56px] px-6 rounded-[var(--radius-pill)]',
        'border cursor-pointer select-none flex items-center justify-between gap-3',
        'transition-[transform,border-color,box-shadow] duration-150 active:scale-[0.98]',
        isIdle
          ? 'bg-[var(--fg)] text-[var(--fg-inverse)] border-transparent shadow-[var(--shadow-card)] hover:opacity-94'
          : 'bg-[var(--surface-2)] text-[var(--fg)] border-[var(--border-hover)] shadow-[var(--shadow-card)]',
      )}
      transition={
        reducedMotion
          ? { duration: 0.08 }
          : { type: 'spring', stiffness: 320, damping: 28 }
      }
    >
      {/* Left-to-right OKLCH gradient fill */}
      {!isIdle && (
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 origin-left pointer-events-none"
          style={{
            background: 'var(--grad-progress)',
            opacity: isRunning ? 0.34 : 0.2,
          }}
          animate={{ scaleX: Math.max(0.02, progress) }}
          transition={{ duration: reducedMotion ? 0 : 0.35, ease: 'linear' }}
        />
      )}

      {/* Subtle bright edge line at the fill front */}
      {!isIdle && (
        <motion.span
          aria-hidden="true"
          className="absolute top-0 bottom-0 w-0.5 pointer-events-none"
          style={{
            left: `${Math.max(2, progress * 100)}%`,
            background: 'var(--heat-now)',
            opacity: isRunning ? 0.85 : 0.4,
          }}
        />
      )}

      <span className="relative z-10 inline-flex items-center gap-2.5 text-[var(--text-base)] font-semibold">
        <SwapIcon
          activeKey={isRunning ? 'pause' : 'play'}
          icon={isRunning ? Pause : Play}
          size={20}
        />
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={status}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
            animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.16 }}
          >
            {isIdle ? 'Start focus' : isRunning ? 'Focusing' : 'Paused'}
          </motion.span>
        </AnimatePresence>
      </span>

      <span className="relative z-10 tabular-nums text-[var(--text-lg)] font-semibold tracking-tight">
        {formatClock(isIdle ? durationSec : remainingSec)}
      </span>
    </motion.button>
  );
}
