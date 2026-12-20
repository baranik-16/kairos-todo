import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BellOff,
  Check,
  Circle,
  Flame,
  Moon,
  Pause,
  Play,
  Plus,
  Sparkles,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { HoldButton } from '@/components/HoldButton';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Input } from '@/components/Input';
import { Pill } from '@/components/Pill';
import { Popover } from '@/components/Popover';
import { SwapIcon } from '@/components/SwapIcon';
import { ToastViewport, type ToastItem } from '@/components/Toast';
import type { Theme } from '@/hooks/useTheme';

interface DesignShowcaseProps {
  theme: Theme;
  onToggleTheme: (el?: HTMLElement | null) => void;
  onExit: () => void;
}

const NEUTRALS = [
  '--n-50',
  '--n-100',
  '--n-200',
  '--n-300',
  '--n-400',
  '--n-500',
  '--n-600',
  '--n-700',
  '--n-800',
  '--n-900',
  '--n-950',
];

export function DesignShowcase({
  theme,
  onToggleTheme,
  onExit,
}: DesignShowcaseProps) {
  const themeBtnRef = useRef<HTMLButtonElement>(null);
  const popBtnRef = useRef<HTMLButtonElement>(null);
  const [popOpen, setPopOpen] = useState(false);
  const [activePill, setActivePill] = useState<'all' | 'today' | 'upcoming' | 'done'>('today');
  const [checked, setChecked] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = (title: string, description: string, tone: ToastItem['tone'] = 'default') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [
      ...prev,
      {
        id,
        title,
        description,
        tone,
        icon: tone === 'heat' ? <Icon icon={Flame} size={16} /> : <Icon icon={Sparkles} size={16} />,
        actions: [
          {
            label: 'Acknowledge',
            variant: 'primary',
            onClick: () => setToasts((t) => t.filter((x) => x.id !== id)),
          },
        ],
      },
    ]);
  };

  return (
    <div className="min-h-dvh bg-[var(--bg)] text-[var(--fg)] pb-20">
      <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface-glass)] backdrop-blur-xl">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={onExit}
              leftIcon={<Icon icon={ArrowLeft} size={16} />}
            >
              Back to Kairos
            </Button>
            <span className="text-[var(--text-xs)] font-medium uppercase tracking-[0.16em] text-[var(--fg-muted)]">
              Design System · /design
            </span>
          </div>

          <IconButton
            ref={themeBtnRef}
            variant="surface"
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            onClick={() => onToggleTheme(themeBtnRef.current)}
          >
            <SwapIcon
              activeKey={theme}
              icon={theme === 'light' ? Moon : Sun}
              size={20}
            />
          </IconButton>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 sm:px-6 pt-10 space-y-12">
        {/* Typography */}
        <section className="space-y-4">
          <h2 className="text-[var(--text-xs)] uppercase tracking-[0.18em] text-[var(--fg-muted)]">
            01 · Typography & Italic Serif Accent
          </h2>
          <Card className="p-6 space-y-5">
            <h1
              className="font-semibold leading-[1.08]"
              style={{
                fontSize: 'clamp(1.85rem, 4.5vw, var(--text-display))',
                letterSpacing: 'var(--tracking-tight)',
              }}
            >
              What deserves your{' '}
              <em className="font-headline-italic text-[1.12em]">attention</em>{' '}
              today?
            </h1>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-3 pt-2 border-t border-[var(--border)]">
              {[
                ['12px', '--text-xs'],
                ['14px', '--text-sm'],
                ['16px', '--text-base'],
                ['20px', '--text-lg'],
                ['28px', '--text-xl'],
                ['44px', '--text-display'],
              ].map(([label, token]) => (
                <div key={token} className="space-y-1">
                  <span className="text-[var(--text-xs)] text-[var(--fg-muted)] block">
                    {label}
                  </span>
                  <span
                    className="font-medium leading-none block truncate"
                    style={{ fontSize: `var(${token})` }}
                  >
                    Aa
                  </span>
                </div>
              ))}
            </div>
          </Card>
        </section>

        {/* OKLCH Neutrals & Heat */}
        <section className="space-y-4">
          <h2 className="text-[var(--text-xs)] uppercase tracking-[0.18em] text-[var(--fg-muted)]">
            02 · OKLCH Warm Neutrals, Heat Spectrum & Gradients
          </h2>
          <Card className="p-6 space-y-6">
            <div className="grid grid-cols-6 sm:grid-cols-11 gap-2">
              {NEUTRALS.map((token) => (
                <div key={token} className="space-y-1.5">
                  <div
                    className="h-12 rounded-[var(--radius-sm)] border border-[var(--border)]"
                    style={{ background: `var(${token})` }}
                  />
                  <span className="text-[11px] text-[var(--fg-muted)] block text-center">
                    {token.replace('--n-', '')}
                  </span>
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              {[
                {
                  name: 'Now · Hot Coral',
                  accent: '--heat-now',
                  fg: '--heat-now-fg',
                  grad: '--grad-now',
                },
                {
                  name: 'Next · Warm Gold',
                  accent: '--heat-next',
                  fg: '--heat-next-fg',
                  grad: '--grad-next',
                },
                {
                  name: 'Later · Calm Teal',
                  accent: '--heat-later',
                  fg: '--heat-later-fg',
                  grad: '--grad-later',
                },
              ].map((h) => (
                <div
                  key={h.name}
                  className="rounded-[var(--radius-md)] p-4 border border-[var(--border)] space-y-2"
                  style={{ background: `var(${h.grad})` }}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ background: `var(${h.accent})` }}
                    />
                    <span
                      className="text-[var(--text-sm)] font-semibold"
                      style={{ color: `var(${h.fg})` }}
                    >
                      {h.name}
                    </span>
                  </div>
                  <p className="text-[var(--text-xs)] text-[var(--fg-secondary)]">
                    Interpolated via <code>linear-gradient(in oklch, …)</code> with WCAG AA text contrast.
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </section>

        {/* Controls & Motion Primitives */}
        <section className="space-y-4">
          <h2 className="text-[var(--text-xs)] uppercase tracking-[0.18em] text-[var(--fg-muted)]">
            03 · Primitives, SwapIcon, Hold-to-Confirm & Origin-Aware Popover
          </h2>
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-6 space-y-5">
              <div className="flex flex-wrap gap-2">
                <Button
                  variant="primary"
                  onClick={() =>
                    pushToast('Thermal toast triggered', 'OKLCH surface with masked enter/exit.', 'heat')
                  }
                >
                  Trigger Toast
                </Button>
                <Button variant="surface">Surface</Button>
                <Button variant="ghost">Ghost</Button>
                <HoldButton
                  label="Hold to delete"
                  holdingLabel="Keep holding…"
                  icon={<Icon icon={Trash2} size={16} />}
                  onConfirm={() =>
                    pushToast('Confirmed hold', '800ms hold completed cleanly.', 'success')
                  }
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {(['all', 'today', 'upcoming', 'done'] as const).map((tab) => (
                  <Pill
                    key={tab}
                    active={activePill === tab}
                    indicatorLayoutId="design-pill-indicator"
                    onClick={() => setActivePill(tab)}
                    count={tab === 'today' ? 4 : undefined}
                  >
                    {tab[0].toUpperCase() + tab.slice(1)}
                  </Pill>
                ))}
              </div>

              <Input placeholder="Try typing — alpha border & focus ring" />
            </Card>

            <Card className="p-6 space-y-5">
              <p className="text-[var(--text-xs)] text-[var(--fg-muted)]">
                Blurred Icon Swaps (&lt;SwapIcon /&gt;) — matched 1.75px stroke weight:
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <IconButton
                  variant="surface"
                  aria-label="Toggle check"
                  onClick={() => setChecked((v) => !v)}
                >
                  <SwapIcon activeKey={String(checked)} icon={checked ? Check : Circle} size={20} />
                </IconButton>
                <IconButton
                  variant="surface"
                  aria-label="Toggle play pause"
                  onClick={() => setPlaying((v) => !v)}
                >
                  <SwapIcon activeKey={String(playing)} icon={playing ? Pause : Play} size={20} />
                </IconButton>
                <IconButton
                  variant="surface"
                  aria-label="Toggle bell"
                  onClick={() => setMuted((v) => !v)}
                >
                  <SwapIcon activeKey={String(muted)} icon={muted ? BellOff : Bell} size={20} />
                </IconButton>
                <IconButton
                  variant="surface"
                  aria-label="Toggle plus close"
                  onClick={() => setPlusOpen((v) => !v)}
                >
                  <SwapIcon activeKey={String(plusOpen)} icon={plusOpen ? X : Plus} size={20} />
                </IconButton>

                <Button
                  ref={popBtnRef}
                  variant="surface"
                  onClick={() => setPopOpen((o) => !o)}
                >
                  Origin-aware menu
                </Button>

                <Popover
                  open={popOpen}
                  onClose={() => setPopOpen(false)}
                  anchorRef={popBtnRef}
                  masked
                  ariaLabel="Sample origin-aware menu"
                >
                  <div className="p-2 space-y-1">
                    {Array.from({ length: 9 }, (_, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setPopOpen(false)}
                        className="w-full text-left px-3 py-2 rounded-[var(--radius-sm)] text-[var(--text-sm)] hover:bg-[var(--surface-2)] cursor-pointer"
                      >
                        Menu action {i + 1} (masked scroll edge)
                      </button>
                    ))}
                  </div>
                </Popover>
              </div>
            </Card>
          </div>
        </section>
      </main>

      <ToastViewport
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </div>
  );
}
