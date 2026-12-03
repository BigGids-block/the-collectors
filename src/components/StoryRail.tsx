import Link from "next/link";
import type { Story, Mechanism } from "@/lib/types";
import StoryCard from "./StoryCard";
import AutoRail from "./AutoRail";

export default function StoryRail({
  title, href, stories, mechs, shot, direction = 1, speed = 0.38,
}: {
  title: string;
  href?: string;
  stories: Story[];
  mechs: Mechanism[];
  shot?: string;
  direction?: 1 | -1;
  speed?: number;
}) {
  if (!stories.length) return null;
  return (
    <section className="rail-section" data-shot={shot}>
      <AutoRail
        arrows
        direction={direction}
        speed={speed}
        label={title}
        headerLeft={<h2>{title}</h2>}
        headerRight={href ? <Link href={href} className="text-link">See all</Link> : null}
      >
        {stories.map((s) => (
          <div role="listitem" key={s.id} className="rail-item">
            <StoryCard s={s} mechs={mechs} variant="rail" />
          </div>
        ))}
      </AutoRail>
    </section>
  );
}
