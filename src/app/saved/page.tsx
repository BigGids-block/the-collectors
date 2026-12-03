import type { Metadata } from "next";
import { getListed, getMechanisms } from "@/lib/store";
import SavedList from "@/components/SavedList";

export const metadata: Metadata = { title: "Saved stories" };
export const dynamic = "force-dynamic";

export default async function Saved() {
  const [stories, mechs] = await Promise.all([getListed(), getMechanisms()]);
  return (
    <div className="wrap">
      <header className="pagehead">
        <h1>Saved</h1>
        <p className="kv">Kept on this phone only. Clearing your browser data will remove them.</p>
      </header>
      <SavedList stories={stories} mechs={mechs} />
    </div>
  );
}
