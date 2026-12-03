import { logoFor } from "@/lib/logos";

export type CoverStory = {
  company: string;
  year: number;
  yearLabel?: string | null;
  toldIn?: string | null;
  logoSrc?: string | null;
  monogram?: string;
};

/**
 * The logo specimen. A real brand mark when the catalogue has one, otherwise a
 * monogram — never a wrong logo.
 */
export default function Cover({
  s, size = "card",
}: {
  s: CoverStory;
  size?: "card" | "feature" | "hero" | "thumb";
}) {
  const fallback = logoFor(s.company);
  const src = s.logoSrc !== undefined ? s.logoSrc : fallback.src;
  const monogram = s.monogram || fallback.monogram;
  return (
    <div className={`cover cover-${size}`} aria-hidden="true">
      <div className="cover-well">
        {src ? (
          <img className="cover-logo" src={src} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="cover-mono">{monogram}</span>
        )}
      </div>
    </div>
  );
}
