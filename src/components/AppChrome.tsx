"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Wordmark from "./Wordmark";
import HeaderSearch from "./HeaderSearch";
import { NavFilterProvider, useNavSlotFilled } from "./NavFilterSlot";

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

function Masthead() {
  const pathname = usePathname();
  // A library page fills the slot with its own live search and filter menus;
  // the standing search would then be a second, dead search box.
  const filled = useNavSlotFilled();

  /* The home page opens on a dark hero and the masthead sits on it with no bar
     of its own, as in refs/sites/timed-cards-opening.md. It takes its solid
     form as soon as the hero scrolls past. */
  const [overHero, setOverHero] = useState(false);
  useEffect(() => {
    if (pathname !== "/") { setOverHero(false); return; }
    const read = () => setOverHero(window.scrollY < window.innerHeight * 0.62);
    read();
    window.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      window.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [pathname]);

  return (
    <header className={overHero ? "site is-over" : "site"}>
      <div className="wrap bar">
        <Wordmark />
        <nav className="main" aria-label="Main">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={active(pathname, l.href) ? "on" : undefined}>{l.label}</Link>
          ))}
        </nav>
        <div id="nav-filter-slot" className="nav-slot" />
        {!filled && <HeaderSearch />}
        <Link href="/submit" className="btn btn-sm hide-sm">Submit a story</Link>
      </div>
    </header>
  );
}

export default function AppChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <NavFilterProvider>
      <Masthead />
      <main>{children}</main>
      <nav className="tabbar" aria-label="Primary">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} className={active(pathname, t.href) ? "on" : undefined} aria-current={active(pathname, t.href) ? "page" : undefined}>
            <Icon name={t.icon} />
            <span>{t.label}</span>
          </Link>
        ))}
      </nav>
    </NavFilterProvider>
  );
}
