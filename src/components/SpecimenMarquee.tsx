import { logoFor } from "@/lib/logos";

type Specimen = { company: string; year: number; src: string; id: string };

/**
 * A drifting wall of the tellings themselves — the brand marks behind the
 * campaigns in the archive, not the people who founded the companies.
 *
 * The reference sites we measured carry their motion in CSS transforms at
 * 0.1-0.3s, and none runs a JS-driven carousel. This is the same discipline:
 * two tracks, one transform each, no timers, no state, no hydration cost. The
 * track is duplicated once so the translate can loop seamlessly at -50%.
 */
export default function SpecimenMarquee({
  stories,
  rows = 2,
  perRow = 14,
}: {
  stories: { company: string; year: number; id: string }[];
  rows?: number;
  perRow?: number;
}) {
  // Only real marks. A monogram fallback is right on a card, where it sits
  // beside a headline, but a wall of grey initials says nothing.
  const seen = new Set<string>();
  const pool: Specimen[] = [];
  for (const s of stories) {
    const logo = logoFor(s.company);
    if (!logo.src || seen.has(logo.src)) continue;
    seen.add(logo.src);
    pool.push({ company: s.company, year: s.year, src: logo.src, id: s.id });
  }
  if (pool.length < 8) return null;

  const tracks: Specimen[][] = [];
  for (let r = 0; r < rows; r++) {
    const start = r * perRow;
    const slice: Specimen[] = [];
    for (let i = 0; i < perRow; i++) slice.push(pool[(start + i) % pool.length]);
    tracks.push(slice);
  }

  return (
    <div className="marquee" aria-hidden="true">
      {tracks.map((track, r) => (
        <div className={`marquee-row${r % 2 ? " is-reverse" : ""}`} key={r}>
          <div className="marquee-track">
            {[0, 1].map((copy) =>
              track.map((s, i) => (
                <figure className="spec" key={`${copy}-${r}-${i}-${s.id}`}>
                  <span className="spec-frame">
                    <img className="spec-logo" src={s.src} alt="" loading="lazy" decoding="async" />
                  </span>
                  <figcaption className="spec-year">{s.year}</figcaption>
                </figure>
              )),
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
