import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import { cn } from '@/lib/cn';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export interface HoldButtonProps {
  onConfirm: () => void;
  holdDurationMs?: number;
  label: string;
  holdingLabel?: string;
  icon?: ReactNode;
  variant?: 'danger' | 'neutral';
  className?: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
}

/**
 * Hold-to-confirm destructive action button.
 * Requires holding for 800ms; fills left-to-right with an OKLCH gradient
 * and springs back cleanly if released early. Supports pointer and keyboard (Space/Enter).
 */
export function HoldButton({
  onConfirm,
  holdDurationMs = 800,
  label,
  holdingLabel = 'Hold…',
  icon,
  variant = 'danger',
  className,
  size = 'sm',
  disabled = false,
}: HoldButtonProps) {
  const reducedMotion = useReducedMotion();
  const [holding, setHolding] = useState(false);
  const [progress, setProgress] = useState(0);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const confirmedRef = useRef(false);

  const cancelHold = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setProgress(0);
  }, []);

  const startHold = useCallback(() => {
    if (disabled) return;
    confirmedRef.current = false;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / holdDurationMs);
      setProgress(pct);

      if (pct >= 1) {
        confirmedRef.current = true;
        cancelHold();
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(14);
          } catch {
            // Ignore unsupported vibration
          }
        }
        onConfirm();
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [disabled, holdDurationMs, cancelHold, onConfirm]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={`${label} (press and hold to confirm)`}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        startHold();
      }}
      onPointerUp={cancelHold}
      onPointerLeave={cancelHold}
      onPointerCancel={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          cancelHold();
        }
      }}
      onBlur={cancelHold}
      className={cn(
        'relative overflow-hidden inline-flex items-center justify-center gap-1.5 font-medium select-none cursor-pointer',
        'border transition-[transform,border-color] duration-150',
        holding ? 'scale-[0.97]' : 'scale-100',
        size === 'sm'
          ? 'min-h-[36px] px-3 text-[var(--text-xs)] rounded-[var(--radius-sm)]'
          : 'min-h-[44px] sm:min-h-[38px] px-4 text-[var(--text-sm)] rounded-[var(--radius-md)]',
        variant === 'danger'
          ? 'bg-[var(--danger-bg)] text-[var(--danger-fg)] border-[oklch(from_var(--danger)_l_c_h/0.26)] hover:border-[oklch(from_var(--danger)_l_c_h/0.44)]'
          : 'bg-[var(--surface-2)] text-[var(--fg)] border-[var(--border)] hover:border-[var(--border-hover)]',
        'disabled:opacity-45 disabled:pointer-events-none',
        className,
      )}
    >
      {/* OKLCH gradient fill */}
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 origin-left pointer-events-none"
        style={{
          background:
            variant === 'danger' ? 'var(--grad-danger)' : 'var(--grad-progress)',
        }}
        animate={{ scaleX: progress }}
        transition={
          holding || reducedMotion
            ? { duration: 0 }
            : { type: 'spring', stiffness: 320, damping: 26 }
        }
      />
      <span className="relative z-10 inline-flex items-center gap-1.5">
        {icon}
        <span>{holding ? holdingLabel : label}</span>
      </span>
    </button>
  );
}
