import Link from "next/link";
import { db } from "@/lib/db";
import { fmtDate } from "@/lib/format";
import { parseDay, toDayStr, todayUTC, addDays } from "@/lib/booking-utils";
import { PageHeader } from "@/components/admin-ui";

export const dynamic = "force-dynamic";
const DAYS = 30;
const DAY_W = 46;
const LABEL_W = 150;

const barCls: Record<string, string> = {
  CONFIRMED: "bg-emerald-600 text-white",
  CHECKED_IN: "bg-sky-600 text-white",
  PENDING: "bg-amber-400 text-amber-950",
};

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const sp = await searchParams;
  const today = todayUTC();
  const from = parseDay(sp.from) ?? today;
  const to = addDays(from, DAYS);
  const days = Array.from({ length: DAYS }, (_, i) => addDays(from, i));

  const [types, bookings] = await Promise.all([
    db.roomType.findMany({ orderBy: { sortOrder: "asc" }, include: { units: { orderBy: { number: "asc" } } } }),
    db.booking.findMany({
      where: { status: { in: ["CONFIRMED", "CHECKED_IN", "PENDING"] }, checkIn: { lt: to }, checkOut: { gt: from } },
      orderBy: { checkIn: "asc" },
    }),
  ]);

  const width = DAYS * DAY_W;
  const bar = (b: (typeof bookings)[number]) => {
    const start = Math.max(0, Math.round((b.checkIn.getTime() - from.getTime()) / 86400000));
    const end = Math.min(DAYS, Math.round((b.checkOut.getTime() - from.getTime()) / 86400000));
    return { left: start * DAY_W + 2, width: (end - start) * DAY_W - 4 };
  };
  const BookingBar = ({ b }: { b: (typeof bookings)[number] }) => {
    const { left, width: w } = bar(b);
    return (
      <Link
        href={`/admin/bookings/${b.id}`}
        title={`${b.ref} · ${b.guestName}\n${fmtDate(b.checkIn)} → ${fmtDate(b.checkOut)} · ${b.status}`}
        className={`absolute top-1.5 flex h-7 items-center overflow-hidden whitespace-nowrap rounded-md px-2 text-xs font-semibold shadow-sm hover:brightness-110 ${barCls[b.status]}`}
        style={{ left, width: w }}
      >
        {b.guestName}
      </Link>
    );
  };

  const gridBg = (extra = "") => (
    <div className={`absolute inset-0 flex ${extra}`}>
      {days.map((d) => {
        const dow = d.getUTCDay();
        return <div key={d.getTime()} style={{ width: DAY_W }} className={`shrink-0 border-l border-ink/5 ${d.getTime() === today.getTime() ? "bg-brass/15" : dow === 0 || dow === 6 ? "bg-sand/40" : ""}`} />;
      })}
    </div>
  );

  const prev = toDayStr(addDays(from, -DAYS));
  const next = toDayStr(addDays(from, DAYS));

  return (
    <div>
      <PageHeader title="Calendar" subtitle={`${fmtDate(from)} – ${fmtDate(addDays(from, DAYS - 1))}`}>
        <Link href={`/admin/calendar?from=${prev}`} className="rounded-full border border-ink/20 px-4 py-2 text-sm font-bold hover:border-forest">← Prev</Link>
        <Link href="/admin/calendar" className="rounded-full border border-ink/20 px-4 py-2 text-sm font-bold hover:border-forest">Today</Link>
        <Link href={`/admin/calendar?from=${next}`} className="rounded-full border border-ink/20 px-4 py-2 text-sm font-bold hover:border-forest">Next →</Link>
        <form className="flex gap-2">
          <input type="date" name="from" defaultValue={toDayStr(from)} className="rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm" />
          <button className="rounded-full bg-forest px-4 py-2 text-sm font-bold text-white hover:bg-clay">Go</button>
        </form>
      </PageHeader>

      <div className="mb-4 flex flex-wrap gap-4 text-xs font-semibold">
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-emerald-600" />Confirmed</span>
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-sky-600" />Checked in</span>
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-amber-400" />Pending</span>
        <span className="flex items-center gap-1.5"><i className="h-3 w-3 rounded bg-stone-300" />Maintenance</span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-ink/10 bg-white">
        <div style={{ width: LABEL_W + width }}>
          <div className="flex border-b border-ink/10 bg-sand/50">
            <div style={{ width: LABEL_W }} className="sticky left-0 z-20 shrink-0 border-r border-ink/10 bg-sand px-4 py-3 text-xs font-bold uppercase tracking-wider text-mute">Room</div>
            {days.map((d) => (
              <div key={d.getTime()} style={{ width: DAY_W }} className={`shrink-0 border-l border-ink/5 py-2 text-center ${d.getTime() === today.getTime() ? "bg-brass/25" : ""}`}>
                <p className="text-[10px] font-bold uppercase text-mute">{fmtDate(d, { weekday: "short" })}</p>
                <p className="text-sm font-bold">{d.getUTCDate()}</p>
                {(d.getUTCDate() === 1 || d.getTime() === from.getTime()) && <p className="text-[10px] text-clay">{fmtDate(d, { month: "short" })}</p>}
              </div>
            ))}
          </div>

          {types.map((t) => {
            const unitIds = new Set(t.units.map((u) => u.id));
            const unassigned = bookings.filter((b) => b.roomTypeId === t.id && (!b.roomUnitId || !unitIds.has(b.roomUnitId)));
            return (
              <div key={t.id}>
                <div className="sticky left-0 border-b border-ink/10 bg-forest px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-paper" style={{ width: LABEL_W + width }}>
                  <span className="sticky left-4">{t.name}</span>
                </div>
                {t.units.map((u) => {
                  const maint = u.status === "MAINTENANCE";
                  return (
                    <div key={u.id} className="flex border-b border-ink/5">
                      <div style={{ width: LABEL_W }} className={`sticky left-0 z-10 shrink-0 border-r border-ink/10 px-4 py-2.5 text-sm font-semibold ${maint ? "bg-stone-100 text-mute" : "bg-white"}`}>
                        {u.number} <span className="text-xs font-normal text-mute">{maint ? "maintenance" : u.status === "CLEANING" ? "cleaning" : `fl. ${u.floor}`}</span>
                      </div>
                      <div className={`relative h-10 ${maint ? "bg-stone-200/70" : ""}`} style={{ width }}>
                        {gridBg()}
                        {bookings.filter((b) => b.roomUnitId === u.id).map((b) => <BookingBar key={b.id} b={b} />)}
                      </div>
                    </div>
                  );
                })}
                {t.units.length === 0 && <p className="px-4 py-3 text-sm text-mute">No units configured.</p>}
                {unassigned.map((b) => (
                  <div key={b.id} className="flex border-b border-ink/5">
                    <div style={{ width: LABEL_W }} className="sticky left-0 z-10 shrink-0 border-r border-ink/10 bg-white px-4 py-2.5 text-sm italic text-mute">Unassigned</div>
                    <div className="relative h-10" style={{ width }}>
                      {gridBg()}
                      <BookingBar b={b} />
                    </div>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
