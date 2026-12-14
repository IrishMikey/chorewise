"use client";

/** Last-known-good snapshot of server data, read when a fetch fails offline. */
const PREFIX = "chorewise:snapshot:";

export function saveSnapshot<T>(key: string, data: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ data, savedAt: Date.now() }));
  } catch {
    // storage full or unavailable — offline readability is best-effort
  }
}

export function loadSnapshot<T>(key: string): { data: T; savedAt: number } | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
