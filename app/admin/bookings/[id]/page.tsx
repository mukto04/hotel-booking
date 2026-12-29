import Link from "next/link";
import PremiumSelect from "@/components/PremiumSelect";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { money, fmtDate, fmtDateTime } from "@/lib/format";
import { refundFor, freeUnits } from "@/lib/booking-utils";
import {
  checkInAction, checkOutAction, markNoShowAction, collectPaymentAction, confirmPendingTransactionAction,
  rejectPendingTransactionAction, cancelBookingAdminAction, processRefundAction, changeRoomUnitAction, updateBookingNotesAction,
} from "@/lib/actions/admin-ops";
import { PageHeader, Card, Badge, Field, inputCls, tableCls, SubmitButton } from "@/components/admin-ui";

export const dynamic = "force-dynamic";

function Row({ label, value, bold }: { label: string; value: React.ReactNode; bold?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 py-1.5 text-sm ${bold ? "border-t border-ink/10 pt-3 font-bold" : ""}`}>
      <span className={bold ? "" : "text-mute"}>{label}</span>
      <span className="text-right">{value}</span>
    </div>
  );
}

export default async function BookingDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }> }) {
  const { id } = await params;
  const { error } = await searchParams;
  const b = await db.booking.findUnique({
    where: { id },
    include: { roomType: true, roomUnit: true, user: true, transactions: { orderBy: { createdAt: "desc" } } },
  });
  if (!b) notFound();
  const s = await getSettings();
  const policies = await db.policy.findMany();
  const refund = refundFor(b, policies, s.checkInTime);
  const due = Math.max(0, b.total - b.paidAmount);
  const cur = b.currency;
  const canCancel = ["PENDING", "CONFIRMED"].includes(b.status);
  const canChangeUnit = ["PENDING", "CONFIRMED", "CHECKED_IN"].includes(b.status);
  const free = canChangeUnit ? await freeUnits(b.roomTypeId, b.checkIn, b.checkOut, s.pendingHoldMinutes, b.id) : [];
  const unitOptions = [...free];
  if (b.roomUnit && !unitOptions.some((u) => u.id === b.roomUnit!.id)) unitOptions.unshift(b.roomUnit);

  return (
    <div>
      <Link href="/admin/bookings" className="text-sm font-semibold text-clay">← All bookings</Link>
      <div className="mt-3">
        <PageHeader title={b.ref} subtitle={`Booked ${fmtDateTime(b.createdAt)} · ${b.source === "WALKIN" ? "Walk-in" : "Online"}`}>
          <Badge status={b.status} />
          <Link href={`/invoice/${b.ref}`} target="_blank" className="rounded-full border border-ink/20 px-5 py-2.5 text-sm font-bold hover:border-forest">Invoice ↗</Link>
          {b.status === "CONFIRMED" && (
            <form action={checkInAction.bind(null, b.id)}><SubmitButton pendingText="Checking in…">Check in</SubmitButton></form>
          )}
          {b.status === "CHECKED_IN" && (
            <form action={checkOutAction.bind(null, b.id)}><SubmitButton pendingText="Checking out…">Check out</SubmitButton></form>
          )}
        </PageHeader>
      </div>

      {error && <p className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Guest & stay">
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="text-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-mute">Guest</p>
                <p className="mt-1 text-lg font-semibold">{b.guestName}</p>
                <p><a href={`mailto:${b.guestEmail}`} className="text-clay">{b.guestEmail}</a></p>
                {b.guestPhone && <p><a href={`tel:${b.guestPhone}`}>{b.guestPhone}</a></p>}
                <p className="mt-1 text-mute">{b.user ? "Registered account" : "No account"} · {b.guests} guest{b.guests > 1 ? "s" : ""}</p>
              </div>
              <div className="text-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-mute">Stay</p>
                <p className="mt-1 text-lg font-semibold">{b.roomType.name}</p>
                <p>{fmtDate(b.checkIn)} → {fmtDate(b.checkOut)} ({b.nights} night{b.nights > 1 ? "s" : ""})</p>
                <p className="text-mute">Check-in from {s.checkInTime} · check-out by {s.checkOutTime}</p>
                <p className="mt-1">Room: <b>{b.roomUnit ? `${b.roomUnit.number} (floor ${b.roomUnit.floor})` : "Not assigned"}</b></p>
              </div>
            </div>
            {b.cancelledAt && (
              <p className="mt-5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">Cancelled {fmtDateTime(b.cancelledAt)}{b.cancelReason ? ` — ${b.cancelReason}` : ""}. Refund: {money(b.refundAmount, cur)}</p>
            )}
          </Card>

          <Card title="Payment history">
            {b.transactions.length === 0 ? <p className="text-sm text-mute">No transactions yet.</p> : (
              <div className={tableCls.wrap}>
                <table className={tableCls.table}>
                  <thead><tr>{["Ref", "Type", "Method", "Amount", "Status", "Date", "Actions"].map((h) => <th key={h} className={tableCls.th}>{h}</th>)}</tr></thead>
                  <tbody>
                    {b.transactions.map((t) => (
                      <tr key={t.id}>
                        <td className={tableCls.td}><span className="font-mono text-xs">{t.ref}</span>{t.note && <span className="block max-w-[220px] text-xs text-mute">{t.note}</span>}</td>
                        <td className={tableCls.td}>{t.type}</td>
                        <td className={`${tableCls.td} capitalize`}>{t.gateway}{t.gatewayRef && <span className="block text-xs text-mute">{t.gatewayRef}</span>}</td>
                        <td className={tableCls.td}>{t.type === "REFUND" ? "−" : ""}{money(t.amount, t.currency)}</td>
                        <td className={tableCls.td}><Badge status={t.status} /></td>
                        <td className={`${tableCls.td} whitespace-nowrap text-xs`}>{fmtDateTime(t.createdAt)}</td>
                        <td className={tableCls.td}>
                          {t.type === "PAYMENT" && t.status === "PENDING" && t.gateway === "manual" && (
                            <div className="flex gap-2">
                              <form action={confirmPendingTransactionAction.bind(null, t.id)}><SubmitButton pendingText="…" className="!px-3 !py-1.5 !text-xs">Verify</SubmitButton></form>
                              <form action={rejectPendingTransactionAction.bind(null, t.id)}><SubmitButton variant="danger" pendingText="…" className="!px-3 !py-1.5 !text-xs">Reject</SubmitButton></form>
                            </div>
                          )}
                          {t.type === "REFUND" && t.status === "PENDING" && (
                            <form action={processRefundAction} className="flex flex-col gap-2">
                              <input type="hidden" name="trxId" value={t.id} />
                              <PremiumSelect
                                name="method"
                                defaultValue="bank"
                                options={[
                                  { value: "bank", label: "Bank transfer" },
                                  { value: "cash", label: "Cash" },
                                  { value: "card", label: "Card reversal" },
                                  { value: "gateway", label: "Gateway" },
                                  { value: "other", label: "Other" },
                                ]}
                              />
                              <input name="reference" placeholder="Reference / note" className={`${inputCls} !py-1.5 !text-xs`} />
                              <div className="flex gap-2">
                                <button name="outcome" value="paid" className="rounded-full bg-forest px-3 py-1.5 text-xs font-bold text-white hover:bg-clay">Mark paid</button>
                                <button name="outcome" value="failed" className="rounded-full border border-red-300 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50">Mark failed</button>
                              </div>
                            </form>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          {due > 0 && !["CANCELLED", "NO_SHOW"].includes(b.status) && (
            <Card title="Collect payment">
              <form action={collectPaymentAction} className="grid gap-4 sm:grid-cols-4">
                <input type="hidden" name="bookingId" value={b.id} />
                <Field label={`Amount (due ${money(due, cur)})`}>
                  <input name="amount" type="number" step="0.01" min="0.01" max={due} defaultValue={due} required className={inputCls} />
                </Field>
                <Field label="Method">
                  <PremiumSelect
                    name="method"
                    defaultValue="cash"
                    options={[
                      { value: "cash", label: "Cash" },
                      { value: "card", label: "Card (POS)" },
                      { value: "bank", label: "Bank transfer" },
                      { value: "other", label: "Other" },
                    ]}
                  />
                </Field>
                <Field label="Note" className="sm:col-span-2"><input name="note" className={inputCls} placeholder="Optional" /></Field>
                <div className="sm:col-span-4"><SubmitButton pendingText="Recording…">Record payment</SubmitButton></div>
              </form>
            </Card>
          )}

          <Card title="Internal notes">
            <form action={updateBookingNotesAction} className="space-y-3">
              <input type="hidden" name="bookingId" value={b.id} />
              <textarea name="notes" rows={4} defaultValue={b.notes ?? ""} className={inputCls} placeholder="Special requests, arrival time, preferences…" />
              <SubmitButton>Save notes</SubmitButton>
            </form>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Pricing">
            <Row label={`${money(b.roomType.price, cur)} × ${b.nights} night${b.nights > 1 ? "s" : ""}`} value={money(b.subtotal, cur)} />
            {b.discount > 0 && <Row label={`Discount${b.couponCode ? ` (${b.couponCode})` : ""}`} value={`−${money(b.discount, cur)}`} />}
            <Row label="Tax" value={money(b.tax, cur)} />
            <Row label="Total" value={money(b.total, cur)} bold />
            <Row label="Paid" value={money(b.paidAmount, cur)} />
            {b.refundAmount > 0 && <Row label="Refund" value={money(b.refundAmount, cur)} />}
            <Row label="Balance due" value={<span className={due > 0 ? "font-bold text-clay" : ""}>{money(due, cur)}</span>} bold />
          </Card>

          {canChangeUnit && (
            <Card title="Room assignment">
              <form action={changeRoomUnitAction} className="space-y-3">
                <input type="hidden" name="bookingId" value={b.id} />
                <PremiumSelect
                  name="unitId"
                  defaultValue={b.roomUnitId ?? ""}
                  placeholder="Select a room…"
                  options={unitOptions.map((u) => ({
                    value: u.id,
                    label: `Room ${u.number} · floor ${u.floor}`,
                    sub: u.status !== "AVAILABLE" ? u.status.toLowerCase() : undefined,
                  }))}
                />
                <SubmitButton variant="ghost">Assign room</SubmitButton>
              </form>
            </Card>
          )}

          {canCancel && (
            <Card title="Cancel booking">
              <div className="mb-4 rounded-lg bg-sand/60 p-4 text-sm">
                <p className="font-semibold">Policy refund preview</p>
                <p className="mt-1 text-mute">{refund.hours > 0 ? `${Math.floor(refund.hours)}h before check-in` : "Check-in time has passed"}{refund.rule ? ` · ${refund.rule.label}` : " · no matching rule"}</p>
                <p className="mt-1 text-lg font-bold">{refund.percent}% → {money(refund.amount, cur)}</p>
                <p className="text-xs text-mute">of {money(b.paidAmount, cur)} paid</p>
              </div>
              <form action={cancelBookingAdminAction} className="space-y-3">
                <input type="hidden" name="bookingId" value={b.id} />
                <Field label="Refund mode">
                  <PremiumSelect
                    name="mode"
                    defaultValue="policy"
                    options={[
                      { value: "policy", label: `Follow policy (${refund.percent}% · ${money(refund.amount, cur)})` },
                      { value: "full", label: `Full refund (${money(b.paidAmount, cur)})` },
                      { value: "none", label: "No refund" },
                    ]}
                  />
                </Field>
                <Field label="Reason"><input name="reason" className={inputCls} placeholder="Reason for cancellation" /></Field>
                <SubmitButton variant="danger" pendingText="Cancelling…">Cancel booking</SubmitButton>
              </form>
            </Card>
          )}

          {["PENDING", "CONFIRMED"].includes(b.status) && (
            <form action={markNoShowAction.bind(null, b.id)}>
              <SubmitButton variant="ghost" className="w-full">Mark as no-show</SubmitButton>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
