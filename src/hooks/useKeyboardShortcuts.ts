import { useEffect } from 'react';

export interface ShortcutHandlers {
  onNewTask: () => void;
  onSearch: () => void;
  onToggleTheme: () => void;
  onFocusTopTask?: () => void;
  onCommandPalette?: () => void;
}

function isEditableElement(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return el.isContentEditable;
}

export function useKeyboardShortcuts({
  onNewTask,
  onSearch,
  onToggleTheme,
  onFocusTopTask,
  onCommandPalette,
}: ShortcutHandlers) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && onCommandPalette) {
        e.preventDefault();
        onCommandPalette();
        return;
      }

      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (isEditableElement(e.target)) return;

      const key = e.key.toLowerCase();
      if (key === 'n') {
        e.preventDefault();
        onNewTask();
      } else if (e.key === '/') {
        e.preventDefault();
        onSearch();
      } else if (key === 't') {
        e.preventDefault();
        onToggleTheme();
      } else if (key === 'f' && onFocusTopTask) {
        e.preventDefault();
        onFocusTopTask();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onNewTask, onSearch, onToggleTheme, onFocusTopTask, onCommandPalette]);
}
