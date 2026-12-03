import Link from "next/link";
import type { Metadata } from "next";
import { getMechanisms, getListed } from "@/lib/store";
import { mechanismCounts } from "@/lib/query";
import StealCard from "@/components/StealCard";

export const metadata: Metadata = { title: "Steal this: templates" };
export const dynamic = "force-dynamic";

export default async function Steal() {
  const [mechs, stories] = await Promise.all([getMechanisms(), getListed()]);
  const counts = mechanismCounts(stories);
  return (
    <div className="measure">
      <header className="pagehead">
        <h1>Steal this</h1>
        <p className="kv">Every story works because of a mechanism you can reuse. The highlighted words are the blanks. Copy a template and fill it in for your own product.</p>
      </header>
      {mechs.map((m) => (
        <StealCard
          key={m.slug}
          m={m}
          extra={
            <p className="hint" style={{ marginTop: 10 }}>
              {counts[m.slug]
                ? <Link href={`/browse?mechanism=${m.slug}`}>See {counts[m.slug]} {counts[m.slug] === 1 ? "story" : "stories"} that use it</Link>
                : "No stories yet"}
            </p>
          }
        />
      ))}
    </div>
  );
}
