import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { cn } from '@/lib/cn';

export interface ToastAction {
  label: string;
  onClick: () => void;
  variant?: 'primary' | 'ghost';
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: 'default' | 'heat' | 'success';
  icon?: ReactNode;
  actions?: ToastAction[];
}

export interface ToastViewportProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  const reducedMotion = useReducedMotion();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-20 sm:bottom-5 right-3 sm:right-5 z-50 flex flex-col gap-2.5 w-[min(380px,calc(100vw-24px))] pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            role="status"
            initial={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.96, clipPath: 'inset(100% 0% 0% 0% round 16px)' }
            }
            animate={
              reducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1, clipPath: 'inset(0% 0% 0% 0% round 16px)' }
            }
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 8, scale: 0.96, clipPath: 'inset(0% 0% 100% 0% round 16px)' }
            }
            transition={{
              duration: reducedMotion ? 0.1 : 0.28,
              ease: [0.22, 1, 0.36, 1],
            }}
            className={cn(
              'pointer-events-auto rounded-[var(--radius-lg)] p-3.5',
              'bg-[var(--surface-glass)] backdrop-blur-xl border border-[var(--border)] shadow-[var(--shadow-floating)]',
              toast.tone === 'heat' && 'border-[oklch(from_var(--heat-now)_l_c_h/0.40)]',
              toast.tone === 'success' && 'border-[oklch(from_var(--success)_l_c_h/0.36)]',
            )}
          >
            <div className="flex items-start gap-3">
              {toast.icon && (
                <div className="mt-0.5 text-[var(--heat-now-fg)] shrink-0">
                  {toast.icon}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-[var(--text-sm)] font-medium text-[var(--fg)] leading-snug">
                  {toast.title}
                </p>
                {toast.description && (
                  <p className="mt-0.5 text-[var(--text-xs)] text-[var(--fg-secondary)] leading-relaxed">
                    {toast.description}
                  </p>
                )}
                {toast.actions && toast.actions.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                    {toast.actions.map((action) => (
                      <button
                        key={action.label}
                        type="button"
                        onClick={action.onClick}
                        className={cn(
                          'min-h-[34px] px-3 rounded-[var(--radius-sm)] text-[var(--text-xs)] font-medium cursor-pointer',
                          'transition-[transform,opacity,border-color] duration-150 active:scale-[0.97]',
                          action.variant === 'primary'
                            ? 'bg-[var(--fg)] text-[var(--fg-inverse)] hover:opacity-90'
                            : 'bg-[var(--surface-2)] text-[var(--fg)] border border-[var(--border)] hover:border-[var(--border-hover)]',
                        )}
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <IconButton
                size="sm"
                aria-label="Dismiss notification"
                onClick={() => onDismiss(toast.id)}
                className="-mr-1 -mt-1"
              >
                <Icon icon={X} size={16} />
              </IconButton>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
