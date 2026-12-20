import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import { addDays, addHours, setHours, setMinutes } from 'date-fns';
import { AnimatePresence, motion, type PanInfo } from 'motion/react';
import {
  Bell,
  CalendarClock,
  Check,
  Circle,
  Clock,
  Crosshair,
  Flame,
  Hash,
  MoreHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/Button';
import { HoldButton } from '@/components/HoldButton';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Input, Textarea } from '@/components/Input';
import { Popover } from '@/components/Popover';
import { SwapIcon } from '@/components/SwapIcon';
import {
  REMINDER_OFFSETS,
  type Priority,
  type Task,
} from '@/features/tasks/types';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { cn } from '@/lib/cn';
import { combineDateTimeToIso, splitIsoToDateTime } from '@/lib/dateInputs';
import { computeEffectiveHeat, formatDueSummary } from '@/lib/heat';
import { useTaskStore } from '@/store/useTaskStore';

export interface TaskCardProps {
  task: Task;
  index: number;
  expanded: boolean;
  onExpand: (id: string | null) => void;
  onFocusTask: (task: Task) => void;
  onNotify?: (message: string) => void;
  now?: Date;
}

const PRIORITIES: Array<{ id: Priority; label: string; dotVar: string }> = [
  { id: 'now', label: 'Now', dotVar: 'var(--heat-now)' },
  { id: 'next', label: 'Next', dotVar: 'var(--heat-next)' },
  { id: 'later', label: 'Later', dotVar: 'var(--heat-later)' },
];

