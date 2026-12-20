import { get as getBlob, put as putBlob } from '@vercel/blob';

/**
 * Vercel Serverless Function for Kairos Cross-Device Sync.
 *
 * Storage backends (auto-detected from Vercel environment variables):
 *  1. Private Vercel Blob (`BLOB_READ_WRITE_TOKEN`) — provisioned directly via Vercel Storage
 *  2. Upstash Redis (`UPSTASH_REDIS_REST_*` or `KV_REST_API_*`)
 *
 * - GET  /api/sync?vaultId=...  -> Read-only pull (0 write ops)
 * - POST /api/sync              -> Atomic Last-Write-Wins merge (`updatedAt` + `deletedAt` tombstones);
 *                                  skips writing when merged state is unchanged.
 */

interface SyncTask {
  id: string;
  title: string;
  notes: string;
  priority: 'now' | 'next' | 'later';
  dueAt: string | null;
  reminderOffsetMin: number | null;
  tag: string | null;
  status: 'open' | 'done';
  createdAt: string;
  updatedAt: string;
  completedAt: string | null;
  remindedAt: string | null;
  deletedAt?: string | null;
  order?: number;
}

interface StoredVault {
  version: 1;
  updatedAt: string;
  tasks: SyncTask[];
}

const VAULT_ID_RE = /^[a-f0-9]{32,64}$/;
const MAX_TASKS = 500;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function getRedisConfig(): { url: string; token: string } | null {
  const url =
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.KV_REST_API_URL ||
    '';
  const token =
    process.env.UPSTASH_REDIS_REST_TOKEN ||
    process.env.KV_REST_API_TOKEN ||
    '';
  if (!url || !token) return null;
  return { url: url.replace(/\/+$/, ''), token };
}

function hasBlobStorage(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

async function redisCommand<T = unknown>(
  cfg: { url: string; token: string },
  command: string[],
): Promise<T> {
  const res = await fetch(cfg.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });

  if (!res.ok) {
    throw new Error(`Redis REST error: ${res.status}`);
  }
  const payload = (await res.json()) as { result?: T; error?: string };
  if (payload.error) {
    throw new Error(payload.error);
  }
  return payload.result as T;
}

async function readVault(vaultId: string): Promise<StoredVault | null> {
  const redis = getRedisConfig();
  if (redis) {
    const raw = await redisCommand<string | null>(redis, [
      'GET',
      `kairos:vault:${vaultId}`,
    ]);
    if (!raw) return null;
    return JSON.parse(raw) as StoredVault;
  }

  if (hasBlobStorage()) {
    const pathname = `vaults/${vaultId}.json`;
    const result = await getBlob(pathname, {
      access: 'private',
      useCache: false,
    });
    if (!result || result.statusCode !== 200 || !result.stream) {
      return null;
    }
    const text = await new Response(result.stream).text();
    if (!text) return null;
    return JSON.parse(text) as StoredVault;
  }

  return null;
}

async function writeVault(vaultId: string, vault: StoredVault): Promise<void> {
  const body = JSON.stringify(vault);
  const redis = getRedisConfig();
  if (redis) {
    await redisCommand(redis, ['SET', `kairos:vault:${vaultId}`, body]);
    return;
  }

  if (hasBlobStorage()) {
    await putBlob(`vaults/${vaultId}.json`, body, {
      access: 'private',
      allowOverwrite: true,
      addRandomSuffix: false,
      contentType: 'application/json',
    });
  }
}

function isStorageConfigured(): boolean {
  return Boolean(getRedisConfig() || hasBlobStorage());
}

function sanitizeTask(raw: unknown): SyncTask | null {
  if (!raw || typeof raw !== 'object') return null;
  const t = raw as Record<string, unknown>;
  if (typeof t.id !== 'string' || !t.id.trim()) return null;
  if (typeof t.title !== 'string') return null;

  const createdAt =
    typeof t.createdAt === 'string' ? t.createdAt : new Date().toISOString();
  const updatedAt =
    typeof t.updatedAt === 'string' ? t.updatedAt : createdAt;

  return {
    id: t.id.slice(0, 80),
    title: t.title.slice(0, 500),
    notes: typeof t.notes === 'string' ? t.notes.slice(0, 4000) : '',
    priority:
      t.priority === 'now' || t.priority === 'next' || t.priority === 'later'
        ? t.priority
        : 'next',
    dueAt: typeof t.dueAt === 'string' ? t.dueAt : null,
    reminderOffsetMin:
      typeof t.reminderOffsetMin === 'number' ? t.reminderOffsetMin : null,
    tag: typeof t.tag === 'string' && t.tag.trim() ? t.tag.trim().slice(0, 40) : null,
    status: t.status === 'done' ? 'done' : 'open',
    createdAt,
    updatedAt,
    completedAt: typeof t.completedAt === 'string' ? t.completedAt : null,
    remindedAt: typeof t.remindedAt === 'string' ? t.remindedAt : null,
    deletedAt: typeof t.deletedAt === 'string' ? t.deletedAt : null,
    order: typeof t.order === 'number' ? t.order : undefined,
  };
}

