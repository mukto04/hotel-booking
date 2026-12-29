import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { fmtDate, money, parseList, statusColor } from "@/lib/format";
import { ArrowRight, CalendarCheck, CheckCircle2, Clock, CreditCard, Printer, Sparkles, Wallet } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function DashboardOverview() {
  const [user, s] = await Promise.all([requireUser("/dashboard"), getSettings()]);
  const bookings = await db.booking.findMany({
    where: { userId: user.id },
    include: { roomType: true, roomUnit: true },
    orderBy: { createdAt: "desc" },
  });

  const upcoming = bookings
    .filter((b) => ["PENDING", "CONFIRMED", "CHECKED_IN"].includes(b.status))
    .sort((a, b) => a.checkIn.getTime() - b.checkIn.getTime());
  const past = bookings.filter((b) => b.status === "COMPLETED");
  const totalSpent = bookings.reduce((sum, b) => sum + Math.max(0, b.paidAmount - b.refundAmount), 0);
  const totalDue = upcoming.reduce((sum, b) => sum + Math.max(0, b.total - b.paidAmount), 0);

  const nextStay = upcoming[0] || null;
  const nextImg = nextStay ? parseList(nextStay.roomType.images)[0] : null;
  const daysUntil = nextStay ? Math.ceil((nextStay.checkIn.getTime() - Date.now()) / 86400000) : 0;
  const nextDue = nextStay ? Math.max(0, nextStay.total - nextStay.paidAmount) : 0;
  const nextPct = nextStay && nextStay.total > 0 ? Math.min(100, Math.round((nextStay.paidAmount / nextStay.total) * 100)) : 0;

  return (
    <div className="space-y-10">
      {/* SPOTLIGHT UPCOMING STAY */}
      {nextStay && (
        <div className="overflow-hidden rounded-[2rem] border border-ink/10 bg-forest text-paper shadow-sm">
          <div className="grid md:grid-cols-12">
            <div className="relative min-h-[220px] bg-ink/30 md:col-span-4">
              {nextImg && <Image src={nextImg} alt={nextStay.roomType.name} fill sizes="35vw" className="object-cover" />}
              <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-full bg-paper px-3 py-1 text-xs font-bold text-forest">
                <Sparkles size={13} className="text-brass" />
                {nextStay.status === "CHECKED_IN"
                  ? "Checked in now"
                  : daysUntil <= 0
                    ? "Check-in today"
                    : `In ${daysUntil} ${daysUntil === 1 ? "day" : "days"}`}
              </span>
            </div>
            <div className="flex flex-col justify-between p-7 md:col-span-8 md:p-8">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="font-mono text-xs text-paper/65">{nextStay.ref}</p>
                  <h2 className="mt-1 font-display text-3xl md:text-4xl">{nextStay.roomType.name}</h2>
                  <p className="mt-1 text-sm text-paper/75">
                    {fmtDate(nextStay.checkIn)} ({s.checkInTime}) → {fmtDate(nextStay.checkOut)} ({s.checkOutTime})
                    {nextStay.roomUnit ? ` · Room ${nextStay.roomUnit.number}` : ""}
                  </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${statusColor[nextStay.status] || "bg-paper text-ink"}`}>
                  {nextStay.status.replace("_", " ")}
                </span>
              </div>

              <div className="mt-6 space-y-2">
                <div className="flex justify-between text-xs text-paper/80">
                  <span>Paid {money(nextStay.paidAmount, nextStay.currency)} ({nextPct}%)</span>
                  <span>{nextDue > 0 ? `Balance due: ${money(nextDue, nextStay.currency)}` : "Fully paid ✓"}</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-paper/15">
                  <div className="h-full rounded-full bg-brass transition-all" style={{ width: `${nextPct}%` }} />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <Link href={`/dashboard/bookings/${nextStay.ref}`} className="rounded-full bg-brass px-6 py-2.5 text-sm font-bold text-white transition hover:bg-clay">
                  {nextDue > 0 ? "Manage / Pay balance" : "View stay details"}
                </Link>
                <Link href={`/invoice/${nextStay.ref}`} target="_blank" className="inline-flex items-center gap-2 rounded-full border border-paper/30 px-5 py-2.5 text-sm font-semibold text-paper hover:bg-paper/10">
                  <Printer size={15} /> Invoice
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* KPI CARDS */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <div className="flex items-center justify-between text-mute">
            <span className="text-xs font-bold uppercase tracking-wider">Upcoming</span>
            <CalendarCheck size={18} className="text-forest" />
          </div>
          <p className="mt-2 font-display text-4xl text-forest">{upcoming.length}</p>
        </div>
        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <div className="flex items-center justify-between text-mute">
            <span className="text-xs font-bold uppercase tracking-wider">Completed</span>
            <CheckCircle2 size={18} className="text-emerald-600" />
          </div>
          <p className="mt-2 font-display text-4xl">{past.length}</p>
        </div>
        <div className="rounded-2xl border border-ink/10 bg-white p-5">
          <div className="flex items-center justify-between text-mute">
            <span className="text-xs font-bold uppercase tracking-wider">Total spent</span>
            <Wallet size={18} className="text-brass" />
          </div>
          <p className="mt-2 font-display text-4xl text-brass">{money(totalSpent, s.currency)}</p>
        </div>
        <div className={`rounded-2xl border p-5 ${totalDue > 0 ? "border-amber-200 bg-amber-50/70" : "border-ink/10 bg-white"}`}>
          <div className="flex items-center justify-between text-mute">
            <span className="text-xs font-bold uppercase tracking-wider">Balance due</span>
            {totalDue > 0 ? <Clock size={18} className="text-amber-700" /> : <CreditCard size={18} className="text-emerald-600" />}
          </div>
          <p className={`mt-2 font-display text-4xl ${totalDue > 0 ? "text-amber-800" : "text-ink"}`}>{money(totalDue, s.currency)}</p>
        </div>
      </div>

      {/* RECENT BOOKINGS */}
      <div>
        <div className="mb-5 flex items-center justify-between">
          <h2 className="font-display text-3xl">Recent bookings</h2>
          <Link href="/dashboard/bookings" className="inline-flex items-center gap-1 text-sm font-bold text-forest hover:underline">
            View all <ArrowRight size={15} />
          </Link>
        </div>

        {bookings.length === 0 ? (
          <div className="rounded-[2rem] border border-dashed border-ink/20 bg-white p-12 text-center">
            <p className="font-display text-2xl">No bookings yet</p>
            <p className="mt-2 text-sm text-mute">Explore our rooms and plan your next stay.</p>
            <Link href="/rooms" className="mt-6 inline-block rounded-full bg-forest px-7 py-3 text-sm font-bold text-white hover:bg-clay">
              Browse rooms
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {bookings.slice(0, 5).map((b) => {
              const due = Math.max(0, b.total - b.paidAmount);
              const thumb = parseList(b.roomType.images)[0];
              return (
                <Link
                  key={b.id}
                  href={`/dashboard/bookings/${b.ref}`}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-white p-4 transition hover:border-brass"
                >
                  <div className="flex items-center gap-4">
                    <div className="relative hidden h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-sand sm:block">
                      {thumb && <Image src={thumb} alt={b.roomType.name} fill sizes="80px" className="object-cover" />}
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono text-xs font-bold text-mute">{b.ref}</span>
                        <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${statusColor[b.status] || "bg-stone-100"}`}>
                          {b.status.replace("_", " ")}
                        </span>
                      </div>
                      <p className="mt-1 font-display text-2xl leading-tight">{b.roomType.name}</p>
                      <p className="text-xs text-mute">
                        {fmtDate(b.checkIn)} → {fmtDate(b.checkOut)} · {b.nights} {b.nights === 1 ? "night" : "nights"}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-display text-2xl">{money(b.total, b.currency)}</p>
                    <p className="text-xs text-mute">
                      Paid {money(b.paidAmount, b.currency)}
                      {due > 0 && b.status !== "CANCELLED" ? ` · Due ${money(due, b.currency)}` : ""}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
