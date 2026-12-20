import { useState, type FormEvent, type RefObject } from 'react';
import { formatDistanceToNow } from 'date-fns';
import {
  Check,
  Cloud,
  CloudOff,
  Copy,
  Link2,
  RefreshCw,
  Smartphone,
} from 'lucide-react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Input } from '@/components/Input';
import { Popover } from '@/components/Popover';
import { buildPairLink } from '@/features/sync/syncClient';
import type { SyncStatus } from '@/features/sync/useCloudSync';

export interface SyncPopoverProps {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  syncKey: string | null;
  status: SyncStatus;
  lastSyncedAt: string | null;
  errorMsg: string | null;
  onCreateNewKey: () => string;
  onConnectKey: (raw: string) => { ok: boolean; error?: string };
  onDisconnect: () => void;
  onSyncNow: () => Promise<boolean>;
  onNotify: (msg: string) => void;
}

const STATUS_BADGE: Record<SyncStatus, { label: string; color: string; bg: string }> = {
  local: {
    label: 'Local only',
    color: 'var(--fg-secondary)',
    bg: 'var(--surface-2)',
  },
  syncing: {
    label: 'Syncing…',
    color: 'var(--heat-later-fg)',
    bg: 'var(--heat-later-bg)',
  },
  synced: {
    label: 'Live sync active',
    color: 'var(--success-fg)',
    bg: 'var(--success-bg)',
  },
  offline: {
    label: 'Offline (saved locally)',
    color: 'var(--heat-next-fg)',
    bg: 'var(--heat-next-bg)',
  },
  unconfigured: {
    label: 'Connect Vercel Storage',
    color: 'var(--heat-now-fg)',
    bg: 'var(--heat-now-bg)',
  },
  error: {
    label: 'Sync error',
    color: 'var(--danger-fg)',
    bg: 'var(--danger-bg)',
  },
};

