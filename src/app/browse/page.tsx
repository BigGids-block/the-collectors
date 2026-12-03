import type { Metadata } from "next";
import { getListed } from "@/lib/store";
import { filtersFromRecord } from "@/lib/query";
import { toCompactList } from "@/lib/compact";
import LibraryExplorer from "@/components/LibraryExplorer";

export const metadata: Metadata = { title: "Browse stories" };
type SP = Record<string, string | string[] | undefined>;

export default async function Browse({ searchParams }: { searchParams: Promise<SP> }) {
  const [stories, sp] = await Promise.all([getListed(), searchParams]);
  const initial = filtersFromRecord(sp);
  return (
    <>
      <header className="pagehead pagehead-compact wrap">
        <h1>All stories</h1>
      </header>
      <LibraryExplorer stories={toCompactList(stories)} initial={initial} basePath="/browse" />
    </>
  );
}
