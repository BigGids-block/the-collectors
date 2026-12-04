import { logoFor } from "@/lib/logos";
import type { CoverStory } from "./Cover";

/**
 * The brand mark at index scale: ~20px, always grey, inline with the company
 * name. A logo here is a typographic marker, not artwork — which is why the
 * monogram fallback renders at the same size in the same grey. 19% of the
 * archive has no real mark, and at this scale that reads as the system rather
 * than as a missing image.
 *
 * See refs/sites/intercom.md.
 */
export default function Mark({ s }: { s: CoverStory }) {
  const fallback = logoFor(s.company);
  const src = s.logoSrc !== undefined ? s.logoSrc : fallback.src;
  const monogram = s.monogram || fallback.monogram;
  return (
    <span className="mark" aria-hidden="true">
      {src ? (
        <img className="mark-logo" src={src} alt="" loading="lazy" decoding="async" />
      ) : (
        <span className="mark-mono">{monogram}</span>
      )}
    </span>
  );
}