export function SyncPopover({
  open,
  onClose,
  anchorRef,
  syncKey,
  status,
  lastSyncedAt,
  errorMsg,
  onCreateNewKey,
  onConnectKey,
  onDisconnect,
  onSyncNow,
  onNotify,
}: SyncPopoverProps) {
  const [inputCode, setInputCode] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);

  const badge = STATUS_BADGE[status];

  const handleConnect = (e: FormEvent) => {
    e.preventDefault();
    const res = onConnectKey(inputCode);
    if (!res.ok) {
      setFormError(res.error ?? 'Invalid sync code.');
      return;
    }
    setFormError(null);
    setInputCode('');
    onNotify('Connected to sync vault');
  };

  const copyText = async (text: string, kind: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      onNotify(kind === 'link' ? 'Copied 1-tap phone pair link' : 'Copied sync code');
      window.setTimeout(() => setCopiedType(null), 1800);
    } catch {
      onNotify('Copy failed — select and copy manually');
    }
  };

  return (
    <Popover
      open={open}
      onClose={onClose}
      anchorRef={anchorRef}
      width={340}
      ariaLabel="Cross-device cloud sync"
    >
      <div className="p-4 space-y-3.5">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="text-sm font-semibold text-[var(--fg)] flex items-center gap-1.5">
              <Icon icon={Smartphone} size={16} />
              <span>Phone &amp; Laptop Sync</span>
            </h2>
            <p className="text-[11px] text-[var(--fg-muted)] mt-0.5">
              {lastSyncedAt
                ? `Synced ${formatDistanceToNow(new Date(lastSyncedAt), { addSuffix: true })}`
                : 'Keep tasks in sync across your devices'}
            </p>
          </div>
          <span
            className="text-[11px] font-medium px-2 py-0.5 rounded-full shrink-0"
            style={{ color: badge.color, background: badge.bg }}
          >
            {badge.label}
          </span>
        </div>

        {/* Not connected yet */}
        {!syncKey ? (
          <div className="space-y-3">
            <p className="text-xs text-[var(--fg-secondary)] leading-relaxed">
              Generate a private sync code once, then open the pair link on your phone — tasks added on either device will sync automatically.
            </p>

            <Button
              variant="primary"
              size="md"
              className="w-full"
              leftIcon={<Icon icon={Cloud} size={16} />}
              onClick={() => {
                onCreateNewKey();
                onNotify('Created private sync vault');
              }}
            >
              Start syncing this device
            </Button>

            <div className="relative py-1 flex items-center gap-2 text-[11px] text-[var(--fg-muted)]">
              <span className="flex-1 h-px bg-[var(--border-subtle)]" />
              <span>or join an existing code</span>
              <span className="flex-1 h-px bg-[var(--border-subtle)]" />
            </div>

            <form onSubmit={handleConnect} className="space-y-2">
              <Input
                value={inputCode}
                onChange={(e) => {
                  setInputCode(e.target.value);
                  setFormError(null);
                }}
                placeholder="Paste sync code (e.g. kairos-7f3a-…)"
                aria-label="Existing sync code"
              />
              {formError && (
                <p className="text-xs text-[var(--danger-fg)]">{formError}</p>
              )}
              <Button type="submit" variant="surface" size="sm" className="w-full">
                Connect with code
              </Button>
            </form>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Connected Sync Key Card */}
            <div className="rounded-[var(--radius-md)] p-3 bg-[var(--surface-2)] border border-[var(--border)] space-y-2">
              <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--fg-muted)]">
                Your private sync code
              </p>
              <p className="font-mono text-xs text-[var(--fg)] break-all select-all">
                {syncKey}
              </p>
              <div className="grid grid-cols-2 gap-1.5 pt-1">
                <Button
                  size="sm"
                  variant="surface"
                  leftIcon={
                    <Icon
                      icon={copiedType === 'code' ? Check : Copy}
                      size={16}
                    />
                  }
                  onClick={() => void copyText(syncKey, 'code')}
                >
                  {copiedType === 'code' ? 'Copied' : 'Copy code'}
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  leftIcon={
                    <Icon
                      icon={copiedType === 'link' ? Check : Link2}
                      size={16}
                    />
                  }
                  onClick={() => void copyText(buildPairLink(syncKey), 'link')}
                >
                  {copiedType === 'link' ? 'Copied!' : 'Pair link'}
                </Button>
              </div>
              <p className="text-[11px] text-[var(--fg-muted)] leading-snug">
                Send the <strong>Pair link</strong> to your phone and open it once to link both browsers automatically.
              </p>
            </div>

            {/* Helpful note if Vercel Storage isn't attached yet */}
            {status === 'unconfigured' && (
              <div className="rounded-[var(--radius-md)] p-3 bg-[var(--heat-now-bg)] border border-[oklch(from_var(--heat-now)_l_c_h/0.3)] space-y-1 text-xs">
                <p className="font-semibold text-[var(--heat-now-fg)]">
                  One-time Vercel setup needed
                </p>
                <p className="text-[var(--fg-secondary)] leading-relaxed">
                  In Vercel Dashboard → your project → <strong>Storage</strong> → connect free <strong>Upstash Redis</strong>, then redeploy. Your tasks are safely saved locally until then.
                </p>
              </div>
            )}

            {status === 'error' && errorMsg && (
              <p className="text-xs text-[var(--danger-fg)]">{errorMsg}</p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]">
              <Button
                size="sm"
                variant="surface"
                leftIcon={<Icon icon={RefreshCw} size={16} />}
                disabled={status === 'syncing'}
                onClick={async () => {
                  const ok = await onSyncNow();
                  if (ok) onNotify('Tasks synced across devices');
                }}
              >
                {status === 'syncing' ? 'Syncing…' : 'Sync now'}
              </Button>

              <Button
                size="sm"
                variant="ghost"
                leftIcon={<Icon icon={CloudOff} size={16} />}
                onClick={() => {
                  onDisconnect();
                  onNotify('Switched back to local-only mode');
                }}
              >
                Disconnect
              </Button>
            </div>
          </div>
        )}
      </div>
    </Popover>
  );
}
