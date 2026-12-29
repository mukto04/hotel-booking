"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, LayoutDashboard, LogOut } from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";
import { getDict, type Lang } from "@/lib/i18n";
import LanguageSwitcher from "./LanguageSwitcher";

const heroPath = (p: string) => p === "/" || p === "/about" || p === "/contact" || p === "/rooms" || p.startsWith("/rooms/");

export default function Navbar({
  name,
  tagline,
  logo,
  lang,
  user,
}: {
  name: string;
  tagline: string;
  logo?: string | null;
  lang: Lang;
  user: { name: string; role: string } | null;
}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const path = usePathname();
  const t = getDict(lang);

  const links = [
    { href: "/", label: t.home },
    { href: "/rooms", label: t.rooms },
    { href: "/about", label: t.about },
    { href: "/contact", label: t.contact },
  ];

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);

  const solid = scrolled || open || !heroPath(path);
  const panel = user?.role === "ADMIN" ? "/admin" : "/dashboard";
  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${solid ? "bg-paper/95 text-ink shadow-[0_1px_0_rgba(19,32,27,.08)] backdrop-blur" : "text-white"}`}>
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-3">
          {logo ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={logo}
              alt={name}
              className={`h-11 w-auto object-contain transition-all sm:h-12 ${
                solid ? "" : "drop-shadow-[0_2px_10px_rgba(255,255,255,0.65)]"
              }`}
            />
          ) : (
            <span className="flex items-baseline gap-2">
              <span className="font-display text-3xl tracking-tight">{name}</span>
              <span className={`hidden text-[10px] uppercase tracking-[0.25em] lg:block ${solid ? "text-brass" : "text-white/70"}`}>{tagline}</span>
            </span>
          )}
        </Link>

        <nav className="hidden items-center gap-10 md:flex">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`text-sm font-medium transition-opacity hover:opacity-100 ${path === l.href ? "opacity-100" : "opacity-75"}`}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <LanguageSwitcher current={lang} light={!solid} />
          {user ? (
            <>
              <Link href={panel} className="flex items-center gap-2 px-3 text-sm font-medium opacity-90 hover:opacity-100">
                <LayoutDashboard size={16} /> {user.role === "ADMIN" ? t.admin : t.myAccount}
              </Link>
              <form action={logoutAction}>
                <button className="grid h-9 w-9 place-items-center rounded-full border border-current/30 opacity-80 hover:opacity-100" aria-label={t.signOut}><LogOut size={15} /></button>
              </form>
            </>
          ) : (
            <Link href="/login" className="px-3 text-sm font-medium opacity-80 hover:opacity-100">{t.signIn}</Link>
          )}
          <Link href="/rooms" className="rounded-full bg-brass px-6 py-2.5 text-sm font-bold text-white transition hover:bg-clay">{t.bookNow}</Link>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <LanguageSwitcher current={lang} light={!solid} />
          <button onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
        </div>
      </div>

      {open && (
        <div className="border-t border-ink/10 bg-paper px-6 pb-6 text-ink md:hidden">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="block border-b border-ink/10 py-4 font-display text-2xl">{l.label}</Link>
          ))}
          {user ? (
            <>
              <Link href={panel} className="block border-b border-ink/10 py-4 font-display text-2xl">{user.role === "ADMIN" ? t.admin : t.myAccount}</Link>
              <form action={logoutAction}><button className="py-4 text-left text-mute">{t.signOut}</button></form>
            </>
          ) : (
            <Link href="/login" className="block border-b border-ink/10 py-4 font-display text-2xl">{t.signIn}</Link>
          )}
          <Link href="/rooms" className="mt-5 block rounded-full bg-forest py-3 text-center font-bold text-white">{t.bookNow}</Link>
        </div>
      )}
    </header>
  );
}
