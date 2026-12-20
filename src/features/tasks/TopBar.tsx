import {
  forwardRef,
  useImperativeHandle,
  useRef,
  useState,
  type ChangeEvent,
  type ReactNode,
} from 'react';
import {
  Bell,
  BellOff,
  Cloud,
  CloudOff,
  Download,
  Moon,
  MoreHorizontal,
  Palette,
  RefreshCw,
  Search,
  Sun,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { HoldButton } from '@/components/HoldButton';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/IconButton';
import { Popover } from '@/components/Popover';
import { SwapIcon } from '@/components/SwapIcon';
import type { SyncStatus } from '@/features/sync/useCloudSync';
import type { Theme } from '@/hooks/useTheme';
import { useTaskStore } from '@/store/useTaskStore';

export interface TopBarHandle {
  focusSearch: () => void;
  triggerThemeToggle: () => void;
}

export interface TopBarProps {
  brandNode?: ReactNode;
  theme: Theme;
  onToggleTheme: (el?: HTMLElement | null) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onOpenDesign: () => void;
  onNotify: (message: string) => void;
  upcomingReminderCount?: number;
  remindersMuted?: boolean;
  remindersOpen?: boolean;
  onToggleReminders?: () => void;
  remindersAnchorRef?: React.RefObject<HTMLButtonElement | null>;
  syncStatus?: SyncStatus;
  syncOpen?: boolean;
  onToggleSync?: () => void;
  syncAnchorRef?: React.RefObject<HTMLButtonElement | null>;
}

export const TopBar = forwardRef<TopBarHandle, TopBarProps>(function TopBar(
  {
    brandNode,
    theme,
    onToggleTheme,
    searchQuery,
    onSearchChange,
    onOpenDesign,
    onNotify,
    upcomingReminderCount = 0,
    remindersMuted = false,
    remindersOpen = false,
    onToggleReminders,
    remindersAnchorRef,
    syncStatus = 'local',
    syncOpen = false,
    onToggleSync,
    syncAnchorRef,
  },
  ref,
) {
  const searchRef = useRef<HTMLInputElement>(null);
  const themeBtnRef = useRef<HTMLButtonElement>(null);
  const menuBtnRef = useRef<HTMLButtonElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const internalBellRef = useRef<HTMLButtonElement>(null);
  const internalSyncRef = useRef<HTMLButtonElement>(null);
  const bellRef = remindersAnchorRef ?? internalBellRef;
  const syncRef = syncAnchorRef ?? internalSyncRef;

  const [menuOpen, setMenuOpen] = useState(false);

  const exportJSON = useTaskStore((s) => s.exportJSON);
  const importJSON = useTaskStore((s) => s.importJSON);
  const clearCompleted = useTaskStore((s) => s.clearCompleted);
  const chimeEnabled = useTaskStore((s) => s.chimeEnabled);
  const toggleChime = useTaskStore((s) => s.toggleChime);
  const completedCount = useTaskStore(
    (s) => s.tasks.filter((t) => !t.deletedAt && t.status === 'done').length,
  );

  useImperativeHandle(ref, () => ({
    focusSearch: () => {
      searchRef.current?.focus();
    },
    triggerThemeToggle: () => {
      onToggleTheme(themeBtnRef.current);
    },
  }));

  const handleExport = () => {
    const json = exportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `kairos-tasks-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setMenuOpen(false);
    onNotify('Exported tasks to JSON');
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const result = importJSON(text);
    setMenuOpen(false);
    if (result.ok) {
      onNotify(`Imported ${result.count} task${result.count === 1 ? '' : 's'}`);
    } else {
      onNotify(result.error ?? 'Could not import JSON file');
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border)] bg-[var(--surface-glass)] backdrop-blur-xl">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Brand */}
        <div className="flex items-center gap-2.5 shrink-0">
          <span
            aria-hidden="true"
            className="w-3 h-3 rounded-full"
            style={{
              background: 'var(--grad-progress)',
              boxShadow: '0 0 12px var(--heat-now-glow)',
            }}
          />
          <span className="font-semibold tracking-tight text-base text-[var(--fg)]">
            {brandNode ?? 'Kairos'}
          </span>
        </div>

        {/* Search input (inline on sm+, unobtrusive on mobile via / or top-bar space) */}
        <div className="hidden sm:block flex-1 max-w-sm">
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-3 text-[var(--fg-muted)]">
              <Icon icon={Search} size={16} />
            </span>
            <input
              ref={searchRef}
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  onSearchChange('');
                  searchRef.current?.blur();
                }
              }}
              placeholder="Search tasks… (/)"
              aria-label="Search tasks"
              className="w-full min-h-[38px] pl-9 pr-8 rounded-[var(--radius-pill)] bg-[var(--surface)] text-sm text-[var(--fg)] placeholder:text-[var(--fg-muted)] border border-[var(--border)] hover:border-[var(--border-hover)] focus:outline-none focus:border-[var(--border-strong)] focus:ring-2 focus:ring-[var(--ring)] transition-[border-color,box-shadow] duration-150"
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  onSearchChange('');
                  searchRef.current?.focus();
                }}
                className="absolute right-2 p-1 rounded-full text-[var(--fg-muted)] hover:text-[var(--fg)] cursor-pointer"
              >
                <Icon icon={X} size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Right actions: Cloud Sync, Bell, Dark Mode Wipe Toggle, Origin-aware Menu */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <IconButton
            ref={syncRef}
            variant="ghost"
            aria-label="Phone and laptop cloud sync"
            aria-expanded={syncOpen}
            title="Cross-device sync"
            onClick={onToggleSync}
            className="relative"
          >
            <SwapIcon
              activeKey={syncStatus}
              icon={
                syncStatus === 'syncing'
                  ? RefreshCw
                  : syncStatus === 'offline' || syncStatus === 'error'
                    ? CloudOff
                    : Cloud
              }
              size={20}
              className={syncStatus === 'syncing' ? 'animate-spin' : undefined}
            />
            {syncStatus === 'synced' && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                style={{ background: 'var(--success)' }}
              />
            )}
            {(syncStatus === 'unconfigured' || syncStatus === 'error') && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                style={{ background: 'var(--heat-now)' }}
              />
            )}
          </IconButton>

          <IconButton
            ref={bellRef}
            variant="ghost"
            aria-label="Upcoming reminders"
            aria-expanded={remindersOpen}
            onClick={onToggleReminders}
            className="relative"
          >
            <SwapIcon
              activeKey={remindersMuted ? 'muted' : 'active'}
              icon={remindersMuted ? BellOff : Bell}
              size={20}
            />
            {upcomingReminderCount > 0 && !remindersMuted && (
              <span
                aria-hidden="true"
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full"
                style={{ background: 'var(--heat-now)' }}
              />
            )}
          </IconButton>

          <IconButton
            ref={themeBtnRef}
            variant="surface"
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode (T)`}
            title="Toggle theme (T)"
            onClick={() => onToggleTheme(themeBtnRef.current)}
          >
            <SwapIcon
              activeKey={theme}
              icon={theme === 'light' ? Moon : Sun}
              size={20}
            />
          </IconButton>

          <IconButton
            ref={menuBtnRef}
            variant="ghost"
            aria-label="Open app menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <Icon icon={MoreHorizontal} size={20} />
          </IconButton>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={handleImportFile}
          />

          <Popover
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            anchorRef={menuBtnRef}
            width={244}
            masked
            ariaLabel="Application menu"
          >
            <div className="p-2 space-y-1 text-sm">
              <button
                type="button"
                onClick={handleExport}
                className="w-full text-left px-3 py-2.5 rounded-[var(--radius-sm)] hover:bg-[var(--surface-2)] cursor-pointer flex items-center gap-2.5 transition-colors"
              >
                <Icon icon={Download} size={16} />
                <span>Export tasks (JSON)</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full text-left px-3 py-2.5 rounded-[var(--radius-sm)] hover:bg-[var(--surface-2)] cursor-pointer flex items-center gap-2.5 transition-colors"
              >
                <Icon icon={Upload} size={16} />
                <span>Import tasks (JSON)</span>
              </button>

              <button
                type="button"
                onClick={toggleChime}
                className="w-full text-left px-3 py-2.5 rounded-[var(--radius-sm)] hover:bg-[var(--surface-2)] cursor-pointer flex items-center justify-between gap-2.5 transition-colors"
              >
                <span className="inline-flex items-center gap-2.5">
                  <SwapIcon
                    activeKey={chimeEnabled ? 'on' : 'off'}
                    icon={chimeEnabled ? Volume2 : VolumeX}
                    size={16}
                  />
                  <span>Reminder chime</span>
                </span>
                <span className="text-xs text-[var(--fg-muted)]">
                  {chimeEnabled ? 'On' : 'Off'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenDesign();
                }}
                className="w-full text-left px-3 py-2.5 rounded-[var(--radius-sm)] hover:bg-[var(--surface-2)] cursor-pointer flex items-center gap-2.5 transition-colors"
              >
                <Icon icon={Palette} size={16} />
                <span>Design system</span>
              </button>

              <div className="my-1 border-t border-[var(--border-subtle)] pt-2 px-1">
                <HoldButton
                  label={`Clear completed (${completedCount})`}
                  holdingLabel="Keep holding…"
                  disabled={completedCount === 0}
                  icon={<Icon icon={Trash2} size={16} />}
                  className="w-full"
                  onConfirm={() => {
                    clearCompleted();
                    setMenuOpen(false);
                    onNotify('Cleared completed tasks');
                  }}
                />
              </div>

              <div className="px-3 pt-1.5 pb-1 text-[11px] text-[var(--fg-muted)] border-t border-[var(--border-subtle)] flex flex-wrap gap-x-2.5 gap-y-0.5">
                <span>
                  <kbd className="font-mono">N</kbd> new
                </span>
                <span>
                  <kbd className="font-mono">/</kbd> search
                </span>
                <span>
                  <kbd className="font-mono">F</kbd> focus
                </span>
                <span>
                  <kbd className="font-mono">T</kbd> theme
                </span>
              </div>
            </div>
          </Popover>
        </div>
      </div>
    </header>
  );
});
