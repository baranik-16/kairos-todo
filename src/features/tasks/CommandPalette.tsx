import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Crosshair,
  Download,
  Moon,
  Palette,
  Plus,
  Search,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Icon } from '@/components/Icon';
import type { FilterTab, Task } from '@/features/tasks/types';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import type { Theme } from '@/hooks/useTheme';
import { cn } from '@/lib/cn';

interface CommandItem {
  id: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  tasks: Task[];
  theme: Theme;
  chimeEnabled: boolean;
  onNewTask: () => void;
  onToggleTheme: () => void;
  onToggleChime: () => void;
  onSelectTab: (tab: FilterTab) => void;
  onFocusTask: (task: Task) => void;
  onExportJSON: () => void;
  onOpenDesign: () => void;
}

/**
 * Lightweight Ctrl+K / Cmd+K quick-action command palette.
 */
export function CommandPalette({
  open,
  onClose,
  tasks,
  theme,
  chimeEnabled,
  onNewTask,
  onToggleTheme,
  onToggleChime,
  onSelectTab,
  onFocusTask,
  onExportJSON,
  onOpenDesign,
}: CommandPaletteProps) {
  const reducedMotion = useReducedMotion();
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIdx(0);
    const raf = requestAnimationFrame(() => inputRef.current?.focus());
    return () => cancelAnimationFrame(raf);
  }, [open]);

  const items = useMemo<CommandItem[]>(() => {
    const base: CommandItem[] = [
      {
        id: 'new',
        label: 'New task',
        hint: 'N',
        icon: <Icon icon={Plus} size={16} />,
        run: onNewTask,
      },
      {
        id: 'theme',
        label: `Switch to ${theme === 'light' ? 'dark' : 'light'} theme`,
        hint: 'T',
        icon: <Icon icon={theme === 'light' ? Moon : Sun} size={16} />,
        run: onToggleTheme,
      },
      {
        id: 'tab-today',
        label: 'View Today',
        icon: <Icon icon={Search} size={16} />,
        run: () => onSelectTab('today'),
      },
      {
        id: 'tab-upcoming',
        label: 'View Upcoming',
        icon: <Icon icon={Search} size={16} />,
        run: () => onSelectTab('upcoming'),
      },
      {
        id: 'tab-done',
        label: 'View Completed',
        icon: <Icon icon={Search} size={16} />,
        run: () => onSelectTab('done'),
      },
      {
        id: 'chime',
        label: `${chimeEnabled ? 'Mute' : 'Enable'} reminder chime`,
        icon: <Icon icon={chimeEnabled ? VolumeX : Volume2} size={16} />,
        run: onToggleChime,
      },
      {
        id: 'export',
        label: 'Export tasks as JSON',
        icon: <Icon icon={Download} size={16} />,
        run: onExportJSON,
      },
      {
        id: 'design',
        label: 'Open Design System (/design)',
        icon: <Icon icon={Palette} size={16} />,
        run: onOpenDesign,
      },
    ];

    const openTasks: CommandItem[] = tasks
      .filter((t) => t.status === 'open')
      .slice(0, 6)
      .map((t) => ({
        id: `focus-${t.id}`,
        label: `Focus: ${t.title}`,
        hint: t.priority.toUpperCase(),
        icon: <Icon icon={Crosshair} size={16} />,
        run: () => onFocusTask(t),
      }));

    const all = [...base, ...openTasks];
    const q = query.trim().toLowerCase();
    if (!q) return all;
    return all.filter((item) => item.label.toLowerCase().includes(q));
  }, [
    tasks,
    theme,
    chimeEnabled,
    query,
    onNewTask,
    onToggleTheme,
    onToggleChime,
    onSelectTab,
    onFocusTask,
    onExportJSON,
    onOpenDesign,
  ]);

  useEffect(() => {
    setActiveIdx(0);
  }, [query]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Command palette"
          className="fixed inset-0 z-50 flex items-start justify-center pt-[14vh] px-4"
        >
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[oklch(from_var(--bg)_l_c_h/0.55)] backdrop-blur-sm"
          />

          <motion.div
            initial={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.94, y: -10, filter: 'blur(6px)' }
            }
            animate={
              reducedMotion
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0, filter: 'blur(0px)' }
            }
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.96, y: -6, filter: 'blur(4px)' }
            }
            transition={{ type: 'spring', stiffness: 380, damping: 30 }}
            className="relative z-10 w-full max-w-lg rounded-[var(--radius-xl)] bg-[var(--surface-glass)] backdrop-blur-xl border border-[var(--border-strong)] shadow-[var(--shadow-floating)] overflow-hidden"
          >
            <div className="flex items-center gap-2.5 px-4 h-13 border-b border-[var(--border)]">
              <Icon icon={Search} size={16} className="text-[var(--fg-muted)]" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    onClose();
                  } else if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveIdx((i) => (items.length ? (i + 1) % items.length : 0));
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIdx((i) =>
                      items.length ? (i - 1 + items.length) % items.length : 0,
                    );
                  } else if (e.key === 'Enter' && items[activeIdx]) {
                    e.preventDefault();
                    const cmd = items[activeIdx];
                    onClose();
                    cmd.run();
                  }
                }}
                placeholder="Type a command or focus a task…"
                aria-label="Search commands"
                className="flex-1 bg-transparent text-[var(--text-sm)] text-[var(--fg)] placeholder:text-[var(--fg-muted)] focus:outline-none"
              />
              <kbd className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-2)] text-[var(--fg-muted)] border border-[var(--border)]">
                Esc
              </kbd>
            </div>

            <div className="max-h-[320px] overflow-y-auto masked-edges thin-scroll p-2 space-y-0.5">
              {items.length === 0 ? (
                <p className="py-8 text-center text-[var(--text-xs)] text-[var(--fg-muted)]">
                  No matching commands
                </p>
              ) : (
                items.map((item, idx) => (
                  <button
                    key={item.id}
                    type="button"
                    onMouseEnter={() => setActiveIdx(idx)}
                    onClick={() => {
                      onClose();
                      item.run();
                    }}
                    className={cn(
                      'w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-[var(--radius-md)] text-left text-[var(--text-sm)] cursor-pointer transition-colors',
                      idx === activeIdx
                        ? 'bg-[var(--surface-2)] text-[var(--fg)]'
                        : 'text-[var(--fg-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]',
                    )}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <span className="text-[var(--fg-muted)]">{item.icon}</span>
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.hint && (
                      <kbd className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface)] text-[var(--fg-muted)] border border-[var(--border)] shrink-0">
                        {item.hint}
                      </kbd>
                    )}
                  </button>
                ))
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
