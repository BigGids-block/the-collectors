const KEY = "collectors-saved";
const LEGACY_KEY = "retold-saved";
const EVENT = "collectors-saved";

export function readSaved(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(KEY) ?? localStorage.getItem(LEGACY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

export function writeSaved(ids: string[]): string[] {
  const unique = [...new Set(ids)];
  try {
    localStorage.setItem(KEY, JSON.stringify(unique));
    localStorage.removeItem(LEGACY_KEY);
  } catch {}
  if (typeof window !== "undefined") window.dispatchEvent(new Event(EVENT));
  return unique;
}

export function toggleSaved(id: string): string[] {
  const cur = readSaved();
  return writeSaved(cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]);
}

export const SAVED_EVENT = EVENT;
