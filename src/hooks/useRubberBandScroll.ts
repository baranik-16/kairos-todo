import { useEffect, useRef } from 'react';
import { animate, useMotionValue } from 'motion/react';
import { useReducedMotion } from '@/hooks/useReducedMotion';

/**
 * Adds a tactile rubber-band overscroll feel on the main scroll container
 * (wheel at top/bottom edge and touch pull), springing back cleanly.
 */
export function useRubberBandScroll() {
  const y = useMotionValue(0);
  const reducedMotion = useReducedMotion();
  const settleTimer = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  useEffect(() => {
    if (reducedMotion) return;

    const springBack = () => {
      animate(y, 0, {
        type: 'spring',
        stiffness: 320,
        damping: 26,
      });
    };

    const handleWheel = (e: WheelEvent) => {
      const scrollTop = window.scrollY;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;
      const atTop = scrollTop <= 0 && e.deltaY < 0;
      const atBottom = scrollTop >= maxScroll - 1 && e.deltaY > 0;

      if (!atTop && !atBottom) return;

      const current = y.get();
      const impulse = -Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY) * 0.16, 14);
      const next = Math.max(-36, Math.min(36, current + impulse));
      y.set(next);

      if (settleTimer.current !== null) {
        window.clearTimeout(settleTimer.current);
      }
      settleTimer.current = window.setTimeout(springBack, 110);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        touchStartY.current = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (touchStartY.current === null || e.touches.length !== 1) return;
      const delta = e.touches[0].clientY - touchStartY.current;
      const scrollTop = window.scrollY;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;

      if (scrollTop <= 0 && delta > 0) {
        y.set(Math.min(44, delta * 0.22));
      } else if (scrollTop >= maxScroll - 1 && delta < 0) {
        y.set(Math.max(-44, delta * 0.22));
      }
    };

    const handleTouchEnd = () => {
      touchStartY.current = null;
      if (y.get() !== 0) springBack();
    };

    window.addEventListener('wheel', handleWheel, { passive: true });
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      if (settleTimer.current !== null) {
        window.clearTimeout(settleTimer.current);
      }
      window.removeEventListener('wheel', handleWheel);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [reducedMotion, y]);

  return y;
}
