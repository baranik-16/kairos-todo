import {
  forwardRef,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { cn } from '@/lib/cn';

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(function Input({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      className={cn(
        'w-full min-h-[42px] sm:min-h-[38px] px-3.5 rounded-[var(--radius-md)]',
        'bg-[var(--surface)] text-[var(--fg)] placeholder:text-[var(--fg-muted)]',
        'border border-[var(--border)] hover:border-[var(--border-hover)]',
        'focus:border-[var(--border-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]',
        'text-[var(--text-sm)] transition-[border-color,box-shadow] duration-150',
        className,
      )}
      {...props}
    />
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={cn(
        'w-full px-3.5 py-2.5 rounded-[var(--radius-md)] resize-none',
        'bg-[var(--surface-2)] text-[var(--fg)] placeholder:text-[var(--fg-muted)]',
        'border border-[var(--border)] hover:border-[var(--border-hover)]',
        'focus:border-[var(--border-strong)] focus:outline-none focus:ring-2 focus:ring-[var(--ring)]',
        'text-[var(--text-sm)] leading-relaxed transition-[border-color,box-shadow] duration-150',
        className,
      )}
      {...props}
    />
  );
});