function parseTimestamp(iso: string | undefined): number {
  if (!iso) return 0;
  const ms = Date.parse(iso);
  return Number.isNaN(ms) ? 0 : ms;
}

function isUntouchedSeedTask(task: SyncTask): boolean {
  return (
    task.id.startsWith('seed-') &&
    parseTimestamp(task.updatedAt) <= Date.parse('2021-01-01T00:00:00.000Z')
  );
}

function mergeTaskLists(remoteTasks: SyncTask[], incomingTasks: SyncTask[]): SyncTask[] {
  const remoteHasRealData = remoteTasks.some((t) => !isUntouchedSeedTask(t));
  const incomingHasRealData = incomingTasks.some((t) => !isUntouchedSeedTask(t));

  const map = new Map<string, SyncTask>();

  for (const task of remoteTasks) {
    if (incomingHasRealData && !remoteHasRealData && isUntouchedSeedTask(task)) {
      continue;
    }
    map.set(task.id, task);
  }

  for (const task of incomingTasks) {
    if (remoteHasRealData && isUntouchedSeedTask(task)) {
      continue;
    }
    const existing = map.get(task.id);
    if (!existing) {
      map.set(task.id, task);
      continue;
    }
    if (parseTimestamp(task.updatedAt) >= parseTimestamp(existing.updatedAt)) {
      map.set(task.id, task);
    }
  }

  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const merged = Array.from(map.values()).filter((task) => {
    if (!task.deletedAt) return true;
    return parseTimestamp(task.deletedAt) > thirtyDaysAgo;
  });

  return merged
    .sort((a, b) => a.id.localeCompare(b.id))
    .slice(0, MAX_TASKS);
}

export async function GET(request: Request): Promise<Response> {
  if (!isStorageConfigured()) {
    return json({ configured: false, error: 'Cloud storage not configured yet.' }, 503);
  }

  const url = new URL(request.url);
  const vaultId = url.searchParams.get('vaultId') ?? '';
  if (!VAULT_ID_RE.test(vaultId)) {
    return json({ configured: true, error: 'Invalid sync vault ID.' }, 400);
  }

  try {
    const existing = await readVault(vaultId);
    if (!existing) {
      return json({
        configured: true,
        tasks: [],
        updatedAt: new Date().toISOString(),
        exists: false,
      });
    }
    return json({
      configured: true,
      tasks: Array.isArray(existing.tasks) ? existing.tasks : [],
      updatedAt: existing.updatedAt ?? new Date().toISOString(),
      exists: true,
    });
  } catch (err) {
    return json(
      {
        configured: true,
        error: err instanceof Error ? err.message : 'Sync read failed.',
      },
      500,
    );
  }
}

export async function POST(request: Request): Promise<Response> {
  if (!isStorageConfigured()) {
    return json({ configured: false, error: 'Cloud storage not configured yet.' }, 503);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ configured: true, error: 'Invalid JSON body.' }, 400);
  }

  if (!body || typeof body !== 'object') {
    return json({ configured: true, error: 'Missing request payload.' }, 400);
  }

  const { vaultId, tasks } = body as { vaultId?: unknown; tasks?: unknown };
  if (typeof vaultId !== 'string' || !VAULT_ID_RE.test(vaultId)) {
    return json({ configured: true, error: 'Invalid sync vault ID.' }, 400);
  }
  if (!Array.isArray(tasks)) {
    return json({ configured: true, error: 'Tasks must be an array.' }, 400);
  }

  const incoming = tasks
    .map(sanitizeTask)
    .filter((t): t is SyncTask => t !== null)
    .slice(0, MAX_TASKS);

  try {
    const existingVault = await readVault(vaultId);
    const remoteTasks = Array.isArray(existingVault?.tasks)
      ? existingVault.tasks
          .map(sanitizeTask)
          .filter((t): t is SyncTask => t !== null)
          .sort((a, b) => a.id.localeCompare(b.id))
      : [];

    const merged = mergeTaskLists(remoteTasks, incoming);

    // Skip writing if the merged payload is identical to remote (saves Blob/Redis write quota)
    const unchanged =
      existingVault !== null &&
      JSON.stringify(remoteTasks) === JSON.stringify(merged);

    const updatedAt = unchanged
      ? existingVault.updatedAt
      : new Date().toISOString();

    if (!unchanged) {
      await writeVault(vaultId, {
        version: 1,
        updatedAt,
        tasks: merged,
      });
    }

    return json({
      configured: true,
      tasks: merged,
      updatedAt,
      written: !unchanged,
    });
  } catch (err) {
    return json(
      {
        configured: true,
        error: err instanceof Error ? err.message : 'Sync write failed.',
      },
      500,
    );
  }
}
