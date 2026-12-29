import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { fmtDateTime, money, statusColor } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function GuestTransactionsPage() {
  const user = await requireUser("/dashboard/transactions");
  const trxs = await db.transaction.findMany({
    where: { booking: { userId: user.id } },
    include: { booking: { select: { ref: true, roomType: { select: { name: true } } } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div>
      <h2 className="mb-6 font-display text-3xl">Payment history</h2>
      {trxs.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-ink/20 bg-white p-12 text-center text-mute">
          No payment transactions yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-white">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 bg-sand/50 text-xs font-bold uppercase tracking-wider text-mute">
                <th className="px-5 py-3">Transaction</th>
                <th className="px-5 py-3">Booking</th>
                <th className="px-5 py-3">Gateway</th>
                <th className="px-5 py-3">Amount</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {trxs.map((t) => (
                <tr key={t.id} className="border-b border-ink/5 last:border-0">
                  <td className="px-5 py-4 font-mono text-xs font-bold">{t.ref}</td>
                  <td className="px-5 py-4">
                    <Link href={`/dashboard/bookings/${t.booking.ref}`} className="font-semibold text-forest hover:underline">
                      {t.booking.ref}
                    </Link>
                    <span className="block text-xs text-mute">{t.booking.roomType.name}</span>
                  </td>
                  <td className="px-5 py-4 capitalize">{t.gateway}</td>
                  <td className={`px-5 py-4 font-bold ${t.type === "REFUND" ? "text-clay" : ""}`}>
                    {t.type === "REFUND" ? "−" : ""}{money(t.amount, t.currency)}
                  </td>
                  <td className="px-5 py-4">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${statusColor[t.status] || "bg-stone-100"}`}>
                      {t.status}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-xs text-mute whitespace-nowrap">{fmtDateTime(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
