import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

export type IconSize = 16 | 20 | 24;

export interface IconProps {
  icon: LucideIcon;
  size?: IconSize;
  className?: string;
  'aria-hidden'?: boolean;
}

/**
 * Single source of truth for icon geometry.
 * Enforces matched stroke weight (1.75) and consistent size scale (16 / 20 / 24).
 */
export function Icon({
  icon: LucideComponent,
  size = 20,
  className,
  'aria-hidden': ariaHidden = true,
}: IconProps) {
  return (
    <LucideComponent
      size={size}
      strokeWidth={1.75}
      aria-hidden={ariaHidden}
      className={cn('shrink-0', className)}
    />
  );
}
