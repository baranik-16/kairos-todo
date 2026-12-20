import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/cn';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface PillProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  active?: boolean;
  indicatorLayoutId?: string;
  count?: number;
  icon?: ReactNode;
}

export function Pill({
  active = false,
  indicatorLayoutId,
  count,
  icon,
  children,
  className,
  type = 'button',
  ...props
}: PillProps) {
  const reducedMotion = useReducedMotion();

  return (
    <button
      type={type}
      aria-pressed={active}
      className={cn(
        'relative inline-flex items-center gap-1.5 min-h-[40px] sm:min-h-[34px] px-3.5 rounded-[var(--radius-pill)]',
        'text-[var(--text-sm)] font-medium select-none cursor-pointer whitespace-nowrap',
        'border transition-[color,border-color,transform] duration-150 active:scale-[0.97]',
        active
          ? 'text-[var(--fg-inverse)] border-transparent'
          : 'text-[var(--fg-secondary)] border-[var(--border)] bg-[var(--surface)] hover:text-[var(--fg)] hover:border-[var(--border-hover)]',
        className,
      )}
      {...props}
    >
      {active && indicatorLayoutId && (
        <motion.span
          layoutId={indicatorLayoutId}
          aria-hidden="true"
          className="absolute inset-0 rounded-[var(--radius-pill)] bg-[var(--fg)] shadow-[var(--shadow-card)]"
          transition={
            reducedMotion
              ? { duration: 0.05 }
              : { type: 'spring', stiffness: 360, damping: 30 }
          }
        />
      )}
      {active && !indicatorLayoutId && (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-[var(--radius-pill)] bg-[var(--fg)]"
        />
      )}
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {icon}
        <span>{children}</span>
        {typeof count === 'number' && (
          <span
            className={cn(
              'tabular-nums text-[var(--text-xs)] px-1.5 py-0.5 rounded-full leading-none',
              active
                ? 'bg-[oklch(from_var(--fg-inverse)_l_c_h/0.16)] text-[var(--fg-inverse)]'
                : 'bg-[var(--surface-2)] text-[var(--fg-muted)]',
            )}
          >
            {count}
          </span>
        )}
      </span>
    </button>
  );
}
