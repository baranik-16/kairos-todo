import { useEffect, useRef, useState } from 'react';
import { Moon, Palette, Sun } from 'lucide-react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { SwapIcon } from '@/components/SwapIcon';
import { DesignShowcase } from '@/features/design/DesignShowcase';
import { useTheme } from '@/hooks/useTheme';

function isDesignRoute(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.pathname === '/design' || window.location.hash === '#design';
}

export function App() {
  const { theme, toggleTheme } = useTheme();
  const [showDesign, setShowDesign] = useState<boolean>(isDesignRoute);
  const themeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onNav = () => setShowDesign(isDesignRoute());
    window.addEventListener('popstate', onNav);
    window.addEventListener('hashchange', onNav);
    return () => {
      window.removeEventListener('popstate', onNav);
      window.removeEventListener('hashchange', onNav);
    };
  }, []);

  const navigateDesign = (open: boolean) => {
    if (open) {
      window.history.pushState({}, '', '/design');
    } else {
      window.history.pushState({}, '', '/');
    }
    setShowDesign(open);
  };

  if (showDesign) {
    return (
      <DesignShowcase
        theme={theme}
        onToggleTheme={toggleTheme}
        onExit={() => navigateDesign(false)}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--fg)] flex flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--surface-glass)] backdrop-blur-xl">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between">
          <span className="font-semibold tracking-tight text-[var(--text-base)]">
            Kairos
          </span>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Icon icon={Palette} size={16} />}
              onClick={() => navigateDesign(true)}
            >
              Design tokens
            </Button>
            <IconButton
              ref={themeBtnRef}
              variant="surface"
              aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
              onClick={() => toggleTheme(themeBtnRef.current)}
            >
              <SwapIcon
                activeKey={theme}
                icon={theme === 'light' ? Moon : Sun}
                size={20}
              />
            </IconButton>
          </div>
        </div>
      </header>
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="text-center space-y-3 max-w-xl">
          <p className="text-[var(--text-xs)] uppercase tracking-[0.2em] text-[var(--fg-muted)]">
            Phase 1 · Design System Ready
          </p>
          <h1
            className="font-semibold leading-[1.08]"
            style={{
              fontSize: 'clamp(1.9rem, 5vw, var(--text-display))',
              letterSpacing: 'var(--tracking-tight)',
            }}
          >
            What deserves your{' '}
            <em className="font-headline-italic text-[1.12em]">attention</em>{' '}
            today?
          </h1>
          <p className="text-[var(--text-sm)] text-[var(--fg-secondary)]">
            OKLCH thermal tokens, alpha borders, matched icons, and View Transitions dark mode wipe are live.
          </p>
        </div>
      </main>
    </div>
  );
}
