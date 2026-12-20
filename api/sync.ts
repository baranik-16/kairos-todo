/**
 * Vercel Serverless Function for Kairos Cross-Device Sync.
 *
 * Uses Upstash Redis (connectable in 1 click from Vercel Dashboard -> Storage -> Upstash Redis)
 * via standard REST calls (zero extra npm dependencies).
 *
 * Supports both UPSTASH_REDIS_REST_* and KV_REST_API_* environment variable names.
 * Merges tasks per-item using Last-Write-Wins (`updatedAt`) with `deletedAt` tombstones
 * so edits, completions, deadlines, and deletions on phone and laptop never overwrite each other.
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
  return task.id.startsWith('seed-') && parseTimestamp(task.updatedAt) <= Date.parse('2021-01-01T00:00:00.000Z');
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
    // Do not let untouched default demo tasks from a newly paired phone pollute an existing cloud vault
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

  // Prune tombstones older than 30 days to keep payload slim
  const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
  const merged = Array.from(map.values()).filter((task) => {
    if (!task.deletedAt) return true;
    return parseTimestamp(task.deletedAt) > thirtyDaysAgo;
  });

  return merged.slice(0, MAX_TASKS);
}

export async function GET(request: Request): Promise<Response> {
  const cfg = getRedisConfig();
  if (!cfg) {
    return json({ configured: false, error: 'Cloud storage not configured yet.' }, 503);
  }

  const url = new URL(request.url);
  const vaultId = url.searchParams.get('vaultId') ?? '';
  if (!VAULT_ID_RE.test(vaultId)) {
    return json({ configured: true, error: 'Invalid sync vault ID.' }, 400);
  }

  try {
    const raw = await redisCommand<string | null>(cfg, ['GET', `kairos:vault:${vaultId}`]);
    if (!raw) {
      return json({
        configured: true,
        tasks: [],
        updatedAt: new Date().toISOString(),
        exists: false,
      });
    }
    const parsed = JSON.parse(raw) as StoredVault;
    return json({
      configured: true,
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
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
  const cfg = getRedisConfig();
  if (!cfg) {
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

  const key = `kairos:vault:${vaultId}`;

  try {
    const rawExisting = await redisCommand<string | null>(cfg, ['GET', key]);
    let remoteTasks: SyncTask[] = [];
    if (rawExisting) {
      try {
        const parsed = JSON.parse(rawExisting) as StoredVault;
        if (Array.isArray(parsed.tasks)) {
          remoteTasks = parsed.tasks
            .map(sanitizeTask)
            .filter((t): t is SyncTask => t !== null);
        }
      } catch {
        remoteTasks = [];
      }
    }

    const merged = mergeTaskLists(remoteTasks, incoming);
    const updatedAt = new Date().toISOString();
    const nextVault: StoredVault = {
      version: 1,
      updatedAt,
      tasks: merged,
    };

    await redisCommand(cfg, ['SET', key, JSON.stringify(nextVault)]);

    return json({
      configured: true,
      tasks: merged,
      updatedAt,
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
