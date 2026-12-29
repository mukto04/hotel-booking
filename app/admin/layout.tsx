import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { db } from "@/lib/db";
import { logoutAction } from "@/lib/actions/auth";
import AdminNav from "@/components/AdminNav";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import { getLang } from "@/lib/i18n-server";

export const metadata = { title: "Admin" };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const [user, s, unread, lang] = await Promise.all([requireAdmin(), getSettings(), db.message.count({ where: { isRead: false } }), getLang()]);
  return (
    <div className="min-h-screen bg-[#f1ece1] lg:flex">
      <aside className="bg-forest text-paper lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5">
          <div>
            <Link href="/admin" className="block">
              {s.logo ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={s.logo} alt={s.hotelName} className="h-9 w-auto rounded-lg bg-paper/95 px-2 py-1 object-contain" />
              ) : (
                <span className="font-display text-2xl">{s.hotelName}</span>
              )}
            </Link>
            <p className="mt-1 hidden text-[10px] uppercase tracking-[0.25em] text-brass lg:block">Admin panel</p>
          </div>
          <LanguageSwitcher current={lang} light />
        </div>
        <AdminNav unread={unread} />
        <div className="hidden border-t border-paper/15 p-5 text-sm lg:block">
          <p className="font-semibold">{user.name}</p>
          <p className="text-xs text-paper/60">{user.email}</p>
          <div className="mt-3 flex gap-4 text-xs">
            <Link href="/" target="_blank" className="text-brass">View site ↗</Link>
            <form action={logoutAction}><button className="text-paper/70 hover:text-white">Sign out</button></form>
          </div>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-5 md:p-10">
        {process.env.NEXT_PUBLIC_DEMO_MODE === "true" && (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-brass/30 bg-amber-50 px-5 py-3 text-xs font-semibold text-amber-950">
            <span>
              <b>Live Demo Mode (Read-Only):</b> You can explore every page and feature, but saving or deleting changes is disabled to keep the demo clean.
            </span>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
