import Image from "next/image";
import SearchBar from "@/components/SearchBar";
import RoomCard from "@/components/RoomCard";
import Reveal from "@/components/Reveal";
import { getSettings } from "@/lib/settings";
import { getCategories, getRoomCards } from "@/lib/rooms";
import { db } from "@/lib/db";
import { freeUnits, nightsBetween, parseDay, todayUTC } from "@/lib/booking-utils";

export const metadata = { title: "Rooms & Suites" };
export const dynamic = "force-dynamic";

export default async function RoomsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const s = await getSettings();
  const all = await getRoomCards();
  const categories = getCategories(all);
  const guests = Number(sp.guests) || 0;
  const checkIn = parseDay(sp.in);
  const checkOut = parseDay(sp.out);
  const validDates = !!checkIn && !!checkOut && checkIn >= todayUTC() && nightsBetween(checkIn, checkOut) >= 1;

  let list = all.filter((r) => (!sp.type || r.category === sp.type) && (!guests || r.maxGuests >= guests));
  const avail: Record<string, number> = {};
  if (validDates) {
    const types = await db.roomType.findMany({ where: { slug: { in: list.map((r) => r.slug) } }, select: { id: true, slug: true } });
    await Promise.all(types.map(async (t) => (avail[t.slug] = (await freeUnits(t.id, checkIn!, checkOut!, s.pendingHoldMinutes)).length)));
    list = [...list].sort((a, b) => Number(avail[b.slug] > 0) - Number(avail[a.slug] > 0));
  }
  const qs = validDates ? `?in=${sp.in}&out=${sp.out}&guests=${guests || 2}` : "";
  const nights = validDates ? nightsBetween(checkIn!, checkOut!) : 0;

  return (
    <>
      <section className="relative bg-ink pt-28 pb-16 text-white sm:pt-40 sm:pb-28">
        <Image src={s.heroImage} alt="" fill sizes="100vw" className="object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/60 to-ink" />
        <div className="relative mx-auto max-w-7xl px-5 sm:px-6">
          <div className="mb-8 text-center sm:mb-12">
            <p className="eyebrow">Rooms &amp; suites</p>
            <h1 className="mx-auto mt-3 max-w-3xl font-display text-4xl leading-none sm:mt-4 sm:text-6xl md:text-7xl">Choose your <em className="text-brass">room</em></h1>
          </div>
          <SearchBar categories={categories} initial={{ type: sp.type, guests: sp.guests, in: sp.in, out: sp.out }} />
        </div>
      </section>

      <section className="px-5 py-12 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-7xl">
          <p className="mb-6 text-sm text-mute sm:mb-10 sm:text-base">
            {list.length} {list.length === 1 ? "room" : "rooms"} found
            {validDates && <> for <b className="text-ink">{nights} {nights === 1 ? "night" : "nights"}</b></>}
          </p>
          {list.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-ink/20 p-12 text-center text-mute sm:p-16">No rooms match. Try fewer guests or a different type.</p>
          ) : (
            <div className="grid gap-x-8 gap-y-10 sm:gap-y-14 md:grid-cols-2 lg:grid-cols-3">
              {list.map((r, i) => {
                const left = avail[r.slug];
                const note = !validDates ? undefined : left === 0 ? "Sold out for these dates" : left <= 2 ? `Only ${left} left` : "Available";
                return (
                  <Reveal key={r.slug} delay={(i % 3) * 0.08}>
                    <div className={validDates && left === 0 ? "opacity-60" : ""}>
                      <RoomCard r={r} currency={s.currency} query={qs} note={note} />
                    </div>
                  </Reveal>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
