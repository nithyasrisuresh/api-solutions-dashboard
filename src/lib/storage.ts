/** Tiny typed localStorage wrapper with safe fallbacks (private mode, SSR, tests). */

export function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveStored<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage full or unavailable: the demo still works in-memory.
  }
}

export function clearStored(keys: string[]): void {
  try {
    keys.forEach((key) => window.localStorage.removeItem(key));
  } catch {
    // Ignore: nothing to clear if storage is unavailable.
  }
}
