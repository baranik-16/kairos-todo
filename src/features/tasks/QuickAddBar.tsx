import {
  forwardRef,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bell, CalendarClock, CornerDownLeft, Flame, Hash, Plus, X } from 'lucide-react';
import { Icon } from '@/components/Icon';
import { SwapIcon } from '@/components/SwapIcon';
import type { Priority } from '@/features/tasks/types';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { cn } from '@/lib/cn';
import { formatDueSummary } from '@/lib/heat';
import { parseQuickAdd } from '@/lib/nlParser';
import { useTaskStore } from '@/store/useTaskStore';

export interface QuickAddHandle {
  focus: () => void;
}

export interface QuickAddBarProps {
  onAdded?: (title: string) => void;
  className?: string;
}

const PRIORITY_META: Array<{ id: Priority; label: string; dotVar: string }> = [
  { id: 'now', label: 'Now', dotVar: 'var(--heat-now)' },
  { id: 'next', label: 'Next', dotVar: 'var(--heat-next)' },
  { id: 'later', label: 'Later', dotVar: 'var(--heat-later)' },
];

/**
 * Always-accessible Quick-Add bar.
 * 56px tall primary target (Fitts's Law), docked near thumb zone on mobile and
 * top-centre on desktop, with live natural-language parsed preview chips.
 */
