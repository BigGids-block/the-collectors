import fs from "node:fs/promises";
import path from "node:path";
import type { Story, Mechanism } from "./types";
import { isDuplicate } from "./normalize";
import { isListedStory } from "./standard";
import { isPublicStory } from "./quality";

/**
 * Storage layer. Today: JSON files in /data. Later: swap these functions for Supabase queries
 * (see supabase/schema.sql). Nothing else in the app touches the files.
 * Note: on Vercel the file system is read-only, so writes only work locally until Supabase is wired in.
 */
const dir = () => process.env.DATA_DIR ?? path.join(process.cwd(), "data");
const read = async <T,>(f: string, fallback: T): Promise<T> => {
  try { return JSON.parse(await fs.readFile(path.join(dir(), f), "utf8")) as T; } catch { return fallback; }
};
const write = async (f: string, v: unknown) => fs.writeFile(path.join(dir(), f), JSON.stringify(v, null, 2) + "\n");

export const getMechanisms = () => read<Mechanism[]>("mechanisms.json", []);
export const getPublished = async () => (await read<Story[]>("stories.json", [])).filter((s) => s.status === "published");
export const getListed = async () => (await getPublished()).filter((s) => isPublicStory(s) && isListedStory(s));
export const getPending = () => read<Story[]>("submissions.json", []);

export async function getStory(id: string) {
  const s = (await getPublished()).find((x) => x.id === id) ?? null;
  if (!s || !isListedStory(s)) return null;
  return s;
}

export type AddResult = { ok: true; id: string } | { ok: false; reason: "duplicate" | "write-failed" };

export async function addSubmission(s: Story): Promise<AddResult> {
  const [pub, pend] = await Promise.all([getPublished(), getPending()]);
  if (isDuplicate(s, [...pub, ...pend])) return { ok: false, reason: "duplicate" };
  let id = s.id; let n = 2;
  const ids = new Set([...pub, ...pend].map((x) => x.id));
  while (ids.has(id)) id = `${s.id}-${n++}`;
  try { await write("submissions.json", [...pend, { ...s, id, status: "pending" }]); } catch { return { ok: false, reason: "write-failed" }; }
  return { ok: true, id };
}

export async function approve(id: string): Promise<boolean> {
  const pend = await getPending();
  const hit = pend.find((s) => s.id === id);
  if (!hit) return false;
  const all = await read<Story[]>("stories.json", []);
  if (isDuplicate(hit, all)) { await write("submissions.json", pend.filter((s) => s.id !== id)); return false; }
  await write("stories.json", [...all, { ...hit, status: "published" }]);
  await write("submissions.json", pend.filter((s) => s.id !== id));
  return true;
}

export async function reject(id: string): Promise<boolean> {
  const pend = await getPending();
  if (!pend.some((s) => s.id === id)) return false;
  await write("submissions.json", pend.filter((s) => s.id !== id));
  return true;
}
