import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { fmtDate, fmtDateTime, money } from "@/lib/format";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";

export default async function InvoicePage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const [user, s] = await Promise.all([requireUser(`/invoice/${ref}`), getSettings()]);
  const b = await db.booking.findUnique({
    where: { ref },
    include: { roomType: true, roomUnit: true, transactions: { where: { status: "SUCCESS" }, orderBy: { createdAt: "asc" } } },
  });
  if (!b || (b.userId !== user.id && user.role !== "ADMIN")) notFound();
  const due = Math.max(0, b.total - b.paidAmount);
  const perNight = b.nights > 0 ? Math.round((b.subtotal / b.nights) * 100) / 100 : b.roomType.price;

  return (
    <div className="min-h-screen bg-sand/40 px-4 py-10 print:bg-white print:p-0">
      <div className="mx-auto max-w-3xl rounded-3xl border border-ink/10 bg-white p-8 shadow-sm md:p-12 print:border-0 print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-ink/10 pb-6">
          <div>
            {s.logo ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={s.logo} alt={s.hotelName} className="mb-2 h-12 w-auto object-contain" />
            ) : (
              <>
                <p className="font-display text-3xl text-forest">{s.hotelName}</p>
                <p className="text-xs uppercase tracking-[0.2em] text-brass">{s.tagline}</p>
              </>
            )}
            <p className="mt-2 text-xs text-mute">{s.address}</p>
            <p className="text-xs text-mute">{s.phone} · {s.email}</p>
          </div>
          <div className="text-right">
            <p className="eyebrow">Invoice</p>
            <p className="mt-1 font-mono text-lg font-bold">{b.ref}</p>
            <p className="text-xs text-mute">Issued {fmtDate(b.createdAt)}</p>
            <div className="mt-3"><PrintButton /></div>
          </div>
        </div>

        <div className="mt-6 grid gap-6 sm:grid-cols-2 text-sm">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-mute">Billed to</p>
            <p className="mt-1 font-semibold">{b.guestName}</p>
            <p className="text-mute">{b.guestEmail}</p>
            {b.guestPhone && <p className="text-mute">{b.guestPhone}</p>}
          </div>
          <div className="sm:text-right">
            <p className="text-xs font-bold uppercase tracking-wider text-mute">Stay details</p>
            <p className="mt-1 font-semibold">{b.roomType.name}{b.roomUnit ? ` (Room ${b.roomUnit.number})` : ""}</p>
            <p className="text-mute">
              {fmtDate(b.checkIn)} ({s.checkInTime}) → {fmtDate(b.checkOut)} ({s.checkOutTime})
            </p>
            <p className="text-mute">
              {b.nights} {b.nights === 1 ? "night" : "nights"} · {b.guests} {b.guests === 1 ? "guest" : "guests"} · {b.status.replace("_", " ")}
            </p>
          </div>
        </div>

        <table className="mt-8 w-full text-left text-sm">
          <thead>
            <tr className="border-b border-ink/15 text-xs uppercase tracking-wider text-mute">
              <th className="py-3">Description</th>
              <th className="py-3 text-right">Rate</th>
              <th className="py-3 text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink/10">
            <tr>
              <td className="py-4">{b.roomType.name} × {b.nights} {b.nights === 1 ? "night" : "nights"}</td>
              <td className="py-4 text-right text-mute">{money(perNight, b.currency)}/night</td>
              <td className="py-4 text-right font-medium">{money(b.subtotal, b.currency)}</td>
            </tr>
            {b.discount > 0 && (
              <tr>
                <td className="py-4 text-emerald-700" colSpan={2}>Discount {b.couponCode ? `(${b.couponCode})` : ""}</td>
                <td className="py-4 text-right text-emerald-700">−{money(b.discount, b.currency)}</td>
              </tr>
            )}
            {b.tax > 0 && (
              <tr>
                <td className="py-4" colSpan={2}>Taxes</td>
                <td className="py-4 text-right">{money(b.tax, b.currency)}</td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="mt-6 ml-auto max-w-xs space-y-2 border-t border-ink/15 pt-4 text-sm">
          <div className="flex justify-between font-bold text-base"><span>Total</span><span>{money(b.total, b.currency)}</span></div>
          <div className="flex justify-between text-emerald-700"><span>Paid</span><span>{money(b.paidAmount, b.currency)}</span></div>
          {b.refundAmount > 0 && <div className="flex justify-between text-clay"><span>Refunded</span><span>{money(b.refundAmount, b.currency)}</span></div>}
          {b.status !== "CANCELLED" && (
            <div className="flex justify-between border-t border-ink/10 pt-2 font-bold"><span>Balance due</span><span>{money(due, b.currency)}</span></div>
          )}
        </div>

        {b.transactions.length > 0 && (
          <div className="mt-10 border-t border-ink/10 pt-6">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-mute">Payment &amp; Refund Ledger</p>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-ink/10 text-mute">
                  <th className="py-2">Ref</th>
                  <th className="py-2">Method</th>
                  <th className="py-2">Date</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {b.transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="py-2 font-mono">{t.ref}</td>
                    <td className="py-2 capitalize">{t.type.toLowerCase()} · {t.gateway}</td>
                    <td className="py-2 text-mute">{fmtDateTime(t.createdAt)}</td>
                    <td className={`py-2 text-right font-semibold ${t.type === "REFUND" ? "text-clay" : ""}`}>
                      {t.type === "REFUND" ? "−" : ""}{money(t.amount, t.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <p className="mt-12 border-t border-ink/10 pt-6 text-center text-xs text-mute">
          Thank you for staying with {s.hotelName}.
        </p>
      </div>
    </div>
  );
}
