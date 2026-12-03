import Link from "next/link";
export default function NotFound() {
  return (
    <div className="wrap empty">
      <p className="empty-mark">404</p>
      <h1>Not found</h1>
      <p>That story is not in the archive.</p>
      <Link className="btn" href="/browse">Browse all stories</Link>
    </div>
  );
}
