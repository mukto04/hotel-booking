import Link from "next/link";
import PremiumSelect from "@/components/PremiumSelect";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { money, fmtDateTime } from "@/lib/format";
import { parseDay, addDays } from "@/lib/booking-utils";
import { PageHeader, Stat, Badge, inputCls, tableCls, Empty } from "@/components/admin-ui";

export const dynamic = "force-dynamic";
const PER = 25;
type SP = { type?: string; status?: string; gateway?: string; from?: string; to?: string; q?: string; page?: string };

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<SP & { error?: string }> }) {
  const sp = await searchParams;
  const s = await getSettings();
  const type = ["PAYMENT", "REFUND"].includes(sp.type || "") ? sp.type! : "";
  const status = ["PENDING", "SUCCESS", "FAILED"].includes(sp.status || "") ? sp.status! : "";
  const gateway = (sp.gateway || "").trim();
  const from = parseDay(sp.from);
  const to = parseDay(sp.to);
  const q = (sp.q || "").trim();
  const page = Math.max(1, parseInt(sp.page || "1") || 1);

  const where: Prisma.TransactionWhereInput = {
    ...(type ? { type } : {}),
    ...(status ? { status } : {}),
    ...(gateway ? { gateway } : {}),
    ...(from || to ? { createdAt: { ...(from ? { gte: from } : {}), ...(to ? { lt: addDays(to, 1) } : {}) } } : {}),
    ...(q ? { OR: [{ ref: { contains: q } }, { booking: { ref: { contains: q } } }, { booking: { guestName: { contains: q } } }] } : {}),
  };

  const [rows, count, sums, gateways] = await Promise.all([
    db.transaction.findMany({ where, include: { booking: { select: { id: true, ref: true, guestName: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * PER, take: PER }),
    db.transaction.count({ where }),
    db.transaction.groupBy({ by: ["type"], where: { ...where, status: "SUCCESS" }, _sum: { amount: true } }),
    db.transaction.findMany({ distinct: ["gateway"], select: { gateway: true } }),
  ]);
  const collected = sums.find((x) => x.type === "PAYMENT")?._sum.amount ?? 0;
  const refunded = sums.find((x) => x.type === "REFUND")?._sum.amount ?? 0;
  const pages = Math.max(1, Math.ceil(count / PER));

  const href = (page: number) => {
    const p = new URLSearchParams();
    Object.entries({ type, status, gateway, from: sp.from, to: sp.to, q, page: String(page) }).forEach(([k, v]) => v && p.set(k, v));
    return `/admin/transactions?${p.toString()}`;
  };

  return (
    <div>
      <PageHeader title="Transactions" subtitle={`${count} record${count === 1 ? "" : "s"} · totals reflect successful transactions matching the filters`} />
      {sp.error && <p className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{sp.error}</p>}

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <Stat label="Collected" value={money(collected, s.currency)} />
        <Stat label="Refunded" value={money(refunded, s.currency)} />
        <Stat label="Net" value={money(collected - refunded, s.currency)} />
      </div>

      <form className="mb-6 grid gap-3 rounded-2xl border border-ink/10 bg-white p-4 sm:grid-cols-2 lg:grid-cols-7">
        <input name="q" defaultValue={q} placeholder="Ref / guest" className={`${inputCls} lg:col-span-2`} />
        <PremiumSelect
          name="type"
          defaultValue={type}
          options={[
            { value: "", label: "All types" },
            { value: "PAYMENT", label: "Payments" },
            { value: "REFUND", label: "Refunds" },
          ]}
        />
        <PremiumSelect
          name="status"
          defaultValue={status}
          options={[
            { value: "", label: "All statuses" },
            { value: "SUCCESS", label: "Success" },
            { value: "PENDING", label: "Pending" },
            { value: "FAILED", label: "Failed" },
          ]}
        />
        <PremiumSelect
          name="gateway"
          defaultValue={gateway}
          options={[{ value: "", label: "All gateways" }, ...gateways.map((g) => ({ value: g.gateway, label: g.gateway }))]}
        />
        <input type="date" name="from" defaultValue={sp.from} title="From" className={inputCls} />
        <input type="date" name="to" defaultValue={sp.to} title="To" className={inputCls} />
        <div className="flex gap-2 lg:col-span-7">
          <button className="rounded-full bg-forest px-6 py-2.5 text-sm font-bold text-white hover:bg-clay">Filter</button>
          <Link href="/admin/transactions" className="rounded-full border border-ink/20 px-5 py-2.5 text-sm font-bold">Reset</Link>
        </div>
      </form>

      {rows.length === 0 ? <Empty>No transactions found.</Empty> : (
        <div className={tableCls.wrap}>
          <table className={tableCls.table}>
            <thead><tr>{["Date", "Ref", "Booking", "Type", "Gateway", "Amount", "Status"].map((h) => <th key={h} className={tableCls.th}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((t) => (
                <tr key={t.id} className="hover:bg-sand/30">
                  <td className={`${tableCls.td} whitespace-nowrap text-xs`}>{fmtDateTime(t.createdAt)}</td>
                  <td className={tableCls.td}><span className="font-mono text-xs">{t.ref}</span>{t.gatewayRef && <span className="block text-xs text-mute">{t.gatewayRef}</span>}</td>
                  <td className={tableCls.td}><Link href={`/admin/bookings/${t.booking.id}`} className="font-semibold text-forest hover:text-clay">{t.booking.ref}</Link><span className="block text-xs text-mute">{t.booking.guestName}</span></td>
                  <td className={tableCls.td}>{t.type}</td>
                  <td className={`${tableCls.td} capitalize`}>{t.gateway}</td>
                  <td className={`${tableCls.td} font-semibold ${t.type === "REFUND" ? "text-clay" : ""}`}>{t.type === "REFUND" ? "−" : ""}{money(t.amount, t.currency)}</td>
                  <td className={tableCls.td}><Badge status={t.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {pages > 1 && (
        <div className="mt-6 flex items-center justify-between text-sm">
          <span className="text-mute">Page {page} of {pages}</span>
          <div className="flex gap-2">
            {page > 1 && <Link href={href(page - 1)} className="rounded-full border border-ink/20 px-4 py-2 font-semibold hover:border-forest">← Previous</Link>}
            {page < pages && <Link href={href(page + 1)} className="rounded-full border border-ink/20 px-4 py-2 font-semibold hover:border-forest">Next →</Link>}
          </div>
        </div>
      )}
    </div>
  );
}
