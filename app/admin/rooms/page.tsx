import Link from "next/link";
import { Plus, Users, Maximize2 } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { money, parseList } from "@/lib/format";
import { Badge, Empty, PageHeader } from "@/components/admin-ui";
import Banner from "@/components/admin/Banner";

export default async function RoomsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const [s, rooms] = await Promise.all([
    getSettings(),
    db.roomType.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], include: { _count: { select: { units: true } } } }),
  ]);
  return (
    <div>
      <PageHeader title="Rooms & inventory" subtitle="Room types guests book, and the physical rooms behind them.">
        <Link href="/admin/rooms/new" className="inline-flex items-center gap-2 rounded-full bg-forest px-5 py-2.5 text-sm font-bold text-white hover:bg-clay">
          <Plus size={16} /> Add room type
        </Link>
      </PageHeader>
      <Banner saved={sp.saved} error={sp.error} />
      {rooms.length === 0 ? (
        <Empty>No room types yet. Create your first one.</Empty>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {rooms.map((r) => {
            const cover = parseList(r.images)[0];
            return (
              <Link key={r.id} href={`/admin/rooms/${r.id}`} className="group overflow-hidden rounded-2xl border border-ink/10 bg-white transition hover:shadow-lg">
                <div className="relative aspect-[16/10] bg-sand">
                  {cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={cover} alt={r.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  )}
                  <div className="absolute left-3 top-3">
                    <Badge status={r.isActive ? "CONFIRMED" : "CANCELLED"}>{r.isActive ? "Active" : "Inactive"}</Badge>
                  </div>
                </div>
                <div className="p-5">
                  <p className="text-xs font-bold uppercase tracking-wider text-brass">{r.category}</p>
                  <h3 className="font-display text-2xl">{r.name}</h3>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-sm text-mute">
                    <span className="font-bold text-ink">{money(r.price, s.currency)} <span className="font-normal text-mute">/ night</span></span>
                    <span className="flex items-center gap-3">
                      <span className="flex items-center gap-1"><Users size={14} />{r.maxGuests}</span>
                      <span className="flex items-center gap-1"><Maximize2 size={14} />{r.size} m²</span>
                    </span>
                  </div>
                  <p className="mt-3 border-t border-ink/10 pt-3 text-sm font-semibold">{r._count.units} unit{r._count.units === 1 ? "" : "s"}</p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
