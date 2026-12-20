import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { Icon } from '@/components/Icon';
import { ToastViewport, type ToastItem } from '@/components/Toast';
import { DesignShowcase } from '@/features/design/DesignShowcase';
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
import {
  computeTaskStats,
  filterTasks,
  groupTasksIntoLanes,
} from '@/lib/heat';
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
  const [showDesign, setShowDesign] = useState<boolean>(isDesignRoute);
  const [activeTab, setActiveTab] = useState<FilterTab>('today');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isFiltering, setIsFiltering] = useState(false);
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [now, setNow] = useState(() => new Date());

  const quickAddRef = useRef<QuickAddHandle>(null);
  const topBarRef = useRef<TopBarHandle>(null);
  const skeletonTimerRef = useRef<number | null>(null);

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
    for (const t of tasks) {
      if (t.tag) set.add(t.tag);
    }
    return Array.from(set).sort();
  }, [tasks]);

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
      pushNotice(`Focus stage ready in Phase 5 ("${task.title}")`);
    },
    [pushNotice],
  );

  useKeyboardShortcuts({
    onNewTask: () => quickAddRef.current?.focus(),
    onSearch: () => topBarRef.current?.focusSearch(),
    onToggleTheme: () => topBarRef.current?.triggerThemeToggle(),
    onFocusTopTask: () => {
      const top = lanes.now[0] ?? lanes.next[0] ?? lanes.later[0];
      if (top) handleFocusTask(top);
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

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--fg)] pb-28 sm:pb-16">
      <TopBar
        ref={topBarRef}
        theme={theme}
        onToggleTheme={toggleTheme}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onOpenDesign={() => navigateDesign(true)}
        onNotify={pushNotice}
      />

      <motion.main
        style={{ y: pageElasticY }}
        className="mx-auto max-w-6xl px-4 sm:px-6 pt-7 sm:pt-10 space-y-6"
      >
        {/* Hero Headline & Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto] gap-5 items-end">
          <div className="space-y-1.5">
            <p className="text-[var(--text-sm)] text-[var(--fg-secondary)]">
              {greetingSubtext}
            </p>
            <h1
              className="font-semibold leading-[1.06] text-[var(--fg)]"
              style={{
                fontSize: 'clamp(1.9rem, 4.6vw, var(--text-display))',
                letterSpacing: 'var(--tracking-tight)',
              }}
            >
              What deserves your{' '}
              <em className="font-headline-italic text-[1.12em]">attention</em>{' '}
              today?
            </h1>
          </div>

          <div className="lg:min-w-[340px]">
            <StatsStrip stats={stats} />
          </div>
        </div>

        {/* Quick Add Bar (top-centre on desktop, fixed thumb-reach on mobile) */}
        <div className="sm:max-w-2xl sm:mx-auto">
          <QuickAddBar
            ref={quickAddRef}
            onAdded={(title) => pushNotice(`Added "${title}"`)}
          />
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

        {/* Three Thermal Lanes (with Doherty-threshold skeleton handoff) */}
        <LayoutGroup>
          <AnimatePresence mode="wait">
            {isFiltering ? (
              <SkeletonLanes key="skeleton" />
            ) : (
              <motion.div
                key={`${activeTab}-${activeTag ?? 'all'}`}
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
                  tasks={lanes.now}
                  expandedTaskId={expandedTaskId}
                  onExpandTask={setExpandedTaskId}
                  onFocusTask={handleFocusTask}
                  onNotify={pushNotice}
                  now={now}
                />
                <PriorityLane
                  priority="next"
                  tasks={lanes.next}
                  expandedTaskId={expandedTaskId}
                  onExpandTask={setExpandedTaskId}
                  onFocusTask={handleFocusTask}
                  onNotify={pushNotice}
                  now={now}
                />
                <PriorityLane
                  priority="later"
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
        </LayoutGroup>
      </motion.main>

      <ToastViewport
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
