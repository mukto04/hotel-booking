import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Eye, Maximize2, Users, BedDouble, ShieldCheck, CalendarDays } from "lucide-react";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { money, parseList } from "@/lib/format";
import { advanceAmount, freeUnits, nightsBetween, parseDay, quote, todayUTC, toDayStr, addDays } from "@/lib/booking-utils";
import PremiumSelect from "@/components/PremiumSelect";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const r = await db.roomType.findUnique({ where: { slug: (await params).slug } });
  return { title: r?.name ?? "Room" };
}

export default async function RoomDetail({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { slug } = await params;
  const sp = await searchParams;
  const [room, s, policies] = await Promise.all([
    db.roomType.findUnique({ where: { slug } }),
    getSettings(),
    db.policy.findMany({ where: { isActive: true }, orderBy: { minHours: "desc" } }),
  ]);
  if (!room || !room.isActive) notFound();

  const images = parseList(room.images);
  const amenities = parseList(room.amenities);
  const today = todayUTC();
  const inD = parseDay(sp.in);
  const outD = parseDay(sp.out);
  const guests = Math.min(Number(sp.guests) || 2, room.maxGuests);
  const valid = !!inD && !!outD && inD >= today && nightsBetween(inD, outD) >= 1;
  let left = 0;
  let q = null as ReturnType<typeof quote> | null;
  const nights = valid ? nightsBetween(inD!, outD!) : 0;
  if (valid) {
    left = (await freeUnits(room.id, inD!, outD!, s.pendingHoldMinutes)).length;
    q = quote(room.price, nights, null, s.taxPercent);
  }
  const checkoutHref = valid ? `/checkout?room=${room.slug}&in=${sp.in}&out=${sp.out}&guests=${guests}` : "#";

  return (
    <>
      <section className="bg-ink pt-22 pb-6 sm:pt-28 sm:pb-10">
        <div className="no-scrollbar mx-auto flex max-w-7xl snap-x snap-mandatory gap-3 overflow-x-auto px-5 sm:px-6 md:grid md:h-[520px] md:grid-cols-4 md:grid-rows-2 md:overflow-visible">
          {(images.length ? images : [""]).slice(0, 5).map((src, i) => (
            <div key={i} className={`relative h-[240px] w-[85vw] shrink-0 snap-center overflow-hidden rounded-2xl bg-sand/20 sm:h-[320px] md:h-auto md:w-auto md:rounded-3xl ${i === 0 ? "md:col-span-2 md:row-span-2" : ""}`}>
              {src && <Image src={src} alt={room.name} fill priority={i === 0} sizes={i === 0 ? "(max-width:768px) 85vw, 50vw" : "(max-width:768px) 85vw, 25vw"} className="object-cover" />}
            </div>
          ))}
        </div>
      </section>

      <section className="px-5 py-10 sm:px-6 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[1fr_400px] lg:gap-14">
          <div>
            <p className="eyebrow">{room.category}{room.tag ? ` · ${room.tag}` : ""}</p>
            <h1 className="mt-2 font-display text-3xl leading-[1.08] sm:mt-3 sm:text-5xl md:text-6xl">{room.name}</h1>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm text-mute sm:mt-6 sm:gap-x-8 sm:text-base">
              <li className="flex items-center gap-2"><Users size={18} className="text-brass" /> Up to {room.maxGuests} guests</li>
              <li className="flex items-center gap-2"><Maximize2 size={17} className="text-brass" /> {room.size} m²</li>
              <li className="flex items-center gap-2"><BedDouble size={18} className="text-brass" /> {room.bed}</li>
              {room.view && <li className="flex items-center gap-2"><Eye size={18} className="text-brass" /> {room.view}</li>}
            </ul>
            <p className="mt-8 max-w-2xl text-lg leading-relaxed text-mute whitespace-pre-line">{room.description}</p>

            {amenities.length > 0 && (
              <div className="mt-12">
                <h2 className="font-display text-3xl">What&apos;s included</h2>
                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {amenities.map((a) => (
                    <li key={a} className="flex items-center gap-3"><span className="grid h-6 w-6 place-items-center rounded-full bg-forest/10 text-forest"><Check size={14} /></span>{a}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-10 rounded-2xl bg-sand p-5 sm:mt-12 sm:rounded-[2rem] sm:p-8">
              <h2 className="flex items-center gap-2.5 font-display text-2xl sm:gap-3 sm:text-3xl"><ShieldCheck className="shrink-0 text-brass" size={24} /> Cancellation policy</h2>
              <ul className="mt-5 space-y-3 sm:mt-6">
                {policies.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 border-b border-ink/10 pb-3 text-sm last:border-0 sm:text-base">
                    <span className="leading-snug">{p.label}</span>
                    <span
                      className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${
                        p.refundPercent === 100
                          ? "bg-emerald-100 text-emerald-800"
                          : p.refundPercent > 0
                            ? "bg-forest/10 text-forest"
                            : "bg-red-100 text-clay"
                      }`}
                    >
                      {p.refundPercent > 0 ? `${p.refundPercent}% refund` : "No refund"}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs text-mute sm:text-sm">Refunds apply to the amount you paid. Pay {Math.round(s.advancePercent)}% now or the full amount.</p>
            </div>
          </div>

          {/* booking widget */}
          <aside id="booking-widget" className="scroll-mt-28 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-2xl border border-ink/10 bg-white p-5 shadow-[0_30px_60px_-30px_rgba(19,32,27,.35)] sm:rounded-[2rem] sm:p-7">
              <p><span className="font-display text-3xl sm:text-4xl">{money(room.price, s.currency)}</span><span className="text-mute"> / night</span></p>
              <form method="GET" action="#booking-widget" className="mt-5 space-y-3 sm:mt-6">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="rounded-xl border border-ink/15 px-3.5 py-2.5">
                    <span className="block text-[10px] font-bold uppercase tracking-widest text-mute">Check-in</span>
                    <input type="date" name="in" required min={toDayStr(today)} defaultValue={sp.in} className="w-full bg-transparent text-sm font-semibold outline-none" />
                  </label>
                  <label className="rounded-xl border border-ink/15 px-3.5 py-2.5">
                    <span className="block text-[10px] font-bold uppercase tracking-widest text-mute">Check-out</span>
                    <input type="date" name="out" required min={toDayStr(addDays(today, 1))} defaultValue={sp.out} className="w-full bg-transparent text-sm font-semibold outline-none" />
                  </label>
                </div>
                <div className="block rounded-xl border border-ink/15 px-4 py-2.5">
                  <span className="block text-[10px] font-bold uppercase tracking-widest text-mute">Guests</span>
                  <PremiumSelect
                    name="guests"
                    variant="bare"
                    defaultValue={String(guests)}
                    options={Array.from({ length: room.maxGuests }, (_, i) => ({ value: String(i + 1), label: `${i + 1} ${i === 0 ? "guest" : "guests"}` }))}
                  />
                </div>
                <button className="flex w-full items-center justify-center gap-2 rounded-full border border-forest py-3 font-bold text-forest transition hover:bg-forest hover:text-white">
                  <CalendarDays size={17} /> Check availability
                </button>
              </form>

              {sp.in && !valid && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">Please choose valid future dates (check-out after check-in).</p>}

              {valid && q && (
                left > 0 ? (
                  <div className="mt-6 border-t border-ink/10 pt-6">
                    <p className="mb-4 flex items-center gap-2 text-sm font-semibold text-emerald-700"><Check size={16} /> Available{left <= 2 ? ` · only ${left} left` : ""}</p>
                    <dl className="space-y-2 text-sm">
                      <div className="flex justify-between"><dt className="text-mute">{money(room.price, s.currency)} × {nights} {nights === 1 ? "night" : "nights"}</dt><dd>{money(q.subtotal, s.currency)}</dd></div>
                      {q.tax > 0 && <div className="flex justify-between"><dt className="text-mute">Taxes ({s.taxPercent}%)</dt><dd>{money(q.tax, s.currency)}</dd></div>}
                      <div className="flex justify-between border-t border-ink/10 pt-3 text-base font-bold"><dt>Total</dt><dd>{money(q.total, s.currency)}</dd></div>
                      <div className="flex justify-between text-mute"><dt>Pay now ({Math.round(s.advancePercent)}% advance)</dt><dd>{money(advanceAmount(q.total, s.advancePercent), s.currency)}</dd></div>
                    </dl>
                    <Link href={checkoutHref} className="mt-6 block rounded-full bg-forest py-3.5 text-center font-bold text-white transition hover:bg-clay">Reserve now</Link>
                  </div>
                ) : (
                  <p className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">Sorry, this room is sold out for the selected dates. Try different dates.</p>
                )
              )}
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
