import Image from "next/image";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fmtDate, money, parseList, statusColor } from "@/lib/format";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "all", label: "All" },
  { key: "upcoming", label: "Upcoming" },
  { key: "completed", label: "Completed" },
  { key: "cancelled", label: "Cancelled" },
];

export default async function GuestBookingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const [user, { tab = "all" }] = await Promise.all([requireUser("/dashboard/bookings"), searchParams]);
  const all = await db.booking.findMany({
    where: { userId: user.id },
    include: { roomType: true, roomUnit: true },
    orderBy: { createdAt: "desc" },
  });

  const bookings = all.filter((b) => {
    if (tab === "upcoming") return ["PENDING", "CONFIRMED", "CHECKED_IN"].includes(b.status);
    if (tab === "completed") return b.status === "COMPLETED";
    if (tab === "cancelled") return ["CANCELLED", "NO_SHOW"].includes(b.status);
    return true;
  });

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-3xl">My bookings</h2>
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <Link
              key={t.key}
              href={t.key === "all" ? "/dashboard/bookings" : `/dashboard/bookings?tab=${t.key}`}
              className={`rounded-full px-4 py-1.5 text-xs font-bold transition ${
                tab === t.key ? "bg-forest text-white" : "border border-ink/15 bg-white text-ink hover:border-forest"
              }`}
            >
              {t.label}
            </Link>
          ))}
        </div>
      </div>

      {bookings.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink/20 bg-white p-12 text-center text-mute">
          No bookings in this view.{" "}
          <Link href="/rooms" className="font-bold text-forest underline">Explore rooms</Link>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 bg-sand/50 text-xs font-bold uppercase tracking-wider text-mute">
                <th className="px-5 py-3">Reference</th>
                <th className="px-5 py-3">Room</th>
                <th className="px-5 py-3">Dates</th>
                <th className="px-5 py-3">Total / Paid</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => {
                const thumb = parseList(b.roomType.images)[0];
                return (
                  <tr key={b.id} className="border-b border-ink/5 last:border-0">
                    <td className="px-5 py-4 font-mono text-xs font-bold">{b.ref}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="relative hidden h-10 w-14 shrink-0 overflow-hidden rounded-lg bg-sand sm:block">
                          {thumb && <Image src={thumb} alt={b.roomType.name} fill sizes="56px" className="object-cover" />}
                        </div>
                        <div>
                          <p className="font-semibold">{b.roomType.name}</p>
                          {b.roomUnit && <p className="text-xs text-mute">Room {b.roomUnit.number}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      {fmtDate(b.checkIn)} → {fmtDate(b.checkOut)}
                      <span className="block text-xs text-mute">{b.nights} nights · {b.guests} guests</span>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <p className="font-semibold">{money(b.total, b.currency)}</p>
                      <p className="text-xs text-mute">Paid: {money(b.paidAmount, b.currency)}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${statusColor[b.status] || "bg-stone-100"}`}>
                        {b.status.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <Link href={`/dashboard/bookings/${b.ref}`} className="font-bold text-forest hover:underline">
                        Details →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
