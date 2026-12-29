import { db } from "./db";
import { getSettings } from "./settings";
import { refundFor } from "./booking-utils";
import { round2 } from "./format";
import { sendBookingEmail } from "./payments/service";

/**
 * Cancel a booking, apply the cancellation policy and queue a refund transaction.
 * `forcePercent` lets an admin override the policy (e.g. 100% goodwill refund).
 */
export async function performCancel(bookingId: string, reason: string, opts: { byAdmin?: boolean; forcePercent?: number } = {}) {
  const b = await db.booking.findUniqueOrThrow({ where: { id: bookingId } });
  if (["CANCELLED", "COMPLETED", "CHECKED_IN"].includes(b.status)) throw new Error("This booking can no longer be cancelled");
  const s = await getSettings();
  const policies = await db.policy.findMany();
  const calc = refundFor(b, policies, s.checkInTime);
  const percent = opts.forcePercent ?? calc.percent;
  const refund = round2((b.paidAmount * percent) / 100);

  await db.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: b.id },
      data: { status: "CANCELLED", cancelledAt: new Date(), cancelReason: reason || null, refundAmount: refund, roomUnitId: null },
    });
    // abandon any unfinished payment attempts
    await tx.transaction.updateMany({ where: { bookingId: b.id, type: "PAYMENT", status: "PENDING" }, data: { status: "FAILED", note: "Booking cancelled" } });
    if (refund > 0) {
      await tx.transaction.create({
        data: {
          ref: `RFD-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`,
          bookingId: b.id,
          gateway: "refund",
          amount: refund,
          currency: b.currency,
          type: "REFUND",
          status: "PENDING",
          note: `${percent}% refund (${opts.byAdmin ? "admin" : "policy"})`,
        },
      });
    }
  });
  await sendBookingEmail(b.id, "cancelled");
  return { refund, percent };
}
