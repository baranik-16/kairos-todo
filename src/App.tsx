import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Bell, Search, Sparkles, X } from 'lucide-react';
import { DecodeText } from '@/components/DecodeText';
import { Icon } from '@/components/Icon';
import { ToastViewport, type ToastItem } from '@/components/Toast';
import { DesignShowcase } from '@/features/design/DesignShowcase';
import { FocusStage } from '@/features/focus/FocusStage';
import { OverdueBanner } from '@/features/reminders/OverdueBanner';
import { RemindersPopover } from '@/features/reminders/RemindersPopover';
import {
  useReminderScheduler,
  type FiredReminder,
} from '@/features/reminders/useReminderScheduler';
import { SyncPopover } from '@/features/sync/SyncPopover';
import { useCloudSync } from '@/features/sync/useCloudSync';
import { AmbientHeatGlow } from '@/features/tasks/AmbientHeatGlow';
import { CommandPalette } from '@/features/tasks/CommandPalette';
import { EmptyState } from '@/features/tasks/EmptyState';
import { FilterBar } from '@/features/tasks/FilterBar';
import { PriorityLane } from '@/features/tasks/PriorityLane';
import { QuickAddBar, type QuickAddHandle } from '@/features/tasks/QuickAddBar';
import { SkeletonLanes } from '@/features/tasks/SkeletonLanes';
import { StatsStrip } from '@/features/tasks/StatsStrip';
import { TopBar, type TopBarHandle } from '@/features/tasks/TopBar';
import type { FilterTab, Task } from '@/features/tasks/types';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useRubberBandScroll } from '@/hooks/useRubberBandScroll';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/cn';
import {
  computeTaskStats,
  filterTasks,
  formatDueSummary,
  groupTasksIntoLanes,
} from '@/lib/heat';
import { useFocusStore } from '@/store/useFocusStore';
import { useTaskStore } from '@/store/useTaskStore';

function isDesignRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname === '/design' || window.location.hash === '#design';
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const reducedMotion = useReducedMotion();
  const pageElasticY = useRubberBandScroll();

  const tasks = useTaskStore((s) => s.tasks);
  const toggleTask = useTaskStore((s) => s.toggle);
  const snoozeTask = useTaskStore((s) => s.snooze);
  const rescheduleOverdueToToday = useTaskStore((s) => s.rescheduleOverdueToToday);
  const chimeEnabled = useTaskStore((s) => s.chimeEnabled);
  const toggleChime = useTaskStore((s) => s.toggleChime);
  const exportJSON = useTaskStore((s) => s.exportJSON);

  const focusTaskId = useFocusStore((s) => s.taskId);
  const openFocusStage = useFocusStore((s) => s.openStage);
  const closeFocusStage = useFocusStore((s) => s.closeStage);

  const [showDesign, setShowDesign] = useState<boolean>(isDesignRoute);
  const [activeTab, setActiveTab] = useState<FilterTab>('today');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFiltering, setIsFiltering] = useState(false);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [now, setNow] = useState(() => new Date());
  const [paletteOpen, setPaletteOpen] = useState(false);

  // Reminders & Sync UI state
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [remindersMuted, setRemindersMuted] = useState(false);
  const [overdueDismissed, setOverdueDismissed] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);

  const quickAddRef = useRef<QuickAddHandle>(null);
  const topBarRef = useRef<TopBarHandle>(null);
  const bellRef = useRef<HTMLButtonElement>(null);
  const syncRef = useRef<HTMLButtonElement>(null);
  const skeletonTimerRef = useRef<number | null>(null);

  const visibleTasks = useMemo(() => tasks.filter((t) => !t.deletedAt), [tasks]);

  const stagedTask = useMemo(
    () => (focusTaskId ? visibleTasks.find((t) => t.id === focusTaskId) ?? null : null),
    [focusTaskId, visibleTasks],
  );

  // Clean up if a persisted focus task was removed
  useEffect(() => {
    if (focusTaskId && !stagedTask) {
      closeFocusStage();
    }
  }, [focusTaskId, stagedTask, closeFocusStage]);

  // Refresh "now" every 30s so heat rises dynamically as deadlines near
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onNav = () => setShowDesign(isDesignRoute());
    window.addEventListener('popstate', onNav);
    window.addEventListener('hashchange', onNav);
    return () => {
      window.removeEventListener('popstate', onNav);
      window.removeEventListener('hashchange', onNav);
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushNotice = useCallback((message: string) => {
    const id = crypto.randomUUID();
    setToasts((prev) => [
      ...prev.slice(-3),
      {
        id,
        title: message,
        icon: <Icon icon={Sparkles} size={16} />,
      },
    ]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  const handleReminderFire = useCallback(
    (fired: FiredReminder) => {
      const dueSummary = formatDueSummary(fired.task.dueAt) ?? 'Due soon';
      setToasts((prev) => [
        ...prev.slice(-3),
        {
          id: fired.id,
          title: fired.task.title,
          description: `Reminder · ${dueSummary}`,
          tone: 'heat',
          icon: <Icon icon={Bell} size={16} />,
          actions: [
            {
              label: 'Done',
              variant: 'primary',
              onClick: () => {
                toggleTask(fired.task.id);
                dismissToast(fired.id);
              },
            },
            {
              label: 'Snooze 10 min',
              variant: 'ghost',
              onClick: () => {
                snoozeTask(fired.task.id, 10);
                dismissToast(fired.id);
                pushNotice(`Snoozed "${fired.task.title}" for 10 min`);
              },
            },
          ],
        },
      ]);
    },
    [toggleTask, snoozeTask, dismissToast, pushNotice],
  );

  const { permission, requestPermission, upcomingReminders } =
    useReminderScheduler({
      muted: remindersMuted,
      onReminderFire: handleReminderFire,
    });

  const handlePairedFromLink = useCallback(() => {
    pushNotice('Device paired! Syncing tasks across your devices…');
  }, [pushNotice]);

  const cloudSync = useCloudSync({
    onPairedFromLink: handlePairedFromLink,
  });

  // Tap Pill -> Skeleton -> Handoff (under 320ms, Doherty Threshold)
  const triggerFilterHandoff = useCallback(
    (next: () => void) => {
      if (skeletonTimerRef.current !== null) {
        window.clearTimeout(skeletonTimerRef.current);
      }
      setExpandedTaskId(null);
      next();
      if (reducedMotion) return;

      setIsFiltering(true);
      skeletonTimerRef.current = window.setTimeout(() => {
        setIsFiltering(false);
        skeletonTimerRef.current = null;
      }, 190);
    },
    [reducedMotion],
  );

  const handleSelectTab = useCallback(
    (tab: FilterTab) => {
      if (tab === activeTab) return;
      triggerFilterHandoff(() => setActiveTab(tab));
    },
    [activeTab, triggerFilterHandoff],
  );

  const handleSelectTag = useCallback(
    (tag: string | null) => {
      triggerFilterHandoff(() => setActiveTag(tag));
    },
    [triggerFilterHandoff],
  );

  const stats = useMemo(() => computeTaskStats(tasks, now), [tasks, now]);

  const tabCounts = useMemo<Record<FilterTab, number>>(
    () => ({
      all: filterTasks(tasks, 'all', null, '', now).length,
      today: filterTasks(tasks, 'today', null, '', now).length,
      upcoming: filterTasks(tasks, 'upcoming', null, '', now).length,
      done: filterTasks(tasks, 'done', null, '', now).length,
    }),
    [tasks, now],
  );

  const availableTags = useMemo(() => {
    const set = new Set<string>();
    for (const t of visibleTasks) {
      if (t.tag) set.add(t.tag);
    }
    return Array.from(set).sort();
  }, [visibleTasks]);

  const filteredTasks = useMemo(
    () => filterTasks(tasks, activeTab, activeTag, searchQuery, now),
    [tasks, activeTab, activeTag, searchQuery, now],
  );

  const lanes = useMemo(
    () => groupTasksIntoLanes(filteredTasks, now),
    [filteredTasks, now],
  );

  const handleFocusTask = useCallback(
    (task: Task) => {
      setExpandedTaskId(null);
      setRemindersOpen(false);
      openFocusStage(task.id);
    },
    [openFocusStage],
  );

  const handleCompleteFromFocus = useCallback(
    (task: Task) => {
      if (task.status === 'open') {
        toggleTask(task.id);
        pushNotice(`Completed "${task.title}"`);
      }
    },
    [toggleTask, pushNotice],
  );

  const handleDownloadExport = useCallback(() => {
    const json = exportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kairos-tasks-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    pushNotice('Exported tasks to JSON');
  }, [exportJSON, pushNotice]);

  useKeyboardShortcuts({
    onNewTask: () => {
      if (!stagedTask) quickAddRef.current?.focus();
    },
    onSearch: () => {
      if (!stagedTask) topBarRef.current?.focusSearch();
    },
    onToggleTheme: () => topBarRef.current?.triggerThemeToggle(),
    onFocusTopTask: () => {
      if (stagedTask) return;
      const top = lanes.now[0] ?? lanes.next[0] ?? lanes.later[0];
      if (top) handleFocusTask(top);
    },
    onCommandPalette: () => {
      if (!stagedTask) setPaletteOpen((o) => !o);
    },
  });

  const navigateDesign = (open: boolean) => {
    window.history.pushState({}, '', open ? '/design' : '/');
    setShowDesign(open);
  };

  if (showDesign) {
    return (
      <DesignShowcase
        theme={theme}
        onToggleTheme={toggleTheme}
        onExit={() => navigateDesign(false)}
      />
    );
  }

  const greetingSubtext = [
    format(now, 'EEEE, MMM d'),
    `${stats.dueToday} due today`,
    stats.overdue > 0 ? `${stats.overdue} overdue` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  const isStaged = Boolean(stagedTask);
  const laneDecodeKey = `${activeTab}-${activeTag ?? 'none'}`;
  const hasFilters = Boolean(activeTag || searchQuery.trim());

  return (
    <LayoutGroup>
      <div className="min-h-dvh bg-[var(--bg)] text-[var(--fg)] pb-32 sm:pb-16 overflow-x-clip">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-[var(--radius-md)] focus:bg-[var(--fg)] focus:text-[var(--fg-inverse)]"
        >
          Skip to tasks
        </a>
        {/* Background workspace — dims to 25% & blurs to 8px when Focus Stage is active.
            Important: avoid applying transform/filter when unstaged so mobile QuickAddBar
            remains cleanly fixed to the viewport rather than trapped in a containing block. */}
        <div
          aria-hidden={isStaged}
          style={
            isStaged
              ? {
                  opacity: 0.25,
                  filter: reducedMotion ? 'none' : 'blur(8px)',
                  transform: reducedMotion ? 'none' : 'scale(0.99)',
                  transition: reducedMotion
                    ? 'opacity 100ms ease'
                    : 'opacity 300ms cubic-bezier(0.22, 1, 0.36, 1), filter 300ms cubic-bezier(0.22, 1, 0.36, 1), transform 300ms cubic-bezier(0.22, 1, 0.36, 1)',
                }
              : {
                  opacity: 1,
                  transition: reducedMotion
                    ? 'opacity 100ms ease'
                    : 'opacity 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                }
          }
          className={cn(isStaged && 'pointer-events-none select-none')}
        >
          <TopBar
            ref={topBarRef}
            brandNode={<DecodeText text="Kairos" durationMs={640} />}
            theme={theme}
            onToggleTheme={toggleTheme}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            onOpenDesign={() => navigateDesign(true)}
            onNotify={pushNotice}
            upcomingReminderCount={upcomingReminders.length}
            remindersMuted={remindersMuted}
            remindersOpen={remindersOpen}
            onToggleReminders={() => {
              setSyncOpen(false);
              setRemindersOpen((o) => !o);
            }}
            remindersAnchorRef={bellRef}
            syncStatus={cloudSync.status}
            syncOpen={syncOpen}
            onToggleSync={() => {
              setRemindersOpen(false);
              setSyncOpen((o) => !o);
            }}
            syncAnchorRef={syncRef}
          />

          <SyncPopover
            open={syncOpen}
            onClose={() => setSyncOpen(false)}
            anchorRef={syncRef}
            syncKey={cloudSync.syncKey}
            status={cloudSync.status}
            lastSyncedAt={cloudSync.lastSyncedAt}
            errorMsg={cloudSync.errorMsg}
            onCreateNewKey={cloudSync.createNewSyncKey}
            onConnectKey={cloudSync.connectExistingKey}
            onDisconnect={cloudSync.disconnect}
            onSyncNow={cloudSync.syncNow}
            onNotify={pushNotice}
          />

          <RemindersPopover
            open={remindersOpen}
            onClose={() => setRemindersOpen(false)}
            anchorRef={bellRef}
            upcoming={upcomingReminders}
            muted={remindersMuted}
            onToggleMute={() => setRemindersMuted((m) => !m)}
            permission={permission}
            onRequestPermission={requestPermission}
            onNotify={pushNotice}
          />

          <main
            id="main-content"
            className="relative mx-auto max-w-6xl px-4 sm:px-6 pt-7 sm:pt-10 space-y-6 isolate"
          >
            {/* Dynamic OKLCH Thermal Glow reacting to active "Now" load */}
            <AmbientHeatGlow activeNowCount={stats.activeNowCount} />

            {/* Hero Headline (with DecodeText timed so italic *attention* lands last) & Stats */}
            <motion.div style={{ y: pageElasticY }} className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-5 items-end">
                <div className="space-y-1.5">
                  <p className="text-sm text-[var(--fg-secondary)]">
                    {greetingSubtext}
                  </p>
                  <h1
                    className="font-semibold leading-[1.06] text-[var(--fg)]"
                    style={{
                      fontSize: 'clamp(1.9rem, 4.6vw, var(--text-display))',
                      letterSpacing: 'var(--tracking-tight)',
                    }}
                  >
                    <DecodeText text="What deserves your" durationMs={520} />{' '}
                    <em className="font-headline-italic text-[1.12em]">
                      <DecodeText
                        text="attention"
                        delayMs={320}
                        durationMs={560}
                      />
                    </em>{' '}
                    <DecodeText text="today?" delayMs={160} durationMs={460} />
                  </h1>
                </div>

                <div className="lg:min-w-[340px]">
                  <StatsStrip stats={stats} />
                </div>
              </div>

              {/* Calm Overdue Reschedule Banner */}
              <OverdueBanner
                overdueCount={stats.overdue}
                dismissed={overdueDismissed}
                onReschedule={() => {
                  const moved = rescheduleOverdueToToday();
                  setNow(new Date());
                  if (moved > 0) {
                    pushNotice(
                      `Moved ${moved} overdue ${moved === 1 ? 'task' : 'tasks'} to today`,
                    );
                  }
                }}
                onDismiss={() => setOverdueDismissed(true)}
              />
            </motion.div>

            {/* Quick Add Bar (top-centre on desktop, fixed viewport bottom on mobile) */}
            <div className="sm:max-w-2xl sm:mx-auto">
              <QuickAddBar
                ref={quickAddRef}
                onAdded={(title) => pushNotice(`Added "${title}"`)}
              />
            </div>

            <motion.div style={{ y: pageElasticY }} className="space-y-6">
              {/* Mobile search input (scrolls with page so header stays roomy on 360px screens) */}
              <div className="sm:hidden relative flex items-center">
                <span className="pointer-events-none absolute left-3.5 text-[var(--fg-muted)]">
                  <Icon icon={Search} size={16} />
                </span>
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tasks…"
                  aria-label="Search tasks"
                  className="w-full min-h-[42px] pl-10 pr-9 rounded-[var(--radius-pill)] bg-[var(--surface)] text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] border border-[var(--border)] focus:outline-none focus:border-[var(--border-strong)] focus:ring-2 focus:ring-[var(--ring)]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 p-1 rounded-full text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
                  >
                    <Icon icon={X} size={16} />
                  </button>
                )}
              </div>

              {/* Filter Pills & Tags */}
              <FilterBar
                activeTab={activeTab}
                onSelectTab={handleSelectTab}
                counts={tabCounts}
                tags={availableTags}
                activeTag={activeTag}
                onSelectTag={handleSelectTag}
              />

              {/* Three Thermal Lanes OR Warm Masked Empty State */}
              <AnimatePresence mode="wait">
                {isFiltering ? (
                  <SkeletonLanes key="skeleton" />
                ) : filteredTasks.length === 0 ? (
                  <EmptyState
                    key={`empty-${laneDecodeKey}`}
                    activeTab={activeTab}
                    hasFilters={hasFilters}
                    onAddTask={() => quickAddRef.current?.focus()}
                    onClearFilters={() => {
                      setActiveTag(null);
                      setSearchQuery('');
                    }}
                  />
                ) : (
                  <motion.div
                    key={laneDecodeKey}
                    initial={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, filter: 'blur(5px)' }
                    }
                    animate={
                      reducedMotion
                        ? { opacity: 1 }
                        : { opacity: 1, filter: 'blur(0px)' }
                    }
                    exit={
                      reducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, filter: 'blur(4px)' }
                    }
                    transition={{ duration: reducedMotion ? 0.08 : 0.18 }}
                    className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start"
                  >
                    <PriorityLane
                      priority="now"
                      titleNode={
                        <DecodeText
                          text="Now"
                          triggerKey={laneDecodeKey}
                          durationMs={520}
                        />
                      }
                      tasks={lanes.now}
                      expandedTaskId={expandedTaskId}
                      onExpandTask={setExpandedTaskId}
                      onFocusTask={handleFocusTask}
                      onNotify={pushNotice}
                      now={now}
                    />
                    <PriorityLane
                      priority="next"
                      titleNode={
                        <DecodeText
                          text="Next"
                          triggerKey={laneDecodeKey}
                          delayMs={80}
                          durationMs={520}
                        />
                      }
                      tasks={lanes.next}
                      expandedTaskId={expandedTaskId}
                      onExpandTask={setExpandedTaskId}
                      onFocusTask={handleFocusTask}
                      onNotify={pushNotice}
                      now={now}
                    />
                    <PriorityLane
                      priority="later"
                      titleNode={
                        <DecodeText
                          text="Later"
                          triggerKey={laneDecodeKey}
                          delayMs={160}
                          durationMs={520}
                        />
                      }
                      tasks={lanes.later}
                      expandedTaskId={expandedTaskId}
                      onExpandTask={setExpandedTaskId}
                      onFocusTask={handleFocusTask}
                      onNotify={pushNotice}
                      now={now}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          </main>
        </div>

        {/* Stage the Focus Overlay */}
        <FocusStage
          task={stagedTask}
          onCompleteTask={handleCompleteFromFocus}
        />

        {/* Ctrl+K Quick Command Palette */}
        <CommandPalette
          open={paletteOpen}
          onClose={() => setPaletteOpen(false)}
          tasks={visibleTasks}
          theme={theme}
          chimeEnabled={chimeEnabled}
          onNewTask={() => quickAddRef.current?.focus()}
          onToggleTheme={() => topBarRef.current?.triggerThemeToggle()}
          onToggleChime={toggleChime}
          onSelectTab={handleSelectTab}
          onFocusTask={handleFocusTask}
          onExportJSON={handleDownloadExport}
          onOpenDesign={() => navigateDesign(true)}
        />

        <ToastViewport toasts={toasts} onDismiss={dismissToast} />
      </div>
    </LayoutGroup>
  );
}
