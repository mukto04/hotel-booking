import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import type { SiteSettings } from "@/lib/settings";
import { getDict, type Lang } from "@/lib/i18n";

export default function Footer({ s, lang = "en" }: { s: SiteSettings; lang?: Lang }) {
  const t = getDict(lang);
  const socials = [["Facebook", s.facebook], ["Instagram", s.instagram], ["X / Twitter", s.twitter]].filter(([, u]) => u) as [string, string][];
  return (
    <footer className="grain relative overflow-hidden bg-ink text-paper">
      <div className="mx-auto max-w-7xl px-5 pt-12 pb-8 sm:px-6 sm:pt-20 sm:pb-10">
        <div className="grid gap-10 md:grid-cols-12 md:gap-14">
          <div className="md:col-span-5">
            {s.logo ? (
              <div className="inline-block rounded-2xl bg-paper/95 px-4 py-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.logo} alt={s.hotelName} className="h-12 w-auto object-contain" />
              </div>
            ) : (
              <>
                <p className="font-display text-5xl leading-none">{s.hotelName}</p>
                <p className="mt-2 text-xs uppercase tracking-[0.3em] text-brass">{s.tagline}</p>
              </>
            )}
            <p className="mt-6 max-w-sm text-paper/60">{s.heroSubtitle}</p>
            {socials.length > 0 && (
              <div className="mt-8 flex gap-5 text-sm text-paper/70">
                {socials.map(([n, u]) => <a key={n} href={u} target="_blank" rel="noreferrer" className="hover:text-brass">{n}</a>)}
              </div>
            )}
          </div>
          <div className="md:col-span-3">
            <p className="eyebrow mb-5">{t.explore}</p>
            <ul className="space-y-3 text-paper/75">
              <li><Link href="/">{t.home}</Link></li>
              <li><Link href="/rooms">{t.roomsAndSuites}</Link></li>
              <li><Link href="/about">{t.aboutUs}</Link></li>
              <li><Link href="/contact">{t.contact}</Link></li>
              <li><Link href="/#faq">{t.faq}</Link></li>
              <li><Link href="/dashboard">{t.myBookings}</Link></li>
              {process.env.NEXT_PUBLIC_DEMO_MODE === "true" && (
                <li><Link href="/redeem" className="text-brass font-semibold">Redeem DealMirror Code</Link></li>
              )}
            </ul>
          </div>
          <div className="md:col-span-4">
            <p className="eyebrow mb-5">{t.reachUs}</p>
            <ul className="space-y-4 text-paper/75">
              <li className="flex gap-3"><MapPin size={18} className="mt-1 shrink-0 text-brass" />{s.address}</li>
              <li className="flex gap-3"><Phone size={18} className="shrink-0 text-brass" />{s.phone}</li>
              <li className="flex gap-3"><Mail size={18} className="shrink-0 text-brass" />{s.email}</li>
            </ul>
          </div>
        </div>
        <div className="mt-10 flex flex-col justify-between gap-2 border-t border-paper/15 pt-5 text-xs text-paper/50 sm:mt-16 sm:flex-row sm:pt-6">
          <p>© {new Date().getFullYear()} {s.hotelName} {s.tagline}. {t.allRights}</p>
          <p>{t.securePayments}</p>
        </div>
      </div>
    </footer>
  );
}
