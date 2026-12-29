import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { advanceAmount, refundFor } from "@/lib/booking-utils";
import { availableGateways } from "@/lib/payments/service";
import { fmtDate, fmtDateTime, money, round2, statusColor } from "@/lib/format";
import { cancelBookingAction, payBookingAction } from "@/lib/actions/booking";
import { ArrowLeft, Printer, ShieldAlert } from "lucide-react";
import PremiumSelect from "@/components/PremiumSelect";

export const dynamic = "force-dynamic";

export default async function GuestBookingDetail({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { ref } = await params;
  const sp = await searchParams;
  const [user, s] = await Promise.all([requireUser(`/dashboard/bookings/${ref}`), getSettings()]);
  const booking = await db.booking.findUnique({
    where: { ref },
    include: { roomType: true, roomUnit: true, transactions: { orderBy: { createdAt: "desc" } } },
  });
  if (!booking || (booking.userId !== user.id && user.role !== "ADMIN")) notFound();

  const [policies, gateways] = await Promise.all([
    db.policy.findMany({ where: { isActive: true }, orderBy: { minHours: "desc" } }),
    availableGateways(booking.currency),
  ]);

  const due = round2(Math.max(0, booking.total - booking.paidAmount));
  const pendingDue =
    booking.status === "PENDING"
      ? round2(Math.max(0, (booking.paymentPlan === "FULL" ? booking.total : advanceAmount(booking.total, s.advancePercent)) - booking.paidAmount))
      : 0;
  const onlineGateways = gateways.filter((g) => g.online);
  const canPay = !["CANCELLED", "COMPLETED", "NO_SHOW"].includes(booking.status) && due > 0 && onlineGateways.length > 0;
  const canCancel = ["PENDING", "CONFIRMED"].includes(booking.status);
  const refundCalc = canCancel ? refundFor(booking, policies, s.checkInTime) : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Link href="/dashboard/bookings" className="inline-flex items-center gap-2 text-sm font-semibold text-mute hover:text-ink">
          <ArrowLeft size={16} /> Back to bookings
        </Link>
        <Link
          href={`/invoice/${booking.ref}`}
          target="_blank"
          className="inline-flex items-center gap-2 rounded-full border border-forest px-5 py-2 text-sm font-bold text-forest hover:bg-forest hover:text-white"
        >
          <Printer size={15} /> Print / Download Invoice
        </Link>
      </div>

      {sp.paid && <p className="rounded-2xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-800">Payment received! Your booking is confirmed.</p>}
      {sp.manual && <p className="rounded-2xl bg-amber-50 p-4 text-sm font-semibold text-amber-800">Booking reserved! Please complete your offline/bank payment or pay at check-in.</p>}
      {sp.failed && <p className="rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700">Payment was not completed. You can try again below.</p>}
      {sp.cancelled && <p className="rounded-2xl bg-stone-100 p-4 text-sm font-semibold text-stone-700">This booking has been cancelled.</p>}
      {sp.error && <p className="rounded-2xl bg-red-50 p-4 text-sm font-semibold text-red-700">{sp.error}</p>}

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-2xl border border-ink/10 bg-white p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="font-mono text-xs font-bold text-mute">{booking.ref}</p>
                <h2 className="mt-1 font-display text-3xl">{booking.roomType.name}</h2>
                {booking.roomUnit && <p className="text-sm text-mute">Assigned Room {booking.roomUnit.number}</p>}
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase ${statusColor[booking.status] || "bg-stone-100"}`}>
                {booking.status.replace("_", " ")}
              </span>
            </div>

            <div className="mt-6 grid gap-4 border-t border-ink/10 pt-6 sm:grid-cols-3 text-sm">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-mute">Check-in</p>
                <p className="mt-1 font-semibold">{fmtDate(booking.checkIn)}</p>
                <p className="text-xs text-mute">From {s.checkInTime}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-mute">Check-out</p>
                <p className="mt-1 font-semibold">{fmtDate(booking.checkOut)}</p>
                <p className="text-xs text-mute">By {s.checkOutTime}</p>
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-mute">Stay</p>
                <p className="mt-1 font-semibold">{booking.nights} {booking.nights === 1 ? "night" : "nights"}</p>
                <p className="text-xs text-mute">{booking.guests} {booking.guests === 1 ? "guest" : "guests"}</p>
              </div>
            </div>
          </div>

          {/* Transactions */}
          <div className="rounded-2xl border border-ink/10 bg-white p-7">
            <h3 className="font-display text-2xl">Payments & refunds</h3>
            {booking.transactions.length === 0 ? (
              <p className="mt-4 text-sm text-mute">No transactions yet.</p>
            ) : (
              <div className="mt-4 divide-y divide-ink/10 text-sm">
                {booking.transactions.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <div>
                      <p className="font-semibold capitalize">{t.type.toLowerCase()} · {t.gateway}</p>
                      <p className="font-mono text-xs text-mute">{t.ref} · {fmtDateTime(t.createdAt)}</p>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold ${t.type === "REFUND" ? "text-clay" : ""}`}>
                        {t.type === "REFUND" ? "−" : ""}{money(t.amount, t.currency)}
                      </p>
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${statusColor[t.status] || "bg-stone-100"}`}>
                        {t.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right column: summary, pay due, cancel */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-ink/10 bg-white p-6">
            <h3 className="font-display text-2xl">Payment summary</h3>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex justify-between"><dt className="text-mute">Subtotal</dt><dd>{money(booking.subtotal, booking.currency)}</dd></div>
              {booking.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd>−{money(booking.discount, booking.currency)}</dd></div>}
              {booking.tax > 0 && <div className="flex justify-between"><dt className="text-mute">Tax</dt><dd>{money(booking.tax, booking.currency)}</dd></div>}
              <div className="flex justify-between border-t border-ink/10 pt-3 font-bold"><dt>Total</dt><dd>{money(booking.total, booking.currency)}</dd></div>
              <div className="flex justify-between text-emerald-700"><dt>Paid</dt><dd>{money(booking.paidAmount, booking.currency)}</dd></div>
              {booking.refundAmount > 0 && <div className="flex justify-between text-clay"><dt>Refunded</dt><dd>{money(booking.refundAmount, booking.currency)}</dd></div>}
              {due > 0 && booking.status !== "CANCELLED" && (
                <div className="flex justify-between border-t border-ink/10 pt-3 font-bold text-amber-800"><dt>Balance due</dt><dd>{money(due, booking.currency)}</dd></div>
              )}
            </dl>

            {canPay && (
              <form action={payBookingAction} className="mt-6 space-y-3 border-t border-ink/10 pt-5">
                <input type="hidden" name="ref" value={booking.ref} />
                <input type="hidden" name="kind" value={booking.status === "PENDING" ? "INITIAL" : "BALANCE"} />
                <label className="block text-xs font-bold uppercase tracking-wider text-mute">
                  Pay {money(booking.status === "PENDING" && pendingDue > 0 ? pendingDue : due, booking.currency)} online
                </label>
                <PremiumSelect
                  name="gateway"
                  defaultValue={onlineGateways[0]?.id}
                  options={onlineGateways.map((g) => ({ value: g.id, label: g.name }))}
                />
                <button className="w-full rounded-full bg-forest py-3 text-sm font-bold text-white hover:bg-clay">
                  Pay now
                </button>
              </form>
            )}
          </div>

          {canCancel && refundCalc && (
            <div className="rounded-2xl border border-red-200 bg-red-50/60 p-6">
              <h3 className="flex items-center gap-2 font-display text-xl text-red-900">
                <ShieldAlert size={20} /> Cancel booking
              </h3>
              <p className="mt-2 text-sm text-red-800">
                Based on our cancellation policy ({Math.max(0, Math.round(refundCalc.hours))}h before check-in), you are eligible for a{" "}
                <b>{refundCalc.percent}% refund</b> ({money(refundCalc.amount, booking.currency)}).
              </p>
              <form action={cancelBookingAction} className="mt-4 space-y-3">
                <input type="hidden" name="ref" value={booking.ref} />
                <input name="reason" placeholder="Reason (optional)" className="w-full rounded-xl border border-red-200 bg-white px-3 py-2 text-sm" />
                <button className="w-full rounded-full bg-red-600 py-2.5 text-sm font-bold text-white hover:bg-red-700">
                  Confirm cancellation
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
