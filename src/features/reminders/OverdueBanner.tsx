import { AnimatePresence, motion } from 'motion/react';
import { CalendarClock, Flame, X } from 'lucide-react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface OverdueBannerProps {
  overdueCount: number;
  dismissed: boolean;
  onReschedule: () => void;
  onDismiss: () => void;
}

/**
 * Calm banner shown on app open when overdue tasks exist, offering
 * a single-tap "Move to today" reschedule without guilt or visual noise.
 */
export function OverdueBanner({
  overdueCount,
  dismissed,
  onReschedule,
  onDismiss,
}: OverdueBannerProps) {
  const reducedMotion = useReducedMotion();
  const visible = overdueCount > 0 && !dismissed;

  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div
          role="region"
          aria-label="Overdue tasks summary"
          initial={
            reducedMotion
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  y: -8,
                  clipPath: 'inset(0% 0% 100% 0% round 16px)',
                }
          }
          animate={
            reducedMotion
              ? { opacity: 1 }
              : {
                  opacity: 1,
                  y: 0,
                  clipPath: 'inset(0% 0% 0% 0% round 16px)',
                }
          }
          exit={
            reducedMotion
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  y: -6,
                  clipPath: 'inset(0% 0% 100% 0% round 16px)',
                }
          }
          transition={{ duration: reducedMotion ? 0.08 : 0.26, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-[var(--radius-lg)] px-4 py-3 border border-[oklch(from_var(--heat-now)_l_c_h/0.30)] flex flex-wrap items-center justify-between gap-3"
          style={{ background: 'var(--grad-now)' }}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-full bg-[var(--heat-now-bg)] text-[var(--heat-now-fg)] flex items-center justify-center shrink-0">
              <Icon icon={Flame} size={16} />
            </span>
            <p className="text-[var(--text-sm)] text-[var(--fg)] leading-snug">
              <strong className="font-semibold tabular-nums">{overdueCount}</strong>{' '}
              {overdueCount === 1
                ? 'thing slipped past — want to reschedule?'
                : 'things slipped past — want to reschedule?'}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Button
              size="sm"
              variant="surface"
              leftIcon={<Icon icon={CalendarClock} size={16} />}
              onClick={onReschedule}
            >
              Move to today
            </Button>
            <IconButton
              size="sm"
              aria-label="Dismiss overdue banner"
              onClick={onDismiss}
            >
              <Icon icon={X} size={16} />
            </IconButton>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
