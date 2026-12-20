import { motion } from 'motion/react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

const LANES = [
  { id: 'now', grad: 'var(--grad-now)', cards: 2 },
  { id: 'next', grad: 'var(--grad-next)', cards: 2 },
  { id: 'later', grad: 'var(--grad-later)', cards: 1 },
];

/**
 * Lane-shaped shimmering placeholders shown immediately (<100ms) on filter pill
 * taps before handing off smoothly to the real task lanes within 400ms.
 */
export function SkeletonLanes() {
  const reducedMotion = useReducedMotion();

  return (
    <motion.div
      aria-busy="true"
      aria-label="Loading filtered tasks"
      initial={reducedMotion ? { opacity: 0.6 } : { opacity: 0, filter: 'blur(4px)' }}
      animate={reducedMotion ? { opacity: 1 } : { opacity: 1, filter: 'blur(0px)' }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, filter: 'blur(6px)' }}
      transition={{ duration: reducedMotion ? 0.06 : 0.14 }}
      className="grid grid-cols-1 lg:grid-cols-3 gap-4"
    >
      {LANES.map((lane) => (
        <div
          key={lane.id}
          className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] overflow-hidden"
        >
          <div
            className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between"
            style={{ background: lane.grad }}
          >
            <div className="h-4 w-20 rounded-full skeleton-shimmer" />
            <div className="h-5 w-7 rounded-full skeleton-shimmer" />
          </div>
          <div className="p-3 space-y-2.5">
            {Array.from({ length: lane.cards }, (_, i) => (
              <div
                key={i}
                className="rounded-[var(--radius-lg)] p-3.5 border border-[var(--border-subtle)] space-y-2.5"
              >
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 rounded-full skeleton-shimmer shrink-0" />
                  <div className="h-4 w-3/4 rounded-md skeleton-shimmer" />
                </div>
                <div className="pl-9 flex gap-2">
                  <div className="h-3 w-20 rounded-md skeleton-shimmer" />
                  <div className="h-3 w-14 rounded-md skeleton-shimmer" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </motion.div>
  );
}
