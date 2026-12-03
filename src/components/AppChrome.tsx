"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Wordmark from "./Wordmark";
import HeaderSearch from "./HeaderSearch";

const links = [
  { href: "/browse", label: "Browse" },
  { href: "/steal", label: "Steal" },
  { href: "/about", label: "About" },
];

const tabs = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/browse", label: "Browse", icon: "browse" },
  { href: "/saved", label: "Saved", icon: "saved" },
  { href: "/steal", label: "Steal", icon: "steal" },
];

function Icon({ name }: { name: string }) {
  const p = { width: 22, height: 22, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.6, "aria-hidden": true } as const;
  if (name === "home") return <svg {...p}><path d="M3 11.5 12 4l9 7.5" /><path d="M6 10.5V20h12v-9.5" /></svg>;
  if (name === "browse") return <svg {...p}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>;
  if (name === "saved") return <svg {...p}><path d="M7 4.5h10a1 1 0 0 1 1 1V20l-6-3.5L6 20V5.5a1 1 0 0 1 1-1z" /></svg>;
  return <svg {...p}><path d="M12 3v18" /><path d="M5 8h14M7 16h10" /><path d="M8 8c0 3 8 3 8 8" /></svg>;
}

function active(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

export default function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <>
      <header className="site">
        <div className="wrap bar">
          <Wordmark />
          <nav className="main" aria-label="Main">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className={active(pathname, l.href) ? "on" : undefined}>{l.label}</Link>
            ))}
          </nav>
          <HeaderSearch />
          <Link href="/submit" className="btn btn-sm hide-sm">Submit a story</Link>
        </div>
      </header>
      <main>{children}</main>
      <nav className="tabbar" aria-label="Primary">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} className={active(pathname, t.href) ? "on" : undefined} aria-current={active(pathname, t.href) ? "page" : undefined}>
            <Icon name={t.icon} />
            <span>{t.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
