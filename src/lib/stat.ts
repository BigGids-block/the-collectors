/** Split a short proof stat like "$200M" or "700:4" into a countable number and its decoration. */
export function splitStat(short: string): {
  prefix: string;
  value: number;
  decimals: number;
  suffix: string;
} | null {
  const m = short.trim().match(/^([^\d]*)(\d+(?:\.\d+)?)(.*)$/);
  if (!m) return null;
  const value = Number(m[2]);
  if (!Number.isFinite(value)) return null;
  const decimals = (m[2].split(".")[1] || "").length;
  return { prefix: m[1], value, decimals, suffix: m[3] };
}

export function formatSplit(parts: NonNullable<ReturnType<typeof splitStat>>, value: number): string {
  return `${parts.prefix}${value.toFixed(parts.decimals)}${parts.suffix}`;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
