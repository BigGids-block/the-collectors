import Link from "next/link";

export default function Wordmark({ size = "nav" }: { size?: "nav" | "lg" }) {
  return (
    <Link href="/" className={`wordmark wordmark-${size}`} aria-label="The Collectors home">
      <span className="wm-the">The</span>
      <span className="wm-name">Collectors</span>
    </Link>
  );
}
