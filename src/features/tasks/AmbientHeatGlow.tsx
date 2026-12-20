import { motion } from 'motion/react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface AmbientHeatGlowProps {
  activeNowCount: number;
}

/**
 * Subtle animated OKLCH atmospheric glow behind the home headline.
 * Warms gently from calm teal/sand toward coral/amber as the number of "Now"
 * tasks rises, giving ambient thermal awareness without visual clutter.
 */
export function AmbientHeatGlow({ activeNowCount }: AmbientHeatGlowProps) {
  const reducedMotion = useReducedMotion();

  const warmth = Math.min(1, activeNowCount / 4);
  const primaryColor =
    activeNowCount === 0
      ? 'oklch(0.74 0.11 235 / 0.16)'
      : activeNowCount <= 2
        ? 'oklch(0.76 0.15 55 / 0.20)'
        : 'oklch(0.72 0.17 35 / 0.24)';

  const secondaryColor =
    activeNowCount === 0
      ? 'oklch(0.82 0.13 85 / 0.14)'
      : 'oklch(0.82 0.13 85 / 0.18)';

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-12 -left-10 -right-10 h-60 overflow-hidden -z-10"
    >
      <motion.div
        animate={
          reducedMotion
            ? { opacity: 0.85 }
            : {
                opacity: [0.75 + warmth * 0.15, 0.92 + warmth * 0.08, 0.75 + warmth * 0.15],
                scale: [1, 1.04, 1],
              }
        }
        transition={
          reducedMotion
            ? { duration: 0.2 }
            : { duration: 7.5, repeat: Infinity, ease: 'easeInOut' }
        }
        className="w-full h-full blur-3xl transition-[background] duration-700"
        style={{
          background: `radial-gradient(ellipse 60% 70% at 22% 35%, ${primaryColor}, transparent 70%), radial-gradient(ellipse 50% 60% at 68% 45%, ${secondaryColor}, transparent 72%)`,
        }}
      />
    </div>
  );
}