export function TaskCard({
  task,
  index,
  expanded,
  onExpand,
  onFocusTask,
  onNotify,
  now,
}: TaskCardProps) {
  const reducedMotion = useReducedMotion();
  const toggleTask = useTaskStore((s) => s.toggle);
  const updateTask = useTaskStore((s) => s.update);
  const removeTask = useTaskStore((s) => s.remove);
  const snoozeTask = useTaskStore((s) => s.snooze);

  const cardRef = useRef<HTMLDivElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pulseKey, setPulseKey] = useState(0);
  const [swipeOpen, setSwipeOpen] = useState(false);

  const heat = useMemo(() => computeEffectiveHeat(task, now), [task, now]);
  const dueText = useMemo(() => formatDueSummary(task.dueAt, now), [task.dueAt, now]);
  const splitDue = useMemo(() => splitIsoToDateTime(task.dueAt), [task.dueAt]);

  // Collapse on outside click or Escape when expanded
  useEffect(() => {
    if (!expanded) return;

    const handleKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onExpand(null);
      }
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (cardRef.current?.contains(target)) return;
      // Don't collapse if interacting with an open portal popover
      if ((target as HTMLElement).closest?.('[role="dialog"]')) return;
      onExpand(null);
    };

    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [expanded, onExpand]);

  const handleComplete = useCallback(() => {
    setPulseKey((k) => k + 1);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(10);
      } catch {
        // Ignore unsupported vibration
      }
    }
    const willComplete = task.status === 'open';
    // Short delay so the pulse ring is clearly visible before the card wipes out
    window.setTimeout(
      () => {
        toggleTask(task.id);
        if (willComplete) {
          onNotify?.(`Completed "${task.title}"`);
        }
      },
      reducedMotion ? 0 : 170,
    );
  }, [task.id, task.status, task.title, toggleTask, onNotify, reducedMotion]);

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x > 68) {
      setSwipeOpen(false);
      handleComplete();
      return;
    }
    if (info.offset.x < -56) {
      setSwipeOpen(true);
      return;
    }
    setSwipeOpen(false);
  };

  const handleCardKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (expanded) return;
    if (e.target !== e.currentTarget) return;

    if (e.key === ' ') {
      e.preventDefault();
      handleComplete();
    } else if (e.key === 'Enter') {
      e.preventDefault();
      onExpand(task.id);
    } else if (e.key.toLowerCase() === 'f') {
      e.preventDefault();
      onFocusTask(task);
    }
  };

  const isDone = task.status === 'done';

  return (
    <motion.div
      ref={cardRef}
      layout
      layoutId={`task-card-${task.id}`}
      initial={
        reducedMotion
          ? { opacity: 0 }
          : {
              opacity: 0,
              y: 8,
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
              clipPath: 'inset(0% 0% 0% 100% round 16px)',
              scale: 0.98,
            }
      }
      transition={{
        layout: reducedMotion
          ? { duration: 0.08 }
          : { type: 'spring', stiffness: 320, damping: 28 },
        duration: reducedMotion ? 0.08 : 0.28,
        delay: reducedMotion ? 0 : Math.min(index, 6) * 0.03,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="relative rounded-[var(--radius-lg)] overflow-hidden"
    >
      {/* Swipe reveal layer underneath (visible when card is dragged) */}
      {!expanded && (
        <div
          aria-hidden={!swipeOpen}
          className="absolute inset-0 flex items-center justify-between rounded-[var(--radius-lg)] overflow-hidden pointer-events-none"
        >
          {/* Left side (revealed when dragging right -> Complete) */}
          <div className="h-full flex items-center pl-4 pr-6 bg-[var(--success-bg)] text-[var(--success-fg)] gap-1.5 text-xs font-semibold">
            <Icon icon={Check} size={16} />
            <span>{isDone ? 'Reopen' : 'Done'}</span>
          </div>

          {/* Right side (revealed when dragging left -> Snooze & Delete) */}
          <div className="h-full flex items-center gap-1 pr-2 pointer-events-auto">
            <button
              type="button"
              tabIndex={swipeOpen ? 0 : -1}
              onClick={() => {
                snoozeTask(task.id, 10);
                setSwipeOpen(false);
                onNotify?.(`Snoozed "${task.title}" for 10 min`);
              }}
              className="h-9 px-2.5 rounded-[var(--radius-sm)] bg-[var(--heat-next-bg)] text-[var(--heat-next-fg)] border border-[var(--border)] text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
            >
              <Icon icon={Clock} size={16} />
              <span>10m</span>
            </button>
            <HoldButton
              label="Delete"
              holdingLabel="Hold…"
              size="sm"
              icon={<Icon icon={Trash2} size={16} />}
              onConfirm={() => {
                setSwipeOpen(false);
                removeTask(task.id);
                onNotify?.(`Deleted "${task.title}"`);
              }}
            />
          </div>
        </div>
      )}

      {/* Draggable foreground card */}
      <motion.div
        drag={expanded ? false : 'x'}
        dragDirectionLock
        dragConstraints={{ left: -164, right: 96 }}
        dragElastic={0.2}
        animate={{ x: swipeOpen && !expanded ? -156 : 0 }}
        transition={
          reducedMotion
            ? { duration: 0.08 }
            : { type: 'spring', stiffness: 360, damping: 30 }
        }
        onDragEnd={handleDragEnd}
        tabIndex={expanded ? -1 : 0}
        role="article"
        aria-label={`${task.title}, priority ${heat.lane}${dueText ? `, ${dueText}` : ''}`}
        onKeyDown={handleCardKeyDown}
        className={cn(
          'relative rounded-[var(--radius-lg)] bg-[var(--surface)] border transition-[border-color,box-shadow,transform] duration-200',
          expanded
            ? 'border-[var(--border-strong)] shadow-[var(--shadow-floating)]'
            : 'border-[var(--border)] hover:border-[var(--border-hover)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-[1px]',
        )}
        style={{
          boxShadow:
            heat.isOverdue && !isDone
              ? `var(--shadow-card), 0 0 0 1px ${heat.glowVar}, 0 6px 20px -4px ${heat.glowVar}`
              : undefined,
        }}
      >
        {/* Left thermal heat bar */}
        <span
          aria-hidden="true"
          className="absolute left-0 top-2.5 bottom-2.5 w-[3.5px] rounded-r-full transition-colors duration-300"
          style={{
            background: heat.accentVar,
            opacity: isDone ? 0.35 : Math.max(0.55, heat.intensity),
          }}
        />

        {/* Primary header row — title never jumps position on expand */}
        <div className="flex items-start gap-2.5 pl-3.5 pr-2.5 py-3">
          {/* Action 1: Complete checkbox with Pulse-to-Confirm & SwapIcon */}
          <button
            type="button"
            aria-label={isDone ? `Mark "${task.title}" incomplete` : `Complete "${task.title}"`}
            onClick={(e) => {
              e.stopPropagation();
              handleComplete();
            }}
            className={cn(
              'relative -ml-2 -mt-1 w-11 h-11 sm:w-9 sm:h-9 sm:-ml-1 sm:mt-0 rounded-full flex items-center justify-center shrink-0 cursor-pointer',
              'transition-colors duration-150',
              isDone
                ? 'text-[var(--success-fg)]'
                : 'text-[var(--fg-muted)] hover:text-[var(--fg)]',
            )}
          >
            {/* Expanding pulse ring */}
            <AnimatePresence>
              {pulseKey > 0 && !reducedMotion && (
                <motion.span
                  key={pulseKey}
                  aria-hidden="true"
                  initial={{ scale: 0.9, opacity: 0.55 }}
                  animate={{ scale: 1.75, opacity: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute inset-0 rounded-full border-2 pointer-events-none"
                  style={{ borderColor: heat.accentVar }}
                />
              )}
            </AnimatePresence>

            <span
              className={cn(
                'w-6 h-6 rounded-full flex items-center justify-center border transition-colors',
                isDone
                  ? 'bg-[var(--success-bg)] border-[oklch(from_var(--success)_l_c_h/0.45)]'
                  : 'border-[var(--border-hover)] hover:border-[var(--border-strong)]',
              )}
            >
              <SwapIcon
                activeKey={isDone ? 'done' : 'open'}
                icon={isDone ? Check : Circle}
                size={16}
                className={isDone ? 'opacity-100' : 'opacity-0'}
              />
            </span>
          </button>

          {/* Title & metadata (tap to morph-expand in place) */}
          <div
            className="flex-1 min-w-0 cursor-pointer"
            onClick={() => {
              if (swipeOpen) {
                setSwipeOpen(false);
                return;
              }
              if (!expanded) onExpand(task.id);
            }}
          >
            {expanded ? (
              <input
                type="text"
                value={task.title}
                autoFocus
                onFocus={(e) => {
                  const el = e.currentTarget;
                  el.setSelectionRange(0, 0);
                  el.scrollLeft = 0;
                }}
                aria-label="Task title"
                onChange={(e) => updateTask(task.id, { title: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    onExpand(null);
                  }
                }}
                className="w-full bg-transparent text-sm font-medium text-[var(--fg)] leading-snug focus:outline-none border-b border-[var(--border)] focus:border-[var(--border-strong)] pb-0.5"
              />
            ) : (
              <p
                className={cn(
                  'text-sm font-medium leading-snug break-words [overflow-wrap:anywhere]',
                  isDone && 'line-through text-[var(--fg-muted)]',
                )}
              >
                {task.title}
              </p>
            )}

            {/* Compact metadata row */}
            {!expanded && (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--fg-muted)]">
                {dueText && (
                  <span
                    className="inline-flex items-center gap-1 font-medium"
                    style={{
                      color: heat.isOverdue
                        ? 'var(--heat-now-fg)'
                        : heat.warmedUp
                          ? heat.fgVar
                          : 'var(--fg-secondary)',
                    }}
                  >
                    <Icon icon={CalendarClock} size={16} />
                    <span>{dueText}</span>
                  </span>
                )}

                {heat.warmedUp && !heat.isOverdue && (
                  <span
                    title={`Warmed up from ${task.priority} as deadline nears`}
                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-[11px] font-medium"
                    style={{ background: heat.bgVar, color: heat.fgVar }}
                  >
                    <Icon icon={Flame} size={16} />
                    <span>Warming</span>
                  </span>
                )}

                {task.reminderOffsetMin !== null && task.dueAt && !isDone && (
                  <span className="inline-flex items-center gap-0.5 text-[var(--fg-muted)]">
                    <Icon icon={Bell} size={16} />
                  </span>
                )}

                {task.tag && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[var(--surface-2)] text-[var(--fg-secondary)]">
                    <Icon icon={Hash} size={16} />
                    <span>{task.tag}</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Actions 2 & 3 (Hick's Law: at most 3 visible primary actions per card) */}
          <div className="flex items-center gap-0.5 shrink-0">
            {!expanded && !isDone && (
              <IconButton
                size="sm"
                aria-label={`Focus on "${task.title}"`}
                title="Stage focus (F)"
                onClick={(e) => {
                  e.stopPropagation();
                  onFocusTask(task);
                }}
              >
                <Icon icon={Crosshair} size={16} />
              </IconButton>
            )}

            {expanded ? (
              <IconButton
                size="sm"
                aria-label="Collapse editor"
                onClick={(e) => {
                  e.stopPropagation();
                  onExpand(null);
                }}
              >
                <Icon icon={X} size={16} />
              </IconButton>
            ) : (
              <>
                <IconButton
                  ref={menuBtnRef}
                  size="sm"
                  aria-label={`More actions for "${task.title}"`}
                  aria-expanded={menuOpen}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuOpen((o) => !o);
                  }}
                >
                  <Icon icon={MoreHorizontal} size={16} />
                </IconButton>

                <Popover
                  open={menuOpen}
                  onClose={() => setMenuOpen(false)}
                  anchorRef={menuBtnRef}
                  width={216}
                  ariaLabel={`Task options for ${task.title}`}
                >
                  <div className="p-1.5 space-y-1 text-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpen(false);
                        onExpand(task.id);
                      }}
                      className="w-full text-left px-3 py-2 rounded-[var(--radius-sm)] hover:bg-[var(--surface-2)] cursor-pointer transition-colors"
                    >
                      Edit details
                    </button>
                    {!isDone && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onFocusTask(task);
                        }}
                        className="w-full text-left px-3 py-2 rounded-[var(--radius-sm)] hover:bg-[var(--surface-2)] cursor-pointer flex items-center gap-2 transition-colors"
                      >
                        <Icon icon={Crosshair} size={16} />
                        <span>Focus on this</span>
                      </button>
                    )}
                    {!isDone && (
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          snoozeTask(task.id, 10);
                          onNotify?.(`Snoozed "${task.title}" for 10 min`);
                        }}
                        className="w-full text-left px-3 py-2 rounded-[var(--radius-sm)] hover:bg-[var(--surface-2)] cursor-pointer flex items-center gap-2 transition-colors"
                      >
                        <Icon icon={Clock} size={16} />
                        <span>Snooze 10 min</span>
                      </button>
                    )}

                    <div className="my-1 border-t border-[var(--border-subtle)] pt-1 px-1">
                      <p className="px-2 pb-1 text-[11px] uppercase tracking-wider text-[var(--fg-muted)]">
                        Move priority
                      </p>
                      <div className="grid grid-cols-3 gap-1">
                        {PRIORITIES.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              updateTask(task.id, { priority: p.id });
                              setMenuOpen(false);
                            }}
                            className={cn(
                              'py-1.5 rounded-[var(--radius-sm)] text-xs font-medium cursor-pointer flex items-center justify-center gap-1 border',
                              task.priority === p.id
                                ? 'bg-[var(--surface-2)] border-[var(--border-strong)] text-[var(--fg)]'
                                : 'border-transparent text-[var(--fg-secondary)] hover:bg-[var(--surface-2)]',
                            )}
                          >
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ background: p.dotVar }}
                            />
                            {p.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-1 border-t border-[var(--border-subtle)] p-1">
                      <HoldButton
                        label="Hold to delete"
                        holdingLabel="Keep holding…"
                        icon={<Icon icon={Trash2} size={16} />}
                        className="w-full"
                        onConfirm={() => {
                          setMenuOpen(false);
                          removeTask(task.id);
                          onNotify?.(`Deleted "${task.title}"`);
                        }}
                      />
                    </div>
                  </div>
                </Popover>
              </>
            )}
          </div>
        </div>

        {/* Inline Morphed Detail Editor (Expand the Same Element) */}
        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              key="editor"
              initial={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              animate={reducedMotion ? { opacity: 1 } : { opacity: 1, height: 'auto' }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, height: 0 }}
              transition={{ duration: reducedMotion ? 0.08 : 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="overflow-hidden"
            >
              <div className="px-4 pb-4 pt-1 space-y-3.5 border-t border-[var(--border-subtle)]">
                {/* Notes */}
                <div className="space-y-1">
                  <label
                    htmlFor={`notes-${task.id}`}
                    className="text-xs text-[var(--fg-muted)] font-medium block"
                  >
                    Notes
                  </label>
                  <Textarea
                    id={`notes-${task.id}`}
                    rows={2}
                    value={task.notes}
                    onChange={(e) => updateTask(task.id, { notes: e.target.value })}
                    placeholder="Add context, links, or next steps…"
                  />
                </div>

                {/* Priority Segmented Control */}
                <div className="space-y-1">
                  <span className="text-xs text-[var(--fg-muted)] font-medium block">
                    Heat / Priority
                  </span>
                  <div
                    role="radiogroup"
                    aria-label="Priority"
                    className="grid grid-cols-3 gap-1.5 p-1 rounded-[var(--radius-md)] bg-[var(--surface-2)] border border-[var(--border-subtle)]"
                  >
                    {PRIORITIES.map((p) => {
                      const active = task.priority === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => updateTask(task.id, { priority: p.id })}
                          className={cn(
                            'min-h-[36px] rounded-[var(--radius-sm)] text-xs font-medium cursor-pointer flex items-center justify-center gap-1.5 transition-all',
                            active
                              ? 'bg-[var(--surface)] text-[var(--fg)] shadow-[var(--shadow-card)] border border-[var(--border)]'
                              : 'text-[var(--fg-secondary)] hover:text-[var(--fg)] border border-transparent',
                          )}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ background: p.dotVar }}
                          />
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Deadline (separate Date + Time inputs so nothing ever clips in 3-col lanes or mobile) */}
                <div className="space-y-2">
                  <span className="text-xs text-[var(--fg-muted)] font-medium block">
                    Deadline (date &amp; time)
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      id={`due-date-${task.id}`}
                      type="date"
                      aria-label="Deadline date"
                      value={splitDue.date}
                      onChange={(e) => {
                        const iso = combineDateTimeToIso(
                          e.target.value,
                          splitDue.time,
                        );
                        updateTask(task.id, { dueAt: iso });
                      }}
                    />
                    <Input
                      id={`due-time-${task.id}`}
                      type="time"
                      aria-label="Deadline time"
                      value={splitDue.time}
                      onChange={(e) => {
                        const iso = combineDateTimeToIso(
                          splitDue.date,
                          e.target.value,
                        );
                        updateTask(task.id, { dueAt: iso });
                      }}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        updateTask(task.id, {
                          dueAt: addHours(new Date(), 1).toISOString(),
                        })
                      }
                      className="text-[11px] px-2 py-0.5 rounded-md bg-[var(--surface-2)] text-[var(--fg-secondary)] hover:text-[var(--fg)] border border-[var(--border-subtle)] cursor-pointer"
                    >
                      In 1h
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateTask(task.id, {
                          dueAt: setMinutes(setHours(new Date(), 18), 0).toISOString(),
                        })
                      }
                      className="text-[11px] px-2 py-0.5 rounded-md bg-[var(--surface-2)] text-[var(--fg-secondary)] hover:text-[var(--fg)] border border-[var(--border-subtle)] cursor-pointer"
                    >
                      Today 6pm
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateTask(task.id, {
                          dueAt: setMinutes(
                            setHours(addDays(new Date(), 1), 9),
                            0,
                          ).toISOString(),
                        })
                      }
                      className="text-[11px] px-2 py-0.5 rounded-md bg-[var(--surface-2)] text-[var(--fg-secondary)] hover:text-[var(--fg)] border border-[var(--border-subtle)] cursor-pointer"
                    >
                      Tomorrow 9am
                    </button>
                    {task.dueAt && (
                      <button
                        type="button"
                        onClick={() =>
                          updateTask(task.id, { dueAt: null, reminderOffsetMin: null })
                        }
                        className="text-[11px] px-2 py-0.5 rounded-md text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {/* Reminder & Tag */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label
                      htmlFor={`rem-${task.id}`}
                      className="text-xs text-[var(--fg-muted)] font-medium block"
                    >
                      Reminder
                    </label>
                    <select
                      id={`rem-${task.id}`}
                      aria-label="Reminder offset"
                      value={task.reminderOffsetMin === null ? '' : String(task.reminderOffsetMin)}
                      onChange={(e) => {
                        const val = e.target.value;
                        updateTask(task.id, {
                          reminderOffsetMin: val === '' ? null : Number(val),
                        });
                      }}
                      className="w-full min-h-[42px] sm:min-h-[38px] px-3 rounded-[var(--radius-md)] bg-[var(--surface)] text-[var(--fg)] border border-[var(--border)] hover:border-[var(--border-hover)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)] text-sm"
                    >
                      {REMINDER_OFFSETS.map((opt) => (
                        <option
                          key={opt.label}
                          value={opt.value === null ? '' : String(opt.value)}
                        >
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor={`tag-${task.id}`}
                      className="text-xs text-[var(--fg-muted)] font-medium block"
                    >
                      Tag
                    </label>
                    <Input
                      id={`tag-${task.id}`}
                      value={task.tag ?? ''}
                      onChange={(e) =>
                        updateTask(task.id, {
                          tag: e.target.value.trim().toLowerCase().replace(/^#/, '') || null,
                        })
                      }
                      placeholder="e.g. uni, portfolio, family"
                    />
                  </div>
                </div>

                {/* Footer actions — destructive HoldButton safely separated from Done */}
                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between gap-2">
                  <HoldButton
                    label="Hold to delete"
                    holdingLabel="Keep holding…"
                    icon={<Icon icon={Trash2} size={16} />}
                    onConfirm={() => {
                      onExpand(null);
                      removeTask(task.id);
                      onNotify?.(`Deleted "${task.title}"`);
                    }}
                  />
                  <div className="flex items-center gap-2">
                    {!isDone && (
                      <Button
                        size="sm"
                        variant="surface"
                        leftIcon={<Icon icon={Crosshair} size={16} />}
                        onClick={() => {
                          onExpand(null);
                          onFocusTask(task);
                        }}
                      >
                        Focus
                      </Button>
                    )}
                    <Button size="sm" variant="primary" onClick={() => onExpand(null)}>
                      Done
                    </Button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}
