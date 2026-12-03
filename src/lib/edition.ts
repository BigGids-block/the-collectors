export function editionDate(d = new Date()): string {
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Africa/Lagos",
  }).format(d);
}

export function countLine(n: number, years: number[]): string {
  const lo = years.length ? Math.min(...years) : 1700;
  const era = lo < 1600 ? "the 1500s" : lo < 1700 ? "the 1600s" : lo < 1800 ? "the 1700s" : lo < 1900 ? "the 1800s" : String(lo);
  return `${n.toLocaleString("en-GB")} ${n === 1 ? "story" : "stories"} from ${era} to today`;
}
