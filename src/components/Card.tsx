import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  interactive?: boolean;
}

export function Card({
  elevated = false,
  interactive = false,
  className,
  ...props
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-[var(--radius-lg)] bg-[var(--surface)] border border-[var(--border)]',
        elevated ? 'shadow-[var(--shadow-floating)]' : 'shadow-[var(--shadow-card)]',
        interactive &&
          'transition-[border-color,box-shadow,transform] duration-200 ease-[var(--ease-out)] hover:border-[var(--border-hover)] hover:shadow-[var(--shadow-card-hover)]',
        className,
      )}
      {...props}
    />
  );
}
