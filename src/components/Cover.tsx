import { logoFor } from "@/lib/logos";
import { yearDisplay } from "@/lib/taxonomy";

export type CoverStory = {
  company: string;
  year: number;
  yearLabel?: string | null;
  toldIn?: string | null;
  logoSrc?: string | null;
  monogram?: string;
};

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
      <span className="cover-year">{yearDisplay(s)}</span>
      <div className="cover-well">
        {src ? (
          <img className="cover-logo" src={src} alt="" />
        ) : (
          <span className="cover-mono">{monogram}</span>
        )}
      </div>
      <span className="cover-co">{s.company}</span>
    </div>
  );
}
