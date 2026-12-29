import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import DashboardNav from "@/components/DashboardNav";

export const metadata = { title: "My Account" };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser("/dashboard");
  if (user.role === "ADMIN") redirect("/admin");
  return (
    <section className="px-5 pt-24 pb-16 sm:px-6 sm:pt-32 sm:pb-24">
      <div className="mx-auto max-w-6xl">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-5 border-b border-ink/10 pb-6">
          <div className="flex items-center gap-4">
            <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-forest font-display text-2xl text-paper">
              {user.name[0]?.toUpperCase()}
            </div>
            <div>
              <p className="eyebrow">Guest portal</p>
              <h1 className="font-display text-3xl leading-tight md:text-4xl">Hello, {user.name}</h1>
              <p className="text-xs text-mute">{user.email}</p>
            </div>
          </div>
          <DashboardNav />
        </div>

        {!user.emailVerified && user.role === "GUEST" && (
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm text-amber-900">
            <span>Your email address is not verified yet.</span>
            <Link href="/verify-email" className="rounded-full bg-amber-900 px-4 py-1.5 text-xs font-bold text-white hover:bg-amber-800">
              Verify email →
            </Link>
          </div>
        )}
        {children}
      </div>
    </section>
  );
}
