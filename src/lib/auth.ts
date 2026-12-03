import { cookies, headers } from "next/headers";
import crypto from "node:crypto";

const NAME = "collectors_admin";
const digest = (s: string) => crypto.createHash("sha256").update("collectors:" + s).digest("hex");

export const isLocalHost = (host: string | null) => !!host && /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host);

/** With ADMIN_SECRET set, the admin page is locked behind it. Without it, it is open only when the request is to localhost; anywhere else it is switched off. */
export async function adminMode(): Promise<"open" | "locked" | "disabled"> {
  if (process.env.ADMIN_SECRET) return "locked";
  return isLocalHost((await headers()).get("host")) ? "open" : "disabled";
}
export function checkSecret(input: string): boolean {
  const s = process.env.ADMIN_SECRET;
  if (!s) return false;
  const a = Buffer.from(digest(input)); const b = Buffer.from(digest(s));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
export async function isAdmin(): Promise<boolean> {
  const mode = await adminMode();
  if (mode === "open") return true;
  if (mode === "disabled") return false;
  const c = (await cookies()).get(NAME)?.value;
  return !!c && c === digest(process.env.ADMIN_SECRET!);
}
export async function setAdminCookie() {
  (await cookies()).set(NAME, digest(process.env.ADMIN_SECRET!), { httpOnly: true, sameSite: "strict", secure: process.env.NODE_ENV === "production", path: "/admin", maxAge: 60 * 60 * 8 });
}
