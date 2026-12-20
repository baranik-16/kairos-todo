import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deriveVaultId,
  extractPairKeyFromHash,
  generateSyncKey,
  normalizeSyncKey,
  pullTasksFromCloud,
  syncTasksWithCloud,
} from '@/features/sync/syncClient';
import { useTaskStore } from '@/store/useTaskStore';

export type SyncStatus =
  | 'local'
  | 'syncing'
  | 'synced'
  | 'offline'
  | 'unconfigured'
  | 'error';

const SYNC_KEY_STORAGE = 'kairos-sync-key-v1';

function readStoredSyncKey(): string | null {
  try {
    const val = window.localStorage.getItem(SYNC_KEY_STORAGE);
    return val && val.trim().length >= 6 ? val.trim() : null;
  } catch {
    return null;
  }
}

function writeStoredSyncKey(key: string | null) {
  try {
    if (key) window.localStorage.setItem(SYNC_KEY_STORAGE, key);
    else window.localStorage.removeItem(SYNC_KEY_STORAGE);
  } catch {
    // Ignore storage errors
  }
}

export interface UseCloudSyncOptions {
  onPairedFromLink?: (key: string) => void;
}

/**
 * Automatic two-way cross-device sync hook.
 * - Saves immediately to localStorage (offline-first).
 * - Pushes & merges with `/api/sync` on load, 900ms after local edits,
 *   when returning to the browser tab, on reconnect, and every 12s while visible.
 */
export function useCloudSync({ onPairedFromLink }: UseCloudSyncOptions = {}) {
  const pairedFromHashRef = useRef<string | null>(null);
  const [syncKey, setSyncKey] = useState<string | null>(() => {
    const fromHash = extractPairKeyFromHash();
    if (fromHash) {
      pairedFromHashRef.current = fromHash;
      writeStoredSyncKey(fromHash);
      return fromHash;
    }
    return readStoredSyncKey();
  });
  const [status, setStatus] = useState<SyncStatus>(() =>
    syncKey ? 'syncing' : 'local',
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const mutationRevision = useTaskStore((s) => s.mutationRevision);
  const mergeSyncedTasks = useTaskStore((s) => s.mergeSyncedTasks);

  const inFlightRef = useRef(false);
  const pendingAgainRef = useRef(false);

  // Notify once if paired automatically from a `#pair=...` link
  useEffect(() => {
    if (pairedFromHashRef.current && onPairedFromLink) {
      const key = pairedFromHashRef.current;
      pairedFromHashRef.current = null;
      onPairedFromLink(key);
    }
  }, [onPairedFromLink]);

  const runSync = useCallback(
    async (explicitKey?: string | null, mode: 'push' | 'pull' = 'push') => {
      const activeKey = explicitKey !== undefined ? explicitKey : syncKey;
      if (!activeKey) {
        setStatus('local');
        setErrorMsg(null);
        return false;
      }

      if (inFlightRef.current) {
        pendingAgainRef.current = true;
        return false;
      }

      inFlightRef.current = true;
      setStatus('syncing');
      setErrorMsg(null);

      try {
        const vaultId = await deriveVaultId(activeKey);
        const result =
          mode === 'pull'
            ? await pullTasksFromCloud(vaultId)
            : await syncTasksWithCloud(vaultId, useTaskStore.getState().tasks);

        if (result.ok && result.tasks) {
          mergeSyncedTasks(result.tasks);
          setStatus('synced');
          setLastSyncedAt(result.updatedAt ?? new Date().toISOString());
          setErrorMsg(null);
          return true;
        }

        if (result.notConfigured) {
          setStatus('unconfigured');
          setErrorMsg(result.error ?? null);
          return false;
        }

        if (result.offline) {
          setStatus('offline');
          setErrorMsg(result.error ?? null);
          return false;
        }

        setStatus('error');
        setErrorMsg(result.error ?? 'Sync failed.');
        return false;
      } finally {
        inFlightRef.current = false;
        if (pendingAgainRef.current) {
          pendingAgainRef.current = false;
          window.setTimeout(() => {
            void runSync(undefined, 'push');
          }, 400);
        }
      }
    },
    [syncKey, mergeSyncedTasks],
  );

  // Sync on initial mount / whenever syncKey changes (full merge)
  useEffect(() => {
    if (!syncKey) {
      setStatus('local');
      return;
    }
    void runSync(syncKey, 'push');
  }, [syncKey, runSync]);

  // Debounced sync after local mutations (add / edit / toggle / delete / snooze)
  useEffect(() => {
    if (!syncKey || mutationRevision === 0) return;
    const timer = window.setTimeout(() => {
      void runSync(syncKey, 'push');
    }, 900);
    return () => window.clearTimeout(timer);
  }, [mutationRevision, syncKey, runSync]);

  // Read-only pull on tab focus, visibility return, online reconnect, and 45s poll while visible
  useEffect(() => {
    if (!syncKey) return;

    const handleVisible = () => {
      if (document.visibilityState === 'visible') {
        void runSync(syncKey, 'pull');
      }
    };
    const handleOnline = () => {
      void runSync(syncKey, 'push');
    };

    const pollId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void runSync(syncKey, 'pull');
      }
    }, 45_000);

    document.addEventListener('visibilitychange', handleVisible);
    window.addEventListener('focus', handleVisible);
    window.addEventListener('online', handleOnline);

    return () => {
      window.clearInterval(pollId);
      document.removeEventListener('visibilitychange', handleVisible);
      window.removeEventListener('focus', handleVisible);
      window.removeEventListener('online', handleOnline);
    };
  }, [syncKey, runSync]);

  const createNewSyncKey = useCallback(() => {
    const next = generateSyncKey();
    writeStoredSyncKey(next);
    setSyncKey(next);
    return next;
  }, []);

  const connectExistingKey = useCallback((raw: string): { ok: boolean; error?: string } => {
    const clean = normalizeSyncKey(raw);
    if (clean.length < 6) {
      return { ok: false, error: 'Sync code must be at least 6 characters.' };
    }
    writeStoredSyncKey(clean);
    setSyncKey(clean);
    return { ok: true };
  }, []);

  const disconnect = useCallback(() => {
    writeStoredSyncKey(null);
    setSyncKey(null);
    setStatus('local');
    setLastSyncedAt(null);
    setErrorMsg(null);
  }, []);

  return {
    syncKey,
    status,
    lastSyncedAt,
    errorMsg,
    createNewSyncKey,
    connectExistingKey,
    disconnect,
    syncNow: () => runSync(syncKey),
  };
}
