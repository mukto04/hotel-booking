import Link from "next/link";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { money, fmtDate, round2 } from "@/lib/format";
import { PageHeader, tableCls, inputCls, Empty } from "@/components/admin-ui";

export const dynamic = "force-dynamic";
const PER = 25;

type Guest = { email: string; name: string; phone: string | null; registered: boolean; joined: Date | null; bookings: number; spent: number; lastStay: Date | null; lastBookingId: string | null };

export default async function GuestsPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q || "").trim().toLowerCase();
  const page = Math.max(1, parseInt(sp.page || "1") || 1);
  const s = await getSettings();

  const [users, bookings, refunds] = await Promise.all([
    db.user.findMany({ where: { role: "GUEST" } }),
    db.booking.findMany({ select: { id: true, guestEmail: true, guestName: true, guestPhone: true, checkIn: true, status: true, paidAmount: true, refundAmount: true } }),
    db.transaction.findMany({ where: { type: "REFUND", status: "SUCCESS" }, select: { amount: true, booking: { select: { guestEmail: true } } } }),
  ]);

  const map = new Map<string, Guest>();
  for (const u of users) {
    map.set(u.email.toLowerCase(), { email: u.email, name: u.name, phone: u.phone, registered: true, joined: u.createdAt, bookings: 0, spent: 0, lastStay: null, lastBookingId: null });
  }
  for (const b of bookings) {
    const k = b.guestEmail.toLowerCase();
    let g = map.get(k);
    if (!g) {
      g = { email: b.guestEmail, name: b.guestName, phone: b.guestPhone, registered: false, joined: null, bookings: 0, spent: 0, lastStay: null, lastBookingId: null };
      map.set(k, g);
    }
    g.bookings += 1;
    g.spent += b.paidAmount;
    if (!g.phone && b.guestPhone) g.phone = b.guestPhone;
    if (!["CANCELLED", "NO_SHOW"].includes(b.status) && (!g.lastStay || b.checkIn > g.lastStay)) {
      g.lastStay = b.checkIn;
      g.lastBookingId = b.id;
    }
  }
  for (const r of refunds) {
    const g = map.get(r.booking.guestEmail.toLowerCase());
    if (g) g.spent -= r.amount;
  }

  let list = [...map.values()].map((g) => ({ ...g, spent: round2(Math.max(0, g.spent)) }));
  if (q) list = list.filter((g) => `${g.name} ${g.email} ${g.phone ?? ""}`.toLowerCase().includes(q));
  list.sort((a, b) => (b.lastStay?.getTime() ?? 0) - (a.lastStay?.getTime() ?? 0) || a.name.localeCompare(b.name));
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const rows = list.slice((page - 1) * PER, page * PER);
  const href = (p: number) => `/admin/guests?${new URLSearchParams({ ...(q ? { q } : {}), page: String(p) })}`;

  return (
    <div>
      <PageHeader title="Guests" subtitle={`${list.length} guest${list.length === 1 ? "" : "s"} · registered accounts and walk-in / guest-checkout bookers`} />
      <form className="mb-6 flex gap-3">
        <input name="q" defaultValue={sp.q} placeholder="Search name, email or phone" className={`${inputCls} max-w-md`} />
        <button className="rounded-full bg-forest px-6 py-2.5 text-sm font-bold text-white hover:bg-clay">Search</button>
        {q && <Link href="/admin/guests" className="rounded-full border border-ink/20 px-5 py-2.5 text-sm font-bold">Reset</Link>}
      </form>

      {rows.length === 0 ? <Empty>No guests found.</Empty> : (
        <div className={tableCls.wrap}>
          <table className={tableCls.table}>
            <thead><tr>{["Guest", "Contact", "Account", "Bookings", "Total spent", "Last stay"].map((h) => <th key={h} className={tableCls.th}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map((g) => (
                <tr key={g.email} className="hover:bg-sand/30">
                  <td className={`${tableCls.td} font-semibold`}>{g.name}</td>
                  <td className={tableCls.td}>{g.email}{g.phone && <span className="block text-xs text-mute">{g.phone}</span>}</td>
                  <td className={tableCls.td}>
                    <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold uppercase ${g.registered ? "bg-emerald-100 text-emerald-800" : "bg-stone-100 text-stone-600"}`}>{g.registered ? "Registered" : "Guest"}</span>
                    {g.joined && <span className="ml-2 text-xs text-mute">since {fmtDate(g.joined)}</span>}
                  </td>
                  <td className={tableCls.td}><Link href={`/admin/bookings?q=${encodeURIComponent(g.email)}`} className="font-semibold text-forest hover:text-clay">{g.bookings}</Link></td>
                  <td className={tableCls.td}>{money(g.spent, s.currency)}</td>
                  <td className={tableCls.td}>{g.lastStay ? (g.lastBookingId ? <Link href={`/admin/bookings/${g.lastBookingId}`} className="hover:text-clay">{fmtDate(g.lastStay)}</Link> : fmtDate(g.lastStay)) : <span className="text-mute">—</span>}</td>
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
