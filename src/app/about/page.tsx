import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "About" };

export default function About() {
  return (
    <article className="measure about-page">
      <header className="pagehead">
        <h1>About The Collectors</h1>
      </header>
      <p className="drop-lead"><span className="drop">T</span>he Collectors is a public library of real stories that worked for brands — campaigns, founding tales, product launches and the odd recovery — collected from every sector and every century. Each entry is written in plain words and points back to a source.</p>
      <p>It is built as a reference you can search and steal from, not as a magazine. Nothing in the library is invented: if we cannot ground a claim in a source, we leave it out.</p>
      <p>A community around the collection is on the way. Until it opens, you can follow along or say hello on <a href="https://x.com/_biggids" target="_blank" rel="noopener noreferrer">X (@_biggids)</a>, or <Link href="/submit">submit a story</Link> you think belongs here.</p>
      <p>The Collectors is made by <a href="https://biggids.netlify.app" target="_blank" rel="noopener noreferrer">Big Gids</a>.</p>
    </article>
  );
}
