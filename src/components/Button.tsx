import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'ghost' | 'danger' | 'surface';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--fg)] text-[var(--fg-inverse)] border border-transparent hover:opacity-92 shadow-[var(--shadow-card)]',
  surface:
    'bg-[var(--surface)] text-[var(--fg)] border border-[var(--border)] hover:border-[var(--border-hover)] shadow-[var(--shadow-card)]',
  ghost:
    'bg-transparent text-[var(--fg-secondary)] border border-transparent hover:bg-[var(--surface-2)] hover:text-[var(--fg)] hover:border-[var(--border-subtle)]',
  danger:
    'bg-[var(--danger-bg)] text-[var(--danger-fg)] border border-[oklch(from_var(--danger)_l_c_h/0.22)] hover:border-[oklch(from_var(--danger)_l_c_h/0.40)]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] sm:min-h-[36px] px-3 text-[var(--text-xs)] gap-1.5 rounded-[var(--radius-sm)]',
  md: 'min-h-[44px] sm:min-h-[38px] px-4 text-[var(--text-sm)] gap-2 rounded-[var(--radius-md)]',
  lg: 'min-h-[48px] px-5 text-[var(--text-base)] gap-2 rounded-[var(--radius-lg)]',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'surface',
    size = 'md',
    leftIcon,
    rightIcon,
    className,
    children,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex items-center justify-center font-medium select-none cursor-pointer',
        'transition-[transform,opacity,background-color,border-color,box-shadow] duration-150 ease-[var(--ease-out)]',
        'active:scale-[0.97] disabled:opacity-45 disabled:pointer-events-none',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {leftIcon}
      {children}
      {rightIcon}
    </button>
  );
});
