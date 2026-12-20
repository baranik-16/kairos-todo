import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  'aria-label': string;
  size?: 'sm' | 'md';
  variant?: 'ghost' | 'surface' | 'subtle';
}

const variantStyles = {
  ghost:
    'bg-transparent border border-transparent text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:bg-[var(--surface-2)] hover:border-[var(--border)]',
  surface:
    'bg-[var(--surface)] border border-[var(--border)] text-[var(--fg)] hover:border-[var(--border-hover)] shadow-[var(--shadow-card)]',
  subtle:
    'bg-[var(--surface-2)] border border-[var(--border-subtle)] text-[var(--fg-secondary)] hover:text-[var(--fg)] hover:border-[var(--border-hover)]',
};

const sizeStyles = {
  sm: 'min-w-[36px] min-h-[36px] w-9 h-9 rounded-[var(--radius-sm)]',
  md: 'min-w-[44px] min-h-[44px] sm:min-w-[38px] sm:min-h-[38px] w-11 h-11 sm:w-[38px] sm:h-[38px] rounded-[var(--radius-md)]',
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    { size = 'md', variant = 'ghost', className, type = 'button', children, ...props },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center justify-center shrink-0 select-none cursor-pointer',
          'transition-[transform,background-color,border-color,color,box-shadow] duration-150 ease-[var(--ease-out)]',
          'active:scale-[0.95] disabled:opacity-40 disabled:pointer-events-none',
          variantStyles[variant],
          sizeStyles[size],
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  },
);
