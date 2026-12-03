/** Editorial headline with a CSS line/word reveal. No JS so the first paint stays light. */
const lines = [
  ["Stories"],
  ["that", "already"],
  [{ word: "worked.", em: true }],
];

export default function HeroTitle() {
  let i = 0;
  return (
    <h1 className="hero-title">
      {lines.map((words, li) => (
        <span className="hero-line" key={li}>
          <span className="hero-line-inner">
            {words.map((w, wi) => {
              const delay = `${80 + i * 90}ms`;
              i += 1;
              const word = typeof w === "string" ? w : w.word;
              const em = typeof w !== "string" && w.em;
              return (
                <span className="hero-word" style={{ animationDelay: delay }} key={wi}>
                  {em ? <em>{word}</em> : word}
                  {wi < words.length - 1 ? "\u00A0" : null}
                </span>
              );
            })}
          </span>
        </span>
      ))}
    </h1>
  );
}
