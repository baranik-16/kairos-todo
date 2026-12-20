import { useEffect, useMemo, useRef, useState } from 'react';
import { Moon, Palette, Sun } from 'lucide-react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { SwapIcon } from '@/components/SwapIcon';
import { DesignShowcase } from '@/features/design/DesignShowcase';
import { QuickAddBar } from '@/features/tasks/QuickAddBar';
import { useTheme } from '@/hooks/useTheme';
import { computeEffectiveHeat, formatDueSummary, sortTasksByHeat } from '@/lib/heat';
import { useTaskStore } from '@/store/useTaskStore';

function isDesignRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname === '/design' || window.location.hash === '#design';
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const [showDesign, setShowDesign] = useState<boolean>(isDesignRoute);
  const themeBtnRef = useRef<HTMLButtonElement>(null);
  const tasks = useTaskStore((s) => s.tasks);
  const toggleTask = useTaskStore((s) => s.toggle);

  const sortedOpen = useMemo(
    () => sortTasksByHeat(tasks.filter((t) => t.status === 'open')),
    [tasks],
  );

  useEffect(() => {
    const onNav = () => setShowDesign(isDesignRoute());
    window.addEventListener('popstate', onNav);
    window.addEventListener('hashchange', onNav);
    return () => {
      window.removeEventListener('popstate', onNav);
      window.removeEventListener('hashchange', onNav);
    };
  }, []);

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

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--fg)] pb-28 sm:pb-16">
      <header className="border-b border-[var(--border)] bg-[var(--surface-glass)] backdrop-blur-xl">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <span className="font-semibold tracking-tight text-[var(--text-base)]">
            Kairos
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Icon icon={Palette} size={16} />}
              onClick={() => navigateDesign(true)}
            >
              Design
            </Button>
            <IconButton
              ref={themeBtnRef}
              variant="surface"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              onClick={() => toggleTheme(themeBtnRef.current)}
            >
              <SwapIcon
                activeKey={theme}
                icon={theme === 'light' ? Moon : Sun}
                size={20}
              />
            </IconButton>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 sm:px-6 pt-8 space-y-6">
        <h1
          className="font-semibold leading-[1.08]"
          style={{
            fontSize: 'clamp(1.9rem, 5vw, var(--text-display))',
            letterSpacing: 'var(--tracking-tight)',
          }}
        >
          What deserves your{' '}
          <em className="font-headline-italic text-[1.12em]">attention</em>{' '}
          today?
        </h1>

        <QuickAddBar />

        <div className="space-y-2.5">
          {sortedOpen.map((task) => {
            const heat = computeEffectiveHeat(task);
            const due = formatDueSummary(task.dueAt);
            return (
              <Card
                key={task.id}
                interactive
                className="p-3.5 flex items-center justify-between gap-3"
                style={{ borderLeft: `4px solid ${heat.accentVar}` }}
              >
                <div className="min-w-0">
                  <p className="text-[var(--text-sm)] font-medium truncate">
                    {task.title}
                  </p>
                  <p className="text-[var(--text-xs)] text-[var(--fg-muted)]">
                    {heat.lane.toUpperCase()}
                    {due ? ` · ${due}` : ''}
                    {task.tag ? ` · #${task.tag}` : ''}
                  </p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => toggleTask(task.id)}>
                  Done
                </Button>
              </Card>
            );
          })}
        </div>
      </main>
    </div>
  );
}
