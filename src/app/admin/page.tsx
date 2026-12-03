import type { Metadata } from "next";
import { getPending, getMechanisms } from "@/lib/store";
import { isAdmin, adminMode } from "@/lib/auth";
import { login, decide } from "./actions";
import { CATEGORIES } from "@/lib/types";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Admin({ searchParams }: { searchParams: Promise<{ bad?: string }> }) {
  const mode = await adminMode();
  if (mode === "disabled") return <div className="wrap"><h1>Admin</h1><div className="notice">Admin is switched off because ADMIN_SECRET is not set on this server.</div></div>;
  if (!(await isAdmin())) {
    const sp = await searchParams;
    return (
      <div className="wrap"><h1>Admin</h1>
        <form action={login}>
          <div className="field"><label htmlFor="secret">Admin secret</label><input id="secret" name="secret" type="password" autoComplete="current-password" /></div>
          {sp.bad && <div className="notice err" role="alert">That was not right.</div>}
          <button className="btn" type="submit">Sign in</button>
        </form></div>
    );
  }
  const [pending, mechs] = await Promise.all([getPending(), getMechanisms()]);
  return (
    <div className="wrap">
      <h1>Review queue</h1>
      {mode === "open" && <div className="notice">Local mode: admin is open because you are on localhost. Anywhere else it needs ADMIN_SECRET.</div>}
      <p className="kv">{pending.length} waiting. Before approving, open each source link and check that it loads and says what the submission claims.</p>
      {pending.length === 0 && <div className="empty">Nothing to review.</div>}
      {pending.map((s) => (
        <div className="panel" key={s.id} style={{ marginBottom: 14 }}>
          <div className="meta">{s.company} · {s.year} · {CATEGORIES.find((c) => c.id === s.category)?.name} · {s.industry}</div>
          <h3>{s.title}</h3>
          <p><strong>{s.hook}</strong></p><p>{s.story}</p>
          <p><em>Why:</em> {s.why}</p><p><em>Lesson:</em> {s.lesson}</p>
          {s.proof && <p><em>Proof:</em> {s.proof.text}</p>}
          <p className="hint">Mechanisms: {s.mechanisms.map((m) => mechs.find((x) => x.slug === m)?.name ?? m).join(", ")}</p>
          <ul className="sources">{s.sources.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noopener noreferrer">{x.url}</a></li>)}</ul>
          <form action={decide} style={{ display: "flex", gap: 10 }}>
            <input type="hidden" name="id" value={s.id} />
            <button className="btn" name="action" value="approve" type="submit">Approve</button>
            <button className="btn danger" name="action" value="reject" type="submit">Reject</button>
          </form>
        </div>
      ))}
    </div>
  );
}
