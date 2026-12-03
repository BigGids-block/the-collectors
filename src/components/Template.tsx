/** Renders a fill-in-the-blank template; [bracketed] parts become highlighted blanks. */
export default function Template({ text }: { text: string }) {
  const parts = text.split(/(\[[^\]]+\])/g);
  return (
    <div className="tpl">
      {parts.map((p, i) => (p.startsWith("[") ? <mark key={i}>{p.slice(1, -1)}</mark> : <span key={i}>{p}</span>))}
    </div>
  );
}
