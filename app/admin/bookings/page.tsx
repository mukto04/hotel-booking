import Link from "next/link";
import PremiumSelect from "@/components/PremiumSelect";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { money, fmtDate } from "@/lib/format";
import { parseDay } from "@/lib/booking-utils";
import { PageHeader, Badge, inputCls, tableCls, Empty } from "@/components/admin-ui";

export const dynamic = "force-dynamic";
const PER = 20;
const TABS = ["ALL", "PENDING", "CONFIRMED", "CHECKED_IN", "COMPLETED", "CANCELLED", "NO_SHOW"];

type SP = { status?: string; q?: string; from?: string; to?: string; source?: string; page?: string };

export default async function BookingsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const status = TABS.includes(sp.status || "") ? sp.status! : "ALL";
  const q = (sp.q || "").trim();
  const source = ["ONLINE", "WALKIN"].includes(sp.source || "") ? sp.source! : "";
  const from = parseDay(sp.from);
  const to = parseDay(sp.to);
  const page = Math.max(1, parseInt(sp.page || "1") || 1);

  const where: Prisma.BookingWhereInput = {
    ...(status !== "ALL" ? { status } : {}),
    ...(source ? { source } : {}),
    ...(from || to ? { checkIn: { ...(from ? { gte: from } : {}), ...(to ? { lte: to } : {}) } } : {}),
    ...(q ? { OR: [{ ref: { contains: q } }, { guestName: { contains: q } }, { guestEmail: { contains: q } }] } : {}),
  };

  const [rows, total, counts] = await Promise.all([
    db.booking.findMany({ where, include: { roomType: true, roomUnit: true }, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER }),
    db.booking.count({ where }),
    db.booking.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);
  const pages = Math.max(1, Math.ceil(total / PER));
  const countOf = (s: string) => (s === "ALL" ? counts.reduce((a, c) => a + c._count._all, 0) : counts.find((c) => c.status === s)?._count._all ?? 0);

  const href = (over: Partial<SP>) => {
    const p = new URLSearchParams();
    const merged: SP = { status: status === "ALL" ? "" : status, q, from: sp.from, to: sp.to, source, page: "1", ...over };
    Object.entries(merged).forEach(([k, v]) => v && p.set(k, v));
    return `/admin/bookings?${p.toString()}`;
  };

  return (
    <div>
      <PageHeader title="Bookings" subtitle={`${total} booking${total === 1 ? "" : "s"} found`}>
        <Link href="/admin/bookings/new" className="rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white hover:bg-clay">+ Walk-in booking</Link>
      </PageHeader>

      <div className="mb-4 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <Link key={t} href={href({ status: t === "ALL" ? "" : t })} className={`rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wide ${status === t ? "bg-forest text-white" : "bg-white text-mute border border-ink/10 hover:border-forest"}`}>
            {t.replace("_", " ")} <span className="opacity-60">{countOf(t)}</span>
          </Link>
        ))}
      </div>

      <form className="mb-6 grid gap-3 rounded-2xl border border-ink/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-6">
        {status !== "ALL" && <input type="hidden" name="status" value={status} />}
        <input name="q" defaultValue={q} placeholder="Search ref, name or email" className={`${inputCls} lg:col-span-2`} />
        <input type="date" name="from" defaultValue={sp.from} title="Check-in from" className={inputCls} />
        <input type="date" name="to" defaultValue={sp.to} title="Check-in to" className={inputCls} />
        <PremiumSelect
          name="source"
          defaultValue={source}
          options={[
            { value: "", label: "All sources" },
            { value: "ONLINE", label: "Online" },
            { value: "WALKIN", label: "Walk-in" },
          ]}
        />
        <div className="flex gap-2">
          <button className="flex-1 rounded-full bg-forest px-4 py-2.5 text-sm font-bold text-white hover:bg-clay">Filter</button>
          <Link href="/admin/bookings" className="rounded-full border border-ink/20 px-4 py-2.5 text-sm font-bold">Reset</Link>
        </div>
      </form>

      {rows.length === 0 ? <Empty>No bookings match these filters.</Empty> : (
        <div className={tableCls.wrap}>
          <table className={tableCls.table}>
            <thead>
              <tr>{["Ref", "Guest", "Room", "Stay", "Total", "Paid", "Due", "Status", ""].map((h) => <th key={h} className={tableCls.th}>{h}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((b) => {
                const due = Math.max(0, b.total - b.paidAmount);
                return (
                  <tr key={b.id} className="hover:bg-sand/30">
                    <td className={tableCls.td}>
                      <Link href={`/admin/bookings/${b.id}`} className="font-semibold text-forest hover:text-clay">{b.ref}</Link>
                      {b.source === "WALKIN" && <span className="ml-2 rounded bg-brass/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-brass">Walk-in</span>}
                    </td>
                    <td className={tableCls.td}><p className="font-medium">{b.guestName}</p><p className="text-xs text-mute">{b.guestEmail}</p></td>
                    <td className={tableCls.td}>{b.roomType.name}{b.roomUnit && <span className="block text-xs text-mute">Room {b.roomUnit.number}</span>}</td>
                    <td className={`${tableCls.td} whitespace-nowrap`}>{fmtDate(b.checkIn)} → {fmtDate(b.checkOut)}<span className="block text-xs text-mute">{b.nights} night{b.nights > 1 ? "s" : ""}</span></td>
                    <td className={tableCls.td}>{money(b.total, b.currency)}</td>
                    <td className={tableCls.td}>{money(b.paidAmount, b.currency)}</td>
                    <td className={`${tableCls.td} ${due > 0 && !["CANCELLED", "NO_SHOW"].includes(b.status) ? "font-semibold text-clay" : "text-mute"}`}>{money(due, b.currency)}</td>
                    <td className={tableCls.td}><Badge status={b.status} /></td>
                    <td className={tableCls.td}><Link href={`/admin/bookings/${b.id}`} className="text-sm font-semibold text-clay">View →</Link></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <div className="mt-6 flex items-center justify-between text-sm">
          <span className="text-mute">Page {page} of {pages}</span>
          <div className="flex gap-2">
            {page > 1 && <Link href={href({ page: String(page - 1) })} className="rounded-full border border-ink/20 px-4 py-2 font-semibold hover:border-forest">← Previous</Link>}
            {page < pages && <Link href={href({ page: String(page + 1) })} className="rounded-full border border-ink/20 px-4 py-2 font-semibold hover:border-forest">Next →</Link>}
          </div>
        </div>
      )}
    </div>
  );
}
