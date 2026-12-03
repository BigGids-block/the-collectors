import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getListed } from "@/lib/store";
import { toCompactList } from "@/lib/compact";
import { ERAS, eraOfStory, eraName } from "@/lib/taxonomy";
import LibraryExplorer from "@/components/LibraryExplorer";

export const dynamic = "force-static";

export async function generateStaticParams() {
  return ERAS.map((e) => ({ slug: e.id }));
}

type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params;
  return { title: `${eraName(slug)} stories`, description: `Stories from ${eraName(slug)}, in The Collectors.` };
}

export default async function EraPage({ params }: P) {
  const { slug } = await params;
  const meta = ERAS.find((e) => e.id === slug);
  if (!meta) notFound();
  const stories = (await getListed()).filter((s) => eraOfStory(s) === slug);
  return (
    <>
      <header className="pagehead wrap">
        <Link className="crumb" href="/#eras">← All eras</Link>
        <h1>{meta.name}</h1>
        <p className="kv">{meta.blurb} · {stories.length} {stories.length === 1 ? "story" : "stories"}</p>
      </header>
      <LibraryExplorer stories={toCompactList(stories)} initial={{ era: slug }} basePath={`/era/${slug}`} />
    </>
  );
}
