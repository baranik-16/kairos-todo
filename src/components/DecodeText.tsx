import { useEffect, useState } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { cn } from '@/lib/cn';

const GLYPHS = '!<>-_\\/[]{}=+*^?#';

export interface DecodeTextProps {
  text: string;
  durationMs?: number;
  delayMs?: number;
  /** Change this key to replay the decode sweep (e.g. on filter/lane updates) */
  triggerKey?: string | number;
  className?: string;
}

/**
 * Signature glyph-decode reveal.
 * Scrambles characters from "!<>-_\/[]{}=+*^?#" and resolves left-to-right over
 * ~700-900ms using requestAnimationFrame. Uses a zero-shift grid overlay so
 * layout never jumps, preserves screen-reader access via aria-label, and skips
 * completely under prefers-reduced-motion.
 */
export function DecodeText({
  text,
  durationMs = 760,
  delayMs = 0,
  triggerKey,
  className,
}: DecodeTextProps) {
  const reducedMotion = useReducedMotion();
  const [rendered, setRendered] = useState(text);

  useEffect(() => {
    if (reducedMotion) {
      setRendered(text);
      return;
    }

    let rafId = 0;
    let startTime: number | null = null;
    const chars = Array.from(text);

    const frame = (now: number) => {
      if (startTime === null) startTime = now;
      const elapsed = now - startTime;

      if (elapsed < delayMs) {
        // Gentle pre-resolve scramble during delay window
        const preview = chars
          .map((ch, idx) => {
            if (ch === ' ') return ' ';
            const seed = Math.floor(elapsed / 55 + idx * 7) % GLYPHS.length;
            return GLYPHS[seed];
          })
          .join('');
        setRendered(preview);
        rafId = requestAnimationFrame(frame);
        return;
      }

      const progress = Math.min(1, (elapsed - delayMs) / Math.max(120, durationMs));
      const resolvedCount = Math.floor(progress * chars.length);

      if (progress >= 1) {
        setRendered(text);
        return;
      }

      const next = chars
        .map((ch, idx) => {
          if (ch === ' ') return ' ';
          if (idx < resolvedCount) return ch;
          const seed = Math.floor(elapsed / 42 + idx * 13) % GLYPHS.length;
          return GLYPHS[seed];
        })
        .join('');

      setRendered(next);
      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(rafId);
  }, [text, durationMs, delayMs, triggerKey, reducedMotion]);

  return (
    <span aria-label={text} className={cn('inline-grid align-baseline', className)}>
      {/* Invisible stable footprint prevents any horizontal layout jitter */}
      <span aria-hidden="true" className="col-start-1 row-start-1 invisible select-none">
        {text}
      </span>
      <span aria-hidden="true" className="col-start-1 row-start-1">
        {reducedMotion ? text : rendered}
      </span>
    </span>
  );
}
