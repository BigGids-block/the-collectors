/** Submissions need a writable store. Vercel's filesystem is read-only, so until a database is wired, they stay closed in production. */
export function canPersistSubmissions(): boolean {
  if (process.env.ALLOW_FILE_SUBMISSIONS === "1") return true;
  if (process.env.DATABASE_URL) return true;
  if (process.env.VERCEL) return false;
  return true;
}
