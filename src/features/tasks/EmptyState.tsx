import { motion } from 'motion/react';
import { Plus, RotateCcw } from 'lucide-react';
import { Button } from '@/components/Button';
import { DecodeText } from '@/components/DecodeText';
import { Icon } from '@/components/Icon';
import type { FilterTab } from '@/features/tasks/types';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface EmptyStateProps {
  activeTab: FilterTab;
  hasFilters: boolean;
  onAddTask: () => void;
  onClearFilters: () => void;
}

const COPY: Record<FilterTab, { title: string; subtitle: string }> = {
  today: {
    title: 'Clear skies for today',
    subtitle: 'Nothing urgent is pressing right now. Capture your next thought whenever it arrives.',
  },
  all: {
    title: 'A quiet thermal canvas',
    subtitle: 'Add a task with a natural time like "review slides tomorrow 10am" and watch Kairos warm it up.',
  },
  upcoming: {
    title: 'Nothing on the horizon yet',
    subtitle: 'Give any task a future date or time to schedule it cleanly into Upcoming.',
  },
  done: {
    title: 'Ready for your first win',
    subtitle: 'Completed tasks collect here and build your daily streak.',
  },
};

export function EmptyState({
  activeTab,
  hasFilters,
  onAddTask,
  onClearFilters,
}: EmptyStateProps) {
  const reducedMotion = useReducedMotion();
  const copy = hasFilters
    ? {
        title: 'No matching tasks',
        subtitle: 'Try widening your search or clearing the active tag filter.',
      }
    : COPY[activeTab];

  return (
    <motion.div
      initial={
        reducedMotion
          ? { opacity: 0 }
          : { opacity: 0, clipPath: 'inset(16% 0% 0% 0% round 22px)' }
      }
      animate={
        reducedMotion
          ? { opacity: 1 }
          : { opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 22px)' }
      }
      transition={{ duration: reducedMotion ? 0.1 : 0.42, ease: [0.22, 1, 0.36, 1] }}
      className="rounded-[var(--radius-xl)] border border-[var(--border)] bg-[var(--surface)] shadow-[var(--shadow-card)] px-6 py-12 text-center flex flex-col items-center gap-4"
    >
      {/* Inline SVG thermal horizon illustration with mask reveal */}
      <motion.div
        aria-hidden="true"
        initial={
          reducedMotion
            ? { opacity: 1 }
            : { clipPath: 'inset(100% 0% 0% 0%)', opacity: 0.4 }
        }
        animate={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 1 }}
        transition={{ duration: reducedMotion ? 0.05 : 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="w-28 h-20 flex items-center justify-center"
      >
        <svg viewBox="0 0 140 96" className="w-full h-full" fill="none">
          <defs>
            <linearGradient id="kairos-sun" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--heat-now)" stopOpacity="0.9" />
              <stop offset="55%" stopColor="var(--heat-next)" stopOpacity="0.85" />
              <stop offset="100%" stopColor="var(--heat-later)" stopOpacity="0.65" />
            </linearGradient>
          </defs>
          {/* Soft concentric thermal rings */}
          <circle cx="70" cy="56" r="36" stroke="var(--border)" strokeWidth="1.2" strokeDasharray="3 4" />
          <circle cx="70" cy="56" r="24" stroke="var(--border-hover)" strokeWidth="1.2" />
          {/* Rising warm sun orb */}
          <circle cx="70" cy="56" r="14" fill="url(#kairos-sun)" />
          {/* Horizon line */}
          <path
            d="M16 68 H124"
            stroke="var(--border-strong)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M36 76 H104"
            stroke="var(--border)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </motion.div>

      <div className="space-y-1.5 max-w-md">
        <h2 className="text-[var(--text-lg)] font-semibold tracking-tight text-[var(--fg)]">
          <DecodeText
            text={copy.title}
            triggerKey={`${activeTab}-${hasFilters}`}
            durationMs={680}
          />
        </h2>
        <p className="text-[var(--text-sm)] text-[var(--fg-secondary)] leading-relaxed">
          {copy.subtitle}
        </p>
      </div>

      {hasFilters ? (
        <Button
          variant="surface"
          size="md"
          leftIcon={<Icon icon={RotateCcw} size={16} />}
          onClick={onClearFilters}
        >
          Clear filters
        </Button>
      ) : (
        <Button
          variant="primary"
          size="md"
          leftIcon={<Icon icon={Plus} size={16} />}
          onClick={onAddTask}
        >
          Add a task
        </Button>
      )}
    </motion.div>
  );
}
