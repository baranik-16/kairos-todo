import { useCallback, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export type Theme = 'light' | 'dark';

const STORAGE_KEY = 'kairos-theme';

function readInitialTheme(): Theme {
  if (typeof document !== 'undefined') {
    const attr = document.documentElement.dataset.theme;
    if (attr === 'light' || attr === 'dark') return attr;
  }
  if (typeof window !== 'undefined') {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored === 'light' || stored === 'dark') return stored;
    } catch {
      // Ignore storage failures
    }
    if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
      return 'dark';
    }
  }
  return 'light';
}

function applyThemeToDOM(next: Theme) {
  const root = document.documentElement;
  root.dataset.theme = next;
  root.style.colorScheme = next;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) {
    meta.setAttribute('content', next === 'dark' ? '#171513' : '#faf8f5');
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage failures
  }
}

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(readInitialTheme);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    applyThemeToDOM(theme);
  }, [theme]);

  const toggleTheme = useCallback(
    (triggerEl?: HTMLElement | null) => {
      const next: Theme = theme === 'light' ? 'dark' : 'light';
      const startTransition =
        typeof document !== 'undefined' &&
        typeof document.startViewTransition === 'function'
          ? document.startViewTransition.bind(document)
          : null;

      // Fallback for reduced motion or unsupported View Transitions API
      if (reducedMotion || !startTransition) {
        if (!reducedMotion) {
          document.documentElement.classList.add('theme-fallback-transition');
          window.setTimeout(() => {
            document.documentElement.classList.remove('theme-fallback-transition');
          }, 180);
        }
        applyThemeToDOM(next);
        setTheme(next);
        return;
      }

      // Compute exact centre of the toggle button (or viewport top-right if triggered by keyboard shortcut)
      const rect = triggerEl?.getBoundingClientRect();
      const x = rect ? rect.left + rect.width / 2 : window.innerWidth - 44;
      const y = rect ? rect.top + rect.height / 2 : 36;
      const maxRadius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y),
      );

      const transition = startTransition(() => {
        flushSync(() => {
          applyThemeToDOM(next);
          setTheme(next);
        });
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${maxRadius}px at ${x}px ${y}px)`,
              ],
            },
            {
              duration: 650,
              easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
              pseudoElement: '::view-transition-new(root)',
            },
          );
        })
        .catch(() => {
          // Ensure theme still applies even if transition is interrupted
          applyThemeToDOM(next);
        });
    },
    [theme, reducedMotion],
  );

  return { theme, toggleTheme };
}
