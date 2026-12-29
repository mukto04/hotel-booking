"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "../db";
import { getCurrentUser, requireUser } from "../auth";
import { getSettings } from "../settings";
import { advanceAmount, findCoupon, freeUnits, makeRef, nightsBetween, parseDay, quote, todayUTC } from "../booking-utils";
import { startPayment, sendBookingEmail } from "../payments/service";
import { performCancel } from "../booking-service";
import { round2 } from "../format";
import type { FormState } from "./auth";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

export async function createBookingAction(_: FormState, fd: FormData): Promise<FormState> {
  const user = await getCurrentUser();
  const slug = str(fd, "room");
  const qs = new URLSearchParams({ room: slug, in: str(fd, "in"), out: str(fd, "out"), guests: str(fd, "guests") });
  if (!user) redirect(`/login?next=${encodeURIComponent(`/checkout?${qs}`)}`);

  const s = await getSettings();
  const room = await db.roomType.findUnique({ where: { slug } });
  if (!room || !room.isActive) return { error: "Room not found" };
  const checkIn = parseDay(str(fd, "in"));
  const checkOut = parseDay(str(fd, "out"));
  const guests = Number(str(fd, "guests")) || 1;
  if (!checkIn || !checkOut) return { error: "Please choose valid dates" };
  if (checkIn < todayUTC()) return { error: "Check-in date cannot be in the past" };
  const nights = nightsBetween(checkIn, checkOut);
  if (nights < 1 || nights > 60) return { error: "Stay must be between 1 and 60 nights" };
  if (guests > room.maxGuests) return { error: `This room fits up to ${room.maxGuests} guests` };

  const plan = str(fd, "plan") === "FULL" ? "FULL" : "ADVANCE";
  const gateway = str(fd, "gateway");
  if (!gateway) return { error: "Please choose a payment method" };

  const units = await freeUnits(room.id, checkIn, checkOut, s.pendingHoldMinutes);
  if (!units.length) return { error: "Sorry, this room was just booked for those dates. Please try other dates." };

  const baseSubtotal = round2(room.price * nights);
  const { coupon, error } = await findCoupon(str(fd, "coupon"), baseSubtotal);
  if (error) return { error };
  const q = quote(room.price, nights, coupon, s.taxPercent);
  const payNow = plan === "FULL" ? q.total : advanceAmount(q.total, s.advancePercent);

  const isManual = gateway === "manual";
  const booking = await db.booking.create({
    data: {
      ref: makeRef(),
      userId: user.id,
      roomTypeId: room.id,
      roomUnitId: units[0].id,
      guestName: user.name,
      guestEmail: user.email,
      guestPhone: str(fd, "phone") || user.phone,
      checkIn,
      checkOut,
      nights,
      guests,
      ...q,
      currency: s.currency,
      paymentPlan: plan,
      status: isManual ? "CONFIRMED" : "PENDING",
      couponCode: coupon?.code ?? null,
      notes: str(fd, "notes") || null,
    },
  });
  if (coupon) await db.coupon.update({ where: { id: coupon.id }, data: { used: { increment: 1 } } });

  let url: string;
  try {
    url = (await startPayment(booking.id, gateway, payNow)).url;
  } catch (e) {
    await db.booking.update({ where: { id: booking.id }, data: { status: "CANCELLED", roomUnitId: null, cancelReason: "Payment could not be started" } });
    return { error: (e as Error).message || "Could not start payment" };
  }
  if (isManual) await sendBookingEmail(booking.id, "confirmed");
  redirect(url);
}

/** Pay the outstanding part of a booking: initial advance/full (still pending) or the remaining balance. */
export async function payBookingAction(fd: FormData) {
  const ref = str(fd, "ref");
  const user = await requireUser(`/dashboard/bookings/${ref}`);
  const b = await db.booking.findUnique({ where: { ref } });
  if (!b || b.userId !== user.id) redirect("/dashboard/bookings");
  const s = await getSettings();
  const target = fd.get("kind") === "BALANCE" || b.paymentPlan === "FULL" ? b.total : advanceAmount(b.total, s.advancePercent);
  const due = round2(target - b.paidAmount);
  if (due <= 0 || b.status === "CANCELLED") redirect(`/dashboard/bookings/${ref}`);
  let url: string;
  try {
    url = (await startPayment(b.id, str(fd, "gateway"), due)).url;
  } catch (e) {
    redirect(`/dashboard/bookings/${ref}?error=${encodeURIComponent((e as Error).message)}`);
  }
  redirect(url);
}

export async function cancelBookingAction(fd: FormData) {
  const ref = str(fd, "ref");
  const user = await requireUser(`/dashboard/bookings/${ref}`);
  const b = await db.booking.findUnique({ where: { ref } });
  if (!b || b.userId !== user.id) redirect("/dashboard/bookings");
  try {
    await performCancel(b.id, str(fd, "reason") || "Cancelled by guest");
  } catch (e) {
    redirect(`/dashboard/bookings/${ref}?error=${encodeURIComponent((e as Error).message)}`);
  }
  revalidatePath("/dashboard", "layout");
  redirect(`/dashboard/bookings/${ref}?cancelled=1`);
}

/** Used by the booking form to validate a coupon without submitting. */
export async function previewCouponAction(code: string, subtotal: number) {
  const { coupon, error } = await findCoupon(code, subtotal);
  return { ok: !!coupon, error, type: coupon?.type, value: coupon?.value };
}

