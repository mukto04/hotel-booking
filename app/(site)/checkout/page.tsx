import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import CheckoutForm from "@/components/CheckoutForm";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { requireUser } from "@/lib/auth";
import { freeUnits, nightsBetween, parseDay, todayUTC } from "@/lib/booking-utils";
import { availableGateways } from "@/lib/payments/service";
import { parseList } from "@/lib/format";

export const metadata = { title: "Checkout" };
export const dynamic = "force-dynamic";

export default async function Checkout({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const user = await requireUser(`/checkout?${new URLSearchParams(sp as Record<string, string>)}`);
  const s = await getSettings();
  const room = sp.room ? await db.roomType.findUnique({ where: { slug: sp.room } }) : null;
  if (!room || !room.isActive) notFound();
  const checkIn = parseDay(sp.in);
  const checkOut = parseDay(sp.out);
  if (!checkIn || !checkOut || checkIn < todayUTC() || nightsBetween(checkIn, checkOut) < 1) redirect(`/rooms/${room.slug}`);
  const nights = nightsBetween(checkIn, checkOut);
  const guests = Math.min(Math.max(Number(sp.guests) || 1, 1), room.maxGuests);

  const [free, gateways, policies] = await Promise.all([
    freeUnits(room.id, checkIn, checkOut, s.pendingHoldMinutes),
    availableGateways(s.currency),
    db.policy.findMany({ where: { isActive: true }, orderBy: { minHours: "desc" } }),
  ]);
  const image = parseList(room.images)[0];

  return (
    <section className="px-5 pt-24 pb-16 sm:px-6 sm:pt-32 sm:pb-24">
      <div className="mx-auto max-w-6xl">
        <p className="eyebrow">Secure checkout</p>
        <h1 className="mt-2 font-display text-3xl sm:mt-3 sm:text-5xl">Confirm your stay</h1>
        {free.length === 0 ? (
          <p className="mt-10 rounded-2xl bg-red-50 p-6 text-red-700">This room is no longer available for these dates. Please choose other dates.</p>
        ) : gateways.length === 0 ? (
          <p className="mt-10 rounded-2xl bg-amber-50 p-6 text-amber-800">Online payments are not available right now for {s.currency}. Please contact the hotel to book.</p>
        ) : (
          <div className="mt-10 grid gap-10 lg:grid-cols-[1fr_420px]">
            <CheckoutForm
              room={{ slug: room.slug, name: room.name, price: room.price, image: image || "", category: room.category }}
              inDate={sp.in!}
              outDate={sp.out!}
              nights={nights}
              guests={guests}
              maxGuests={room.maxGuests}
              currency={s.currency}
              taxPercent={s.taxPercent}
              advancePercent={s.advancePercent}
              checkInTime={s.checkInTime}
              checkOutTime={s.checkOutTime}
              gateways={gateways}
              policies={policies.map((p) => ({ label: p.label, refundPercent: p.refundPercent }))}
              phone={user.phone || ""}
              guestName={user.name}
            />
          </div>
        )}
        {image && <Image src={image} alt="" width={1} height={1} className="hidden" />}
      </div>
    </section>
  );
}
