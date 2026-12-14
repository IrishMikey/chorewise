"use client";

/**
 * Ticks/toggles made while offline are queued here and replayed in order
 * once connectivity returns. Each queued action carries the endpoint to
 * POST to and the body to send — the caller decides what "toggle" means.
 */
const QUEUE_KEY = "chorewise:offline-queue";

export type QueuedAction = {
  id: string;
  url: string;
  body: Record<string, unknown>;
  queuedAt: number;
};

function readQueue(): QueuedAction[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeQueue(queue: QueuedAction[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // ignore — best-effort offline support
  }
}

export function enqueueAction(action: Omit<QueuedAction, "queuedAt">): void {
  const queue = readQueue().filter((a) => a.id !== action.id);
  queue.push({ ...action, queuedAt: Date.now() });
  writeQueue(queue);
}

export function getQueueLength(): number {
  return readQueue().length;
}

/** Replays queued actions in order, dropping each on success or on a non-retryable (4xx) response. */
export async function flushQueue(): Promise<void> {
  const queue = readQueue();
  if (queue.length === 0) return;

  const remaining: QueuedAction[] = [];

  for (const action of queue) {
    try {
      const res = await fetch(action.url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(action.body),
      });
      if (!res.ok && res.status >= 500) {
        remaining.push(action); // transient failure — retry next time
      }
    } catch {
      remaining.push(action); // still offline
    }
  }

  writeQueue(remaining);
}
