import type { Task } from '@/features/tasks/types';

export interface SyncResponse {
  ok: boolean;
  tasks?: Task[];
  updatedAt?: string;
  notConfigured?: boolean;
  offline?: boolean;
  error?: string;
}

/** Generates a human-shareable 64-bit random sync key, e.g. "kairos-7f3a-9c1e-b42d-508a" */
export function generateSyncKey(): string {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `kairos-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
}

export function normalizeSyncKey(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, '-');
}

/**
 * Hashes the user's sync key with SHA-256 so the raw passphrase is never sent
 * as a Redis key. Falls back to a deterministic 64-hex hash if crypto.subtle is unavailable.
 */
export async function deriveVaultId(syncKey: string): Promise<string> {
  const normalized = normalizeSyncKey(syncKey);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`kairos-v1:${normalized}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback deterministic 64-hex hash for non-secure HTTP origins
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part =
    ((h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0'));
  return (part + part + part + part).slice(0, 64);
}

export function buildPairLink(syncKey: string): string {
  if (typeof window === 'undefined') return '';
  return `${window.location.origin}/#pair=${encodeURIComponent(normalizeSyncKey(syncKey))}`;
}

export function extractPairKeyFromHash(): string | null {
  if (typeof window === 'undefined') return null;
  const hash = window.location.hash;
  if (!hash.startsWith('#pair=')) return null;
  const raw = decodeURIComponent(hash.slice('#pair='.length)).trim();
  // Strip key from address bar immediately for privacy
  window.history.replaceState({}, '', window.location.pathname + window.location.search);
  return raw.length >= 6 ? normalizeSyncKey(raw) : null;
}

export async function pullTasksFromCloud(vaultId: string): Promise<SyncResponse> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, offline: true, error: 'You are offline.' };
  }

  try {
    const res = await fetch(`/api/sync?vaultId=${encodeURIComponent(vaultId)}`, {
      method: 'GET',
      cache: 'no-store',
    });

    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        notConfigured: true,
        error: 'Cloud sync API is active on Vercel deployments with Storage connected.',
      };
    }

    const data = (await res.json()) as {
      configured?: boolean;
      tasks?: Task[];
      updatedAt?: string;
      error?: string;
    };

    if (res.status === 503 || data.configured === false) {
      return {
        ok: false,
        notConfigured: true,
        error: data.error ?? 'Cloud storage is not connected on Vercel yet.',
      };
    }

    if (!res.ok) {
      return { ok: false, error: data.error ?? `Sync read failed (${res.status})` };
    }

    return {
      ok: true,
      tasks: Array.isArray(data.tasks) ? data.tasks : [],
      updatedAt: data.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return { ok: false, offline: true, error: 'Could not reach sync server.' };
  }
}

export async function syncTasksWithCloud(
  vaultId: string,
  tasks: Task[],
): Promise<SyncResponse> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { ok: false, offline: true, error: 'You are offline.' };
  }

  try {
    const res = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vaultId, tasks }),
    });

    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      // Happens during local `vite dev` where Vercel `/api/*` serverless routes aren't mounted
      return {
        ok: false,
        notConfigured: true,
        error: 'Cloud sync API is active on Vercel deployments with Upstash Redis connected.',
      };
    }

    const data = (await res.json()) as {
      configured?: boolean;
      tasks?: Task[];
      updatedAt?: string;
      error?: string;
    };

    if (res.status === 503 || data.configured === false) {
      return {
        ok: false,
        notConfigured: true,
        error: data.error ?? 'Cloud storage is not connected on Vercel yet.',
      };
    }

    if (!res.ok) {
      return { ok: false, error: data.error ?? `Sync failed (${res.status})` };
    }

    return {
      ok: true,
      tasks: Array.isArray(data.tasks) ? data.tasks : [],
      updatedAt: data.updatedAt ?? new Date().toISOString(),
    };
  } catch {
    return { ok: false, offline: true, error: 'Could not reach sync server.' };
  }
}
