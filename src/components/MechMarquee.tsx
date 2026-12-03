"use client";

import { Children, type ReactNode } from "react";
import AutoRail from "./AutoRail";

export default function MechMarquee({ children }: { children: ReactNode }) {
  const items = Children.toArray(children);
  const mid = Math.ceil(items.length / 2) || 0;
  const rotated = mid ? [...items.slice(mid), ...items.slice(0, mid)] : items;
  return (
    <div className="mech-marquee" data-shot="mechs">
      <AutoRail direction={1} speed={0.65} className="rail-mechs" label="Mechanisms">
        {items}
      </AutoRail>
      <AutoRail direction={-1} speed={0.55} className="rail-mechs" label="More mechanisms">
        {rotated}
      </AutoRail>
    </div>
  );
}
