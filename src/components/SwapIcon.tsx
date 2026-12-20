import type { LucideIcon } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { Icon, type IconSize } from '@/components/Icon';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { cn } from '@/lib/cn';

export interface SwapIconProps {
  activeKey: string;
  icon: LucideIcon;
  size?: IconSize;
  className?: string;
}

/**
 * Crossfades between icon states with scale (0.85 -> 1) and blur (6px -> 0)
 * over ~220ms. Degrades cleanly under prefers-reduced-motion.
 */
export function SwapIcon({
  activeKey,
  icon,
  size = 20,
  className,
}: SwapIconProps) {
  const reducedMotion = useReducedMotion();

  return (
    <span
      className={cn('relative inline-flex items-center justify-center', className)}
      style={{ width: size, height: size }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={activeKey}
          className="inline-flex items-center justify-center"
          initial={
            reducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.85, filter: 'blur(6px)' }
          }
          animate={
            reducedMotion
              ? { opacity: 1 }
              : { opacity: 1, scale: 1, filter: 'blur(0px)' }
          }
          exit={
            reducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.85, filter: 'blur(6px)' }
          }
          transition={{
            duration: reducedMotion ? 0.08 : 0.22,
            ease: [0.22, 1, 0.36, 1],
          }}
        >
          <Icon icon={icon} size={size} />
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
