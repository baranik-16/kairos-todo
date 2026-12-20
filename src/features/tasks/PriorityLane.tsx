import { useRef, type ReactNode } from 'react';
import { AnimatePresence, animate, motion, useMotionValue } from 'motion/react';
import type { Priority, Task } from '@/features/tasks/types';
import { TaskCard } from '@/features/tasks/TaskCard';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface PriorityLaneProps {
  priority: Priority;
  titleNode?: ReactNode;
  tasks: Task[];
  expandedTaskId: string | null;
  onExpandTask: (id: string | null) => void;
  onFocusTask: (task: Task) => void;
  onNotify?: (message: string) => void;
  now?: Date;
}

const LANE_CONFIG: Record<
  Priority,
  { title: string; subtitle: string; gradientVar: string; accentVar: string; fgVar: string }
> = {
  now: {
    title: 'Now',
    subtitle: 'Hot · urgent & approaching',
    gradientVar: 'var(--grad-now)',
    accentVar: 'var(--heat-now)',
    fgVar: 'var(--heat-now-fg)',
  },
  next: {
    title: 'Next',
    subtitle: 'Warm · queued for today',
    gradientVar: 'var(--grad-next)',
    accentVar: 'var(--heat-next)',
    fgVar: 'var(--heat-next-fg)',
  },
  later: {
    title: 'Later',
    subtitle: 'Cool · calm horizon',
    gradientVar: 'var(--grad-later)',
    accentVar: 'var(--heat-later)',
    fgVar: 'var(--heat-later-fg)',
  },
};

export function PriorityLane({
  priority,
  titleNode,
  tasks,
  expandedTaskId,
  onExpandTask,
  onFocusTask,
  onNotify,
  now,
}: PriorityLaneProps) {
  const cfg = LANE_CONFIG[priority];
  const reducedMotion = useReducedMotion();
  const scrollRef = useRef<HTMLDivElement>(null);
  const elasticY = useMotionValue(0);
  const settleRef = useRef<number | null>(null);

  const handleLaneWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (reducedMotion) return;
    const el = scrollRef.current;
    if (!el || el.scrollHeight <= el.clientHeight) return;

    const atTop = el.scrollTop <= 0 && e.deltaY < 0;
    const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1 && e.deltaY > 0;
    if (!atTop && !atBottom) return;

    const impulse = -Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 0.14, 12);
    elasticY.set(Math.max(-24, Math.min(24, elasticY.get() + impulse)));

    if (settleRef.current !== null) window.clearTimeout(settleRef.current);
    settleRef.current = window.setTimeout(() => {
      animate(elasticY, 0, { type: 'spring', stiffness: 320, damping: 26 });
    }, 100);
  };

  return (
    <section
      aria-label={`${cfg.title} priority lane`}
      className="flex flex-col rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--bg-subtle)] overflow-hidden"
    >
      {/* OKLCH gradient lane header */}
      <header
        className="px-4 py-3 border-b border-[var(--border-subtle)] flex items-center justify-between gap-2"
        style={{ background: cfg.gradientVar }}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            aria-hidden="true"
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{
              background: cfg.accentVar,
              boxShadow: `0 0 10px ${cfg.accentVar}`,
            }}
          />
          <div className="min-w-0">
            <h2
              className="text-[var(--text-sm)] font-semibold leading-tight"
              style={{ color: cfg.fgVar }}
            >
              {titleNode ?? cfg.title}
            </h2>
            <p className="text-[11px] text-[var(--fg-muted)] truncate">
              {cfg.subtitle}
            </p>
          </div>
        </div>

        <span className="tabular-nums text-[var(--text-xs)] font-semibold px-2 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--fg-secondary)]">
          {tasks.length}
        </span>
      </header>

      {/* Scrollable masked-edge task list with rubber-band overscroll */}
      <div
        ref={scrollRef}
        onWheel={handleLaneWheel}
        className="flex-1 max-h-[620px] overflow-y-auto thin-scroll masked-edges px-3 py-4"
      >
        <motion.div style={{ y: elasticY }} className="space-y-2.5">
          <AnimatePresence mode="popLayout" initial={false}>
            {tasks.length === 0 ? (
              <motion.p
                key="empty-lane"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="py-8 text-center text-[var(--text-xs)] text-[var(--fg-muted)]"
              >
                Nothing in {cfg.title}
              </motion.p>
            ) : (
              tasks.map((task, idx) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  index={idx}
                  expanded={expandedTaskId === task.id}
                  onExpand={onExpandTask}
                  onFocusTask={onFocusTask}
                  onNotify={onNotify}
                  now={now}
                />
              ))
            )}
          </AnimatePresence>
        </motion.div>
      </div>
    </section>
  );
}