export const QuickAddBar = forwardRef<QuickAddHandle, QuickAddBarProps>(
  function QuickAddBar({ onAdded, className }, ref) {
    const inputRef = useRef<HTMLInputElement>(null);
    const addTask = useTaskStore((s) => s.add);
    const reducedMotion = useReducedMotion();

    const [raw, setRaw] = useState('');
    const [focused, setFocused] = useState(false);
    const [manualPriority, setManualPriority] = useState<Priority>('next');

    useImperativeHandle(ref, () => ({
      focus: () => {
        inputRef.current?.focus();
      },
    }));

    const parsed = useMemo(() => parseQuickAdd(raw), [raw]);
    const effectivePriority: Priority = parsed.priority ?? manualPriority;
    const dueLabel = useMemo(() => formatDueSummary(parsed.dueAt), [parsed.dueAt]);
    const hasValue = raw.trim().length > 0;

    const handleSubmit = (e: FormEvent) => {
      e.preventDefault();
      if (!hasValue) {
        inputRef.current?.focus();
        return;
      }

      const created = addTask({
        title: parsed.title,
        priority: effectivePriority,
        dueAt: parsed.dueAt,
        reminderOffsetMin: parsed.reminderOffsetMin,
        tag: parsed.tag,
      });

      setRaw('');
      onAdded?.(created.title);
    };

    const showTray = focused || hasValue;

    return (
      <div
        className={cn(
          'fixed bottom-3 left-3 right-3 z-30 sm:static sm:z-auto sm:w-full',
          className,
        )}
      >
        <form
          onSubmit={handleSubmit}
          aria-label="Quick add task"
          className={cn(
            'rounded-[var(--radius-xl)] bg-[var(--surface-glass)] sm:bg-[var(--surface)] backdrop-blur-xl',
            'border transition-[border-color,box-shadow] duration-200',
            focused
              ? 'border-[var(--border-strong)] shadow-[var(--shadow-floating)]'
              : 'border-[var(--border)] shadow-[var(--shadow-card)] hover:border-[var(--border-hover)]',
          )}
        >
          {/* 56px Fitts's Law primary bar */}
          <div className="flex items-center gap-2.5 min-h-[56px] px-3.5 sm:px-4">
            <button
              type="button"
              aria-label={hasValue ? 'Clear quick add input' : 'Focus quick add'}
              onClick={() => {
                if (hasValue) {
                  setRaw('');
                  inputRef.current?.focus();
                } else {
                  inputRef.current?.focus();
                }
              }}
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-[var(--surface-2)] border border-[var(--border)] text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:border-[var(--border-hover)] cursor-pointer transition-colors"
            >
              <SwapIcon
                activeKey={hasValue ? 'clear' : 'add'}
                icon={hasValue ? X : Plus}
                size={20}
              />
            </button>

            <input
              ref={inputRef}
              type="text"
              value={raw}
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(e) => setRaw(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setRaw('');
                  inputRef.current?.blur();
                }
              }}
              placeholder='Add a task… try "Call mom tomorrow 6pm !now #family"'
              aria-label="Task title with optional natural language time, priority, and tag"
              className="flex-1 min-w-0 bg-transparent text-[var(--text-base)] sm:text-[var(--text-sm)] text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none py-3"
            />

            <button
              type="submit"
              disabled={!hasValue}
              aria-label="Add task"
              className={cn(
                'inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-[var(--radius-md)]',
                'text-[var(--text-sm)] font-medium shrink-0 cursor-pointer',
                'transition-[transform,opacity,background-color] duration-150 active:scale-[0.97]',
                hasValue
                  ? 'bg-[var(--fg)] text-[var(--fg-inverse)] hover:opacity-92 shadow-[var(--shadow-card)]'
                  : 'bg-[var(--surface-2)] text-[var(--fg-muted)] border border-[var(--border-subtle)] cursor-default',
              )}
            >
              <span className="hidden sm:inline">Add</span>
              <Icon icon={CornerDownLeft} size={16} />
            </button>
          </div>

          {/* Live parsed preview chip row & fast priority selector */}
          <AnimatePresence initial={false}>
            {showTray && (
              <motion.div
                initial={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                animate={reducedMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
                transition={{ duration: reducedMotion ? 0.08 : 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="overflow-hidden border-t border-[var(--border-subtle)]"
              >
                <div className="px-3.5 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  {/* Priority pills */}
                  <div
                    className="flex items-center gap-1.5"
                    role="group"
                    aria-label="Task priority"
                  >
                    {PRIORITY_META.map((p) => {
                      const active = effectivePriority === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onMouseDown={(e) => e.preventDefault()}
                          onClick={() => setManualPriority(p.id)}
                          aria-pressed={active}
                          className={cn(
                            'inline-flex items-center gap-1.5 min-h-[30px] px-2.5 rounded-full text-[var(--text-xs)] font-medium cursor-pointer',
                            'border transition-[background-color,border-color,color] duration-150',
                            active
                              ? 'bg-[var(--surface-2)] text-[var(--fg)] border-[var(--border-strong)]'
                              : 'bg-transparent text-[var(--fg-muted)] border-transparent hover:text-[var(--fg-secondary)] hover:border-[var(--border)]',
                          )}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ background: p.dotVar }}
                          />
                          {p.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Live parsed NLP chips */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[var(--text-xs)]">
                    {parsed.priority && (
                      <span
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-[var(--border)]"
                        style={{
                          background: `var(--heat-${parsed.priority}-bg)`,
                          color: `var(--heat-${parsed.priority}-fg)`,
                        }}
                      >
                        <Icon icon={Flame} size={16} />
                        !{parsed.priority}
                      </span>
                    )}

                    {dueLabel && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--surface-2)] text-[var(--fg)] border border-[var(--border)]">
                        <Icon icon={CalendarClock} size={16} className="text-[var(--fg-secondary)]" />
                        {dueLabel}
                      </span>
                    )}

                    {parsed.reminderOffsetMin !== null && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--surface-2)] text-[var(--fg-secondary)] border border-[var(--border)]">
                        <Icon icon={Bell} size={16} />
                        {parsed.reminderOffsetMin === 0
                          ? 'At time'
                          : parsed.reminderOffsetMin === 1440
                            ? '1d before'
                            : `${parsed.reminderOffsetMin}m before`}
                      </span>
                    )}

                    {parsed.tag && (
                      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[var(--surface-2)] text-[var(--fg-secondary)] border border-[var(--border)]">
                        <Icon icon={Hash} size={16} />
                        {parsed.tag}
                      </span>
                    )}

                    {!hasValue && (
                      <span className="text-[var(--fg-muted)] hidden md:inline">
                        Hints: <code>tomorrow 5pm</code> · <code>in 30m</code> ·{' '}
                        <code>!now</code> · <code>#tag</code>
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>
      </div>
    );
  },
);
