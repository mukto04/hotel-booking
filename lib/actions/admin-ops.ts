"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { blockInDemo } from "@/lib/demo";
import { getSettings } from "@/lib/settings";
import { round2 } from "@/lib/format";
import { freeUnits, parseDay, nightsBetween, quote, findCoupon, makeRef, todayUTC } from "@/lib/booking-utils";
import { performCancel } from "@/lib/booking-service";
import { recordSuccess, sendBookingEmail } from "@/lib/payments/service";

const trxRef = () => `TRX-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

class OpError extends Error {}

function fail(path: string, msg: string): never {
  const sep = path.includes("?") ? "&" : "?";
  redirect(`${path}${sep}error=${encodeURIComponent(msg)}`);
}

function revalidateAll(bookingId?: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/bookings");
  revalidatePath("/admin/calendar");
  revalidatePath("/admin/transactions");
  revalidatePath("/admin/guests");
  if (bookingId) revalidatePath(`/admin/bookings/${bookingId}`);
}

/** Runs fn; converts OpError/known errors into a redirect back with ?error=. */
async function guarded(path: string, fn: () => Promise<void>, bookingId?: string) {
  try {
    await fn();
  } catch (e) {
    if (e instanceof OpError) fail(path, e.message);
    if (e instanceof Error && /NEXT_REDIRECT/.test(e.message)) throw e;
    if (e && typeof e === "object" && "digest" in e) throw e;
    fail(path, e instanceof Error ? e.message : "Something went wrong");
  }
  revalidateAll(bookingId);
}

export async function checkInAction(bookingId: string, _fd?: FormData) {
  await requireAdmin();
  blockInDemo("/admin/bookings");
  const path = `/admin/bookings/${bookingId}`;
  await guarded(path, async () => {
    const b = await db.booking.findUnique({ where: { id: bookingId } });
    if (!b) throw new OpError("Booking not found");
    if (b.status !== "CONFIRMED") throw new OpError("Only confirmed bookings can be checked in");
    const s = await getSettings();
    let unitId = b.roomUnitId;
    if (unitId) {
      const u = await db.roomUnit.findUnique({ where: { id: unitId } });
      if (u?.status === "MAINTENANCE") throw new OpError("Assigned room is under maintenance - change the room first");
    } else {
      const free = await freeUnits(b.roomTypeId, b.checkIn, b.checkOut, s.pendingHoldMinutes, b.id);
      const ready = free.find((u) => u.status === "AVAILABLE") ?? free[0];
      if (!ready) throw new OpError("No free room unit available for this stay");
      unitId = ready.id;
    }
    await db.booking.update({ where: { id: b.id }, data: { status: "CHECKED_IN", roomUnitId: unitId } });
  }, bookingId);
}

export async function checkOutAction(bookingId: string, _fd?: FormData) {
  await requireAdmin();
  blockInDemo("/admin/bookings");
  const path = `/admin/bookings/${bookingId}`;
  await guarded(path, async () => {
    const b = await db.booking.findUnique({ where: { id: bookingId } });
    if (!b) throw new OpError("Booking not found");
    if (b.status !== "CHECKED_IN") throw new OpError("Only checked-in bookings can be checked out");
    await db.$transaction([
      db.booking.update({ where: { id: b.id }, data: { status: "COMPLETED" } }),
      ...(b.roomUnitId ? [db.roomUnit.update({ where: { id: b.roomUnitId }, data: { status: "CLEANING" } })] : []),
    ]);
  }, bookingId);
}

export async function markNoShowAction(bookingId: string, _fd?: FormData) {
  await requireAdmin();
  blockInDemo("/admin/bookings");
  const path = `/admin/bookings/${bookingId}`;
  await guarded(path, async () => {
    const b = await db.booking.findUnique({ where: { id: bookingId } });
    if (!b) throw new OpError("Booking not found");
    if (b.status !== "CONFIRMED" && b.status !== "PENDING") throw new OpError("Only pending or confirmed bookings can be marked no-show");
    await db.booking.update({ where: { id: b.id }, data: { status: "NO_SHOW", roomUnitId: null } });
  }, bookingId);
}

export async function collectPaymentAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/bookings");
  const bookingId = str(fd, "bookingId");
  const path = `/admin/bookings/${bookingId}`;
  let confirmedNow = false;
  await guarded(path, async () => {
    const b = await db.booking.findUnique({ where: { id: bookingId } });
    if (!b) throw new OpError("Booking not found");
    if (["CANCELLED", "NO_SHOW"].includes(b.status)) throw new OpError("Cannot collect payment on a cancelled booking");
    const method = ["cash", "card", "bank", "other"].includes(str(fd, "method")) ? str(fd, "method") : "cash";
    const requested = round2(Number(str(fd, "amount")));
    if (!(requested > 0)) throw new OpError("Enter a valid amount");
    const due = round2(b.total - b.paidAmount);
    if (due <= 0) throw new OpError("This booking is already fully paid");
    const amount = Math.min(requested, due);
    const note = str(fd, "note");
    await db.$transaction([
      db.transaction.create({
        data: {
          ref: trxRef(), bookingId: b.id, gateway: method, amount, currency: b.currency,
          type: "PAYMENT", status: "SUCCESS", note: note ? `Collected by admin: ${note}` : "Collected by admin",
        },
      }),
      db.booking.update({
        where: { id: b.id },
        data: { paidAmount: round2(Math.min(b.total, b.paidAmount + amount)), status: b.status === "PENDING" ? "CONFIRMED" : b.status },
      }),
    ]);
    confirmedNow = b.status === "PENDING";
  }, bookingId);
  if (confirmedNow) await sendBookingEmail(bookingId, "confirmed").catch(() => {});
}

export async function confirmPendingTransactionAction(trxId: string, _fd?: FormData) {
  await requireAdmin();
  blockInDemo("/admin/bookings");
  const t = await db.transaction.findUnique({ where: { id: trxId } });
  if (!t) redirect("/admin/transactions?error=Transaction%20not%20found");
  const path = `/admin/bookings/${t.bookingId}`;
  await guarded(path, async () => {
    if (t.type !== "PAYMENT" || t.status !== "PENDING") throw new OpError("Only pending payments can be verified");
    await recordSuccess(t.id);
  }, t.bookingId);
}

export async function rejectPendingTransactionAction(trxId: string, _fd?: FormData) {
  await requireAdmin();
  blockInDemo("/admin/bookings");
  const t = await db.transaction.findUnique({ where: { id: trxId } });
  if (!t) redirect("/admin/transactions?error=Transaction%20not%20found");
  await guarded(`/admin/bookings/${t.bookingId}`, async () => {
    if (t.type !== "PAYMENT" || t.status !== "PENDING") throw new OpError("Only pending payments can be rejected");
    await db.transaction.update({ where: { id: t.id }, data: { status: "FAILED", note: "Rejected by admin" } });
  }, t.bookingId);
}

export async function cancelBookingAdminAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/bookings");
  const bookingId = str(fd, "bookingId");
  const mode = str(fd, "mode");
  const reason = str(fd, "reason") || "Cancelled by hotel";
  await guarded(`/admin/bookings/${bookingId}`, async () => {
    const forcePercent = mode === "full" ? 100 : mode === "none" ? 0 : undefined;
    await performCancel(bookingId, reason, { byAdmin: true, forcePercent });
  }, bookingId);
}

export async function processRefundAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/bookings");
  const trxId = str(fd, "trxId");
  const t = await db.transaction.findUnique({ where: { id: trxId } });
  if (!t) redirect("/admin/transactions?error=Transaction%20not%20found");
  await guarded(`/admin/bookings/${t.bookingId}`, async () => {
    if (t.type !== "REFUND" || t.status !== "PENDING") throw new OpError("Only pending refunds can be processed");
    const method = str(fd, "method") || "manual";
    const reference = str(fd, "reference");
    const failed = str(fd, "outcome") === "failed";
    const note = [t.note, `${failed ? "Failed" : "Paid"} via ${method}${reference ? ` (${reference})` : ""}`].filter(Boolean).join(" - ");
    await db.transaction.update({
      where: { id: t.id },
      data: { status: failed ? "FAILED" : "SUCCESS", gatewayRef: reference || t.gatewayRef, note },
    });
  }, t.bookingId);
}

export async function markRefundFailedAction(fd: FormData) {
  fd.set("outcome", "failed");
  return processRefundAction(fd);
}

export async function changeRoomUnitAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/bookings");
  const bookingId = str(fd, "bookingId");
  const unitId = str(fd, "unitId");
  await guarded(`/admin/bookings/${bookingId}`, async () => {
    const b = await db.booking.findUnique({ where: { id: bookingId } });
    if (!b) throw new OpError("Booking not found");
    if (["CANCELLED", "COMPLETED", "NO_SHOW"].includes(b.status)) throw new OpError("Room cannot be changed for this booking");
    const unit = await db.roomUnit.findUnique({ where: { id: unitId } });
    if (!unit || unit.roomTypeId !== b.roomTypeId) throw new OpError("Room unit must be of the same room type");
    if (unit.status === "MAINTENANCE") throw new OpError("That room is under maintenance");
    const s = await getSettings();
    const free = await freeUnits(b.roomTypeId, b.checkIn, b.checkOut, s.pendingHoldMinutes, b.id);
    if (!free.some((u) => u.id === unit.id)) throw new OpError(`Room ${unit.number} is not free for these dates`);
    await db.booking.update({ where: { id: b.id }, data: { roomUnitId: unit.id } });
  }, bookingId);
}

export async function updateBookingNotesAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/bookings");
  const bookingId = str(fd, "bookingId");
  await guarded(`/admin/bookings/${bookingId}`, async () => {
    await db.booking.update({ where: { id: bookingId }, data: { notes: str(fd, "notes") || null } });
  }, bookingId);
}

export async function createWalkInBookingAction(fd: FormData) {
  await requireAdmin();
  blockInDemo("/admin/bookings");
  const back = "/admin/bookings/new";
  let newId = "";
  try {
    const s = await getSettings();
    const roomTypeId = str(fd, "roomTypeId");
    const checkIn = parseDay(str(fd, "in"));
    const checkOut = parseDay(str(fd, "out"));
    const guests = Math.max(1, parseInt(str(fd, "guests")) || 1);
    const guestName = str(fd, "guestName");
    const guestEmail = str(fd, "guestEmail").toLowerCase();
    const guestPhone = str(fd, "guestPhone");
    if (!guestName) throw new OpError("Guest name is required");
    if (!/^\S+@\S+\.\S+$/.test(guestEmail)) throw new OpError("A valid guest email is required");
    if (!checkIn || !checkOut) throw new OpError("Select valid dates");
    const nights = nightsBetween(checkIn, checkOut);
    if (nights < 1) throw new OpError("Check-out must be after check-in");
    if (checkIn < todayUTC()) throw new OpError("Check-in cannot be in the past");
    const rt = await db.roomType.findUnique({ where: { id: roomTypeId } });
    if (!rt) throw new OpError("Select a room type");
    if (guests > rt.maxGuests) throw new OpError(`${rt.name} sleeps at most ${rt.maxGuests} guests`);
    const free = await freeUnits(rt.id, checkIn, checkOut, s.pendingHoldMinutes);
    if (free.length === 0) throw new OpError("No rooms of this type are available for those dates");
    const subtotal = rt.price * nights;
    const code = str(fd, "couponCode");
    const { coupon, error } = await findCoupon(code, subtotal);
    if (error) throw new OpError(error);
    const q = quote(rt.price, nights, coupon, s.taxPercent);
    const method = ["cash", "card", "bank"].includes(str(fd, "method")) ? str(fd, "method") : "cash";
    const pay = Math.min(q.total, round2(Number(str(fd, "initialPayment")) || 0));
    const user = await db.user.findUnique({ where: { email: guestEmail } });
    const unit = free.find((u) => u.status === "AVAILABLE") ?? free[0];

    let ref = makeRef();
    for (let i = 0; i < 5 && (await db.booking.findUnique({ where: { ref } })); i++) ref = makeRef();

    const b = await db.booking.create({
      data: {
        ref, userId: user?.id ?? null, roomTypeId: rt.id, roomUnitId: unit.id,
        guestName, guestEmail, guestPhone: guestPhone || null, checkIn, checkOut, nights, guests,
        subtotal: q.subtotal, discount: q.discount, tax: q.tax, total: q.total,
        paidAmount: pay > 0 ? pay : 0, currency: s.currency,
        paymentPlan: pay >= q.total ? "FULL" : "ADVANCE", status: "CONFIRMED",
        couponCode: coupon?.code ?? null, source: "WALKIN", notes: str(fd, "notes") || null,
      },
    });
    if (coupon) await db.coupon.update({ where: { code: coupon.code }, data: { used: { increment: 1 } } });
    if (pay > 0) {
      await db.transaction.create({
        data: { ref: trxRef(), bookingId: b.id, gateway: method, amount: pay, currency: s.currency, type: "PAYMENT", status: "SUCCESS", note: "Initial payment at front desk" },
      });
    }
    newId = b.id;
  } catch (e) {
    if (e instanceof OpError) fail(back, e.message);
    throw e;
  }
  revalidateAll();
  redirect(`/admin/bookings/${newId}`);
}
