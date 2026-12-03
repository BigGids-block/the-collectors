"use client";
import { useActionState } from "react";
import { submitStory, type SubmitState } from "@/app/submit/actions";
import { CATEGORIES, type Mechanism } from "@/lib/types";

export default function SubmitForm({ mechs }: { mechs: Mechanism[] }) {
  const [st, action, pending] = useActionState<SubmitState, FormData>(submitStory, {});
  const v = (k: string) => (st.values?.[k] as string) ?? "";
  const err = (k: string) => (st.errors as Record<string, string> | undefined)?.[k];
  const picked = (st.values?.mechanisms as string[]) ?? [];
  if (st.ok) return <div className="notice ok" role="status"><strong>{st.message}</strong><p style={{ margin: "6px 0 0" }}>You can submit another one any time.</p></div>;
  const F = ({ name, label, hint, area, type = "text", rows }: { name: string; label: string; hint?: string; area?: boolean; type?: string; rows?: number }) => (
    <div className="field"><label htmlFor={name}>{label}</label>
      {area ? <textarea id={name} name={name} rows={rows} defaultValue={v(name)} /> : <input id={name} name={name} type={type} defaultValue={v(name)} inputMode={name === "year" ? "numeric" : undefined} />}
      {hint && <div className="hint">{hint}</div>}{err(name) && <div className="err">{err(name)}</div>}</div>);
  return (
    <form action={action} noValidate>
      {st.message && <div className="notice err" role="alert">{st.message}</div>}
      <F name="title" label="Title" />
      <F name="company" label="Company or person" />
      <F name="year" label="Year" />
      <div className="field"><label htmlFor="category">Category</label>
        <select id="category" name="category" defaultValue={v("category")}><option value="">Choose…</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        {err("category") && <div className="err">{err("category")}</div>}</div>
      <F name="storyType" label="Story type" hint="For example: origin story, ad campaign, launch video." />
      <F name="industry" label="Industry" />
      <F name="hook" label="One-line hook" />
      <F name="story" label="The story (3 to 5 sentences, your own words)" area rows={6} hint="Facts only. Please do not paste text from the original." />
      <F name="why" label="Why it worked, in plain words" area rows={4} />
      <F name="lesson" label="The lesson someone could reuse" area rows={3} />
      <F name="proof" label="Proof (optional)" hint="Only a result you can link to. Leave blank if you cannot source it." />
      <div className="field"><label>Mechanisms (what to steal)</label>
        <div className="checks">{mechs.map((m) => <label key={m.slug}><input type="checkbox" name="mechanisms" value={m.slug} defaultChecked={picked.includes(m.slug)} />{m.name}</label>)}</div>
        {err("mechanisms") && <div className="err">{err("mechanisms")}</div>}</div>
      <F name="sources" label="Source links" area rows={2} hint="One or more full links (https://…), separated by spaces or new lines." />
      <div className="hp" aria-hidden="true"><label htmlFor="website">Leave this empty</label><input id="website" name="website" tabIndex={-1} autoComplete="off" /></div>
      <button className="btn" type="submit" disabled={pending}>{pending ? "Sending…" : "Send for review"}</button>
    </form>
  );
}
