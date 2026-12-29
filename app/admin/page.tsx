import Link from "next/link";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { money, fmtDate } from "@/lib/format";
import { todayUTC, addDays } from "@/lib/booking-utils";
import { checkInAction, checkOutAction } from "@/lib/actions/admin-ops";
import { PageHeader, Card, Stat, Badge, SubmitButton, tableCls, Empty } from "@/components/admin-ui";

export const dynamic = "force-dynamic";

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const s = await getSettings();
  const cur = s.currency;
  const today = todayUTC();
  const tomorrow = addDays(today, 1);
  const monthStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), 1));
  const chartStart = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5, 1));

  const [arrivals, departures, inHouse, totalUnits, trxSince, outstandingRows, pendingRefunds, pendingManual, unread, recent] = await Promise.all([
    db.booking.findMany({ where: { checkIn: { gte: today, lt: tomorrow }, status: { in: ["CONFIRMED", "CHECKED_IN"] } }, include: { roomType: true, roomUnit: true }, orderBy: { guestName: "asc" } }),
    db.booking.findMany({ where: { checkOut: { gte: today, lt: tomorrow }, status: { in: ["CHECKED_IN", "COMPLETED"] } }, include: { roomType: true, roomUnit: true }, orderBy: { guestName: "asc" } }),
    db.booking.findMany({ where: { status: "CHECKED_IN" }, select: { id: true, roomUnitId: true } }),
    db.roomUnit.count({ where: { status: { not: "MAINTENANCE" } } }),
    db.transaction.findMany({ where: { status: "SUCCESS", createdAt: { gte: chartStart } }, select: { amount: true, type: true, createdAt: true } }),
    db.booking.findMany({ where: { status: { in: ["CONFIRMED", "CHECKED_IN"] } }, select: { total: true, paidAmount: true } }),
    db.transaction.findMany({ where: { type: "REFUND", status: "PENDING" }, include: { booking: true }, orderBy: { createdAt: "asc" } }),
    db.transaction.findMany({ where: { type: "PAYMENT", status: "PENDING", gateway: "manual" }, include: { booking: true }, orderBy: { createdAt: "asc" } }),
    db.message.count({ where: { isRead: false } }),
    db.booking.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { roomType: true } }),
  ]);

  const occupied = new Set(inHouse.map((b) => b.roomUnitId).filter(Boolean)).size;
  const occupancy = totalUnits ? Math.round((occupied / totalUnits) * 100) : 0;
  const outstanding = outstandingRows.reduce((a, b) => a + Math.max(0, b.total - b.paidAmount), 0);

  // revenue by month (last 6)
  const months = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 5 + i, 1));
    return { key: `${d.getUTCFullYear()}-${d.getUTCMonth()}`, label: fmtDate(d, { month: "short" }), value: 0 };
  });
  for (const t of trxSince) {
    const k = `${t.createdAt.getUTCFullYear()}-${t.createdAt.getUTCMonth()}`;
    const m = months.find((x) => x.key === k);
    if (m) m.value += t.type === "REFUND" ? -t.amount : t.amount;
  }
  const monthRevenue = trxSince.filter((t) => t.createdAt >= monthStart).reduce((a, t) => a + (t.type === "REFUND" ? -t.amount : t.amount), 0);
  const max = Math.max(1, ...months.map((m) => m.value));

  return (
    <div>
      <PageHeader title="Dashboard" subtitle={`Operations overview for ${fmtDate(today, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}`}>
        <Link href="/admin/bookings/new" className="rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white hover:bg-clay">+ Walk-in booking</Link>
      </PageHeader>

      {error && <p className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Check-ins today" value={arrivals.length} sub={`${arrivals.filter((a) => a.status === "CHECKED_IN").length} arrived`} />
        <Stat label="Check-outs today" value={departures.length} sub={`${departures.filter((a) => a.status === "COMPLETED").length} departed`} />
        <Stat label="In-house guests" value={inHouse.length} sub="bookings checked in" />
        <Stat label="Occupancy" value={`${occupancy}%`} sub={`${occupied} of ${totalUnits} rooms`} />
        <Stat label="Revenue this month" value={money(monthRevenue, cur)} sub="payments less refunds" />
        <Stat label="Outstanding balances" value={money(outstanding, cur)} sub="active bookings" />
        <Stat label="Pending refunds" value={pendingRefunds.length} sub={money(pendingRefunds.reduce((a, t) => a + t.amount, 0), cur)} />
        <Stat label="Unread messages" value={unread} />
      </div>

      {(pendingRefunds.length > 0 || pendingManual.length > 0) && (
        <div className="mt-6 space-y-3">
          {pendingManual.length > 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
              <p className="font-bold text-amber-900">{pendingManual.length} offline payment{pendingManual.length > 1 ? "s" : ""} awaiting verification</p>
              <ul className="mt-2 space-y-1 text-sm text-amber-900">
                {pendingManual.map((t) => (
                  <li key={t.id}>
                    <Link href={`/admin/bookings/${t.bookingId}`} className="font-semibold underline">{t.booking.ref}</Link> · {t.booking.guestName} · {money(t.amount, t.currency)} · {fmtDate(t.createdAt)}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {pendingRefunds.length > 0 && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-5">
              <p className="font-bold text-red-800">{pendingRefunds.length} refund{pendingRefunds.length > 1 ? "s" : ""} waiting to be paid out</p>
              <ul className="mt-2 space-y-1 text-sm text-red-800">
                {pendingRefunds.map((t) => (
                  <li key={t.id}>
                    <Link href={`/admin/bookings/${t.bookingId}`} className="font-semibold underline">{t.booking.ref}</Link> · {t.booking.guestName} · {money(t.amount, t.currency)} · {fmtDate(t.createdAt)}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Card title="Today's arrivals">
          {arrivals.length === 0 ? <Empty>No arrivals today.</Empty> : (
            <ul className="divide-y divide-ink/5">
              {arrivals.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <Link href={`/admin/bookings/${b.id}`} className="font-semibold hover:text-clay">{b.guestName}</Link>
                    <p className="text-xs text-mute">{b.ref} · {b.roomType.name}{b.roomUnit ? ` · Room ${b.roomUnit.number}` : ""} · {b.nights}n · {b.guests} guests</p>
                    {b.total - b.paidAmount > 0 && <p className="text-xs font-semibold text-clay">Due {money(b.total - b.paidAmount, b.currency)}</p>}
                  </div>
                  {b.status === "CONFIRMED" ? (
                    <form action={checkInAction.bind(null, b.id)}><SubmitButton pendingText="…" className="!px-4 !py-2">Check in</SubmitButton></form>
                  ) : <Badge status="CHECKED_IN" />}
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Today's departures">
          {departures.length === 0 ? <Empty>No departures today.</Empty> : (
            <ul className="divide-y divide-ink/5">
              {departures.map((b) => (
                <li key={b.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <Link href={`/admin/bookings/${b.id}`} className="font-semibold hover:text-clay">{b.guestName}</Link>
                    <p className="text-xs text-mute">{b.ref} · {b.roomType.name}{b.roomUnit ? ` · Room ${b.roomUnit.number}` : ""}</p>
                    {b.total - b.paidAmount > 0 && <p className="text-xs font-semibold text-clay">Balance {money(b.total - b.paidAmount, b.currency)}</p>}
                  </div>
                  {b.status === "CHECKED_IN" ? (
                    <form action={checkOutAction.bind(null, b.id)}><SubmitButton pendingText="…" className="!px-4 !py-2">Check out</SubmitButton></form>
                  ) : <Badge status="COMPLETED" />}
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card
        title="Revenue · last 6 months"
        className="mt-6"
        action={
          <span className="rounded-full bg-sand px-3 py-1 text-xs font-bold text-forest">
            6M Total: {money(months.reduce((a, m) => a + m.value, 0), cur)}
          </span>
        }
      >
        <div className="relative pt-4">
          {/* subtle horizontal reference lines */}
          <div className="pointer-events-none absolute inset-x-0 top-4 bottom-8 flex flex-col justify-between">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="border-t border-dashed border-ink/10" />
            ))}
          </div>
          <div className="relative flex h-56 items-end justify-around gap-2 sm:gap-6">
            {months.map((m, idx) => {
              const pct = max > 0 ? Math.round((Math.max(0, m.value) / max) * 100) : 0;
              const isCurrent = idx === months.length - 1;
              return (
                <div key={m.key} className="group flex h-full flex-1 flex-col items-center justify-end">
                  <span
                    className={`mb-2 rounded-full px-2.5 py-0.5 text-[11px] font-bold transition ${
                      isCurrent && m.value > 0
                        ? "bg-forest text-white"
                        : m.value > 0
                          ? "bg-sand text-ink"
                          : "text-mute/70"
                    }`}
                  >
                    {money(m.value, cur)}
                  </span>
                  <div className="flex h-40 w-full items-end justify-center">
                    <div
                      className={`w-9 rounded-t-xl transition-all duration-300 group-hover:opacity-90 sm:w-12 ${
                        m.value > 0
                          ? isCurrent
                            ? "bg-gradient-to-t from-forest via-forest to-brass shadow-sm"
                            : "bg-gradient-to-t from-forest to-moss"
                          : "bg-ink/10"
                      }`}
                      style={{ height: `${m.value > 0 ? Math.max(10, pct) : 4}%` }}
                    />
                  </div>
                  <span className={`mt-2.5 text-[11px] font-bold uppercase tracking-wider ${isCurrent ? "text-forest" : "text-mute"}`}>
                    {m.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-xl">Recent bookings</h2>
          <Link href="/admin/bookings" className="text-sm font-semibold text-clay">View all →</Link>
        </div>
        <div className={tableCls.wrap}>
          <table className={tableCls.table}>
            <thead><tr>{["Ref", "Guest", "Room", "Stay", "Total", "Status"].map((h) => <th key={h} className={tableCls.th}>{h}</th>)}</tr></thead>
            <tbody>
              {recent.map((b) => (
                <tr key={b.id}>
                  <td className={tableCls.td}><Link href={`/admin/bookings/${b.id}`} className="font-semibold text-forest hover:text-clay">{b.ref}</Link></td>
                  <td className={tableCls.td}>{b.guestName}</td>
                  <td className={tableCls.td}>{b.roomType.name}</td>
                  <td className={`${tableCls.td} whitespace-nowrap`}>{fmtDate(b.checkIn)} → {fmtDate(b.checkOut)}</td>
                  <td className={tableCls.td}>{money(b.total, b.currency)}</td>
                  <td className={tableCls.td}><Badge status={b.status} /></td>
                </tr>
              ))}
              {recent.length === 0 && <tr><td colSpan={6} className={`${tableCls.td} text-center text-mute`}>No bookings yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
