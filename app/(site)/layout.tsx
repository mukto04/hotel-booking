import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MobileBottomNav from "@/components/MobileBottomNav";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getSession } from "@/lib/auth";
import { getLang } from "@/lib/i18n-server";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  if ((await db.user.count({ where: { role: "ADMIN" } })) === 0) redirect("/setup");
  const [s, session, lang] = await Promise.all([getSettings(), getSession(), getLang()]);
  return (
    <>
      <Navbar name={s.hotelName} tagline={s.tagline} logo={s.logo} lang={lang} user={session ? { name: session.name, role: session.role } : null} />
      <main className="pb-20 md:pb-0">{children}</main>
      <Footer s={s} lang={lang} />
      <MobileBottomNav role={session?.role ?? null} />
    </>
  );
}
