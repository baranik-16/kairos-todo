import { CheckCircle2, Flame, CalendarDays } from 'lucide-react';
import { Icon } from '@/components/Icon';
import type { TaskStats } from '@/lib/heat';

export interface StatsStripProps {
  stats: TaskStats;
}

export function StatsStrip({ stats }: StatsStripProps) {
  const items = [
    {
      label: 'Done today',
      value: stats.completedToday,
      icon: CheckCircle2,
      accent: 'var(--success-fg)',
    },
    {
      label: 'Streak',
      value: `${stats.streak}d`,
      icon: Flame,
      accent: 'var(--heat-now-fg)',
    },
    {
      label: 'Upcoming',
      value: stats.upcoming,
      icon: CalendarDays,
      accent: 'var(--heat-later-fg)',
    },
  ];

  return (
    <div
      aria-label="Daily progress summary"
      className="grid grid-cols-3 gap-2 sm:gap-3"
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-[var(--radius-md)] px-3 py-2.5 bg-[var(--surface)] border border-[var(--border)] shadow-[var(--shadow-card)] flex items-center gap-2.5 min-w-0"
        >
          <span
            className="shrink-0"
            style={{ color: item.accent }}
          >
            <Icon icon={item.icon} size={16} />
          </span>
          <div className="min-w-0">
            <p className="tabular-nums text-[var(--text-base)] font-semibold leading-tight text-[var(--fg)]">
              {item.value}
            </p>
            <p className="text-[var(--text-xs)] text-[var(--fg-muted)] truncate">
              {item.label}
            </p>
          </div>
        </div>
      ))}
    </div>
  );
}
