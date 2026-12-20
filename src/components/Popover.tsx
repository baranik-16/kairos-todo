import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { cn } from '@/lib/cn';

export interface PopoverProps {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  align?: 'start' | 'end' | 'center';
  side?: 'bottom' | 'top';
  width?: number;
  className?: string;
  masked?: boolean;
  ariaLabel?: string;
  children: ReactNode;
}

interface ComputedPosition {
  top: number;
  left: number;
  originX: number;
  originY: number;
}

/**
 * Origin-aware floating popover.
 * Computes exact CSS transform-origin relative to the trigger element's centre
 * so menus scale smoothly out of the exact point tapped.
 */
export function Popover({
  open,
  onClose,
  anchorRef,
  align = 'end',
  side = 'bottom',
  width = 248,
  className,
  masked = false,
  ariaLabel = 'Menu',
  children,
}: PopoverProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [pos, setPos] = useState<ComputedPosition | null>(null);

  useLayoutEffect(() => {
    if (!open) return;

    const compute = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const panelWidth = Math.min(width, vw - 24);
      const panelHeight = panelRef.current?.offsetHeight || 220;
      const gap = 8;

      let left =
        align === 'end'
          ? rect.right - panelWidth
          : align === 'center'
            ? rect.left + rect.width / 2 - panelWidth / 2
            : rect.left;

      left = Math.max(12, Math.min(left, vw - panelWidth - 12));

      const preferTop =
        side === 'top' || (rect.bottom + gap + panelHeight > vh - 12 && rect.top > panelHeight + 24);
      let top = preferTop ? rect.top - gap - panelHeight : rect.bottom + gap;
      top = Math.max(12, Math.min(top, vh - panelHeight - 12));

      const triggerCenterX = rect.left + rect.width / 2;
      const triggerCenterY = rect.top + rect.height / 2;
      const originX = Math.max(0, Math.min(panelWidth, triggerCenterX - left));
      const originY = Math.max(0, Math.min(panelHeight, triggerCenterY - top));

      setPos({ top, left, originX, originY });
    };

    compute();
    const raf = requestAnimationFrame(compute);
    window.addEventListener('resize', compute);
    window.addEventListener('scroll', compute, true);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', compute);
      window.removeEventListener('scroll', compute, true);
    };
  }, [open, anchorRef, align, side, width]);

  useEffect(() => {
    if (!open) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
        anchorRef.current?.focus();
      }
    };

    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target)) return;
      if (anchorRef.current?.contains(target)) return;
      onClose();
    };

    document.addEventListener('keydown', handleKey);
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
    };
  }, [open, onClose, anchorRef]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          role="dialog"
          aria-label={ariaLabel}
          className={cn(
            'fixed z-50 rounded-[var(--radius-lg)] border border-[var(--border)]',
            'bg-[var(--surface-glass)] backdrop-blur-xl shadow-[var(--shadow-floating)]',
            'overflow-hidden',
            className,
          )}
          style={{
            top: pos?.top ?? -9999,
            left: pos?.left ?? -9999,
            width: Math.min(width, typeof window !== 'undefined' ? window.innerWidth - 24 : width),
            transformOrigin: pos ? `${pos.originX}px ${pos.originY}px` : 'top right',
          }}
          initial={
            reducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.88, filter: 'blur(6px)' }
          }
          animate={
            reducedMotion
              ? { opacity: 1 }
              : { opacity: 1, scale: 1, filter: 'blur(0px)' }
          }
          exit={
            reducedMotion
              ? { opacity: 0 }
              : { opacity: 0, scale: 0.9, filter: 'blur(4px)' }
          }
          transition={
            reducedMotion
              ? { duration: 0.1 }
              : { type: 'spring', stiffness: 420, damping: 30, mass: 0.8 }
          }
        >
          <div className={cn(masked && 'max-h-[340px] overflow-y-auto masked-edges thin-scroll')}>
            {children}
          </div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
