import { tokenizeFigures } from "@/lib/evidence";

/**
 * Renders sourced evidence with its figures marked up. Figures are never shown
 * on their own — always inside the clause they came from, so a number like
 * "$2 billion in losses" cannot be misread as a win.
 */
export default function Figures({ text, className }: { text: string; className?: string }) {
  const tokens = tokenizeFigures(text);
  if (!tokens.length) return null;
  return (
    <span className={className}>
      {tokens.map((t, i) =>
        t.figure ? <b className="fig" key={i}>{t.text}</b> : <span key={i}>{t.text}</span>,
      )}
    </span>
  );
}
