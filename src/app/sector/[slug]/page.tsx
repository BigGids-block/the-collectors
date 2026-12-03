import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getListed } from "@/lib/store";
import { toCompactList } from "@/lib/compact";
import { SECTORS, sectorName } from "@/lib/taxonomy";
import LibraryExplorer from "@/components/LibraryExplorer";

export const dynamic = "force-static";

export async function generateStaticParams() {
  return SECTORS.map((s) => ({ slug: s.id }));
}

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  const name = sectorName(slug);
  return { title: `${name} stories`, description: `Stories from the ${name} sector, in The Collectors.` };
}

export default async function SectorPage({ params }: P) {
  const { slug } = await params;
  const meta = SECTORS.find((s) => s.id === slug);
  if (!meta) notFound();
  const stories = (await getListed()).filter((s) => s.sector === slug);
  return (
    <>
      <header className="pagehead wrap">
        <Link className="crumb" href="/#sectors">← All sectors</Link>
        <h1>{meta.name}</h1>
        <p className="kv">{meta.blurb} · {stories.length} {stories.length === 1 ? "story" : "stories"}</p>
      </header>
      <LibraryExplorer stories={toCompactList(stories)} initial={{ sector: slug }} basePath={`/sector/${slug}`} />
    </>
  );
}
