/** New-standard stories name the public telling and the feeling the buyer walked away with. */
export function isNewStandard(s: { toldIn?: string | null; feeling?: string | null }): boolean {
  return Boolean((s.toldIn ?? "").trim() && (s.feeling ?? "").trim());
}

/**
 * One-line switch: set to false, or run with SHOW_LEGACY=0, to hide legacy stories.
 * Default shows legacy stories so the current library stays visible.
 */
export const SHOW_LEGACY: boolean = process.env.SHOW_LEGACY !== "0";

export function isListedStory(s: { status?: string; toldIn?: string | null; feeling?: string | null }): boolean {
  if (s.status && s.status !== "published") return false;
  if (SHOW_LEGACY) return true;
  return isNewStandard(s);
}

export function standardCounts(stories: { status?: string; toldIn?: string | null; feeling?: string | null }[]) {
  const published = stories.filter((s) => s.status === "published");
  const next = published.filter(isNewStandard);
  return {
    newStandard: next.length,
    legacy: published.length - next.length,
    total: published.length,
  };
}
