import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const day = (offset: number) => {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + offset);
  return d;
};

async function main() {
  // 1. Update branding to Vellora
  await db.setting.upsert({
    where: { id: 1 },
    update: { hotelName: "Vellora", tagline: "Hotel & Residences", logo: "/brand/logo.png", email: "stay@vellora-hotel.com" },
    create: { id: 1, hotelName: "Vellora", tagline: "Hotel & Residences", logo: "/brand/logo.png", email: "stay@vellora-hotel.com" },
  });

  // 2. Demo Admin & Guest accounts
  await db.user.upsert({
    where: { email: "admin@vellora.demo" },
    update: { name: "Vellora Admin" },
    create: { name: "Vellora Admin", email: "admin@vellora.demo", phone: "+8801700000001", passwordHash: await bcrypt.hash("Admin@1234", 10), role: "ADMIN", emailVerified: new Date() },
  });
  const guest = await db.user.upsert({
    where: { email: "guest@vellora.demo" },
    update: {},
    create: { name: "Nadia Rahman", email: "guest@vellora.demo", phone: "+8801711223344", passwordHash: await bcrypt.hash("Guest@1234", 10), role: "GUEST", emailVerified: new Date() },
  });

  // 3. Extra demo coupon
  await db.coupon.upsert({
    where: { code: "SUMMER20" },
    update: {},
    create: { code: "SUMMER20", type: "PERCENT", value: 20, minAmount: 150, maxUses: 100 },
  });

  // 4. Sample bookings + transactions (skip if already seeded)
  if ((await db.booking.count()) === 0) {
    const rooms = await db.roomType.findMany({ include: { units: true }, orderBy: { sortOrder: "asc" } });
    if (rooms.length >= 4) {
      const demos = [
        { ref: "VEL-2026-1001", userId: guest.id, room: rooms[1], unit: rooms[1].units[0], name: guest.name, email: guest.email, inOff: 0, nights: 3, plan: "ADVANCE", status: "CHECKED_IN", paidRatio: 0.5, gw: "stripe" },
        { ref: "VEL-2026-1002", userId: guest.id, room: rooms[2], unit: rooms[2].units[0], name: guest.name, email: guest.email, inOff: 4, nights: 2, plan: "FULL", status: "CONFIRMED", paidRatio: 1, gw: "paypal" },
        { ref: "VEL-2026-1003", userId: null, room: rooms[3], unit: rooms[3].units[0], name: "Daniel Okafor", email: "daniel@lagos.ng", inOff: 1, nights: 4, plan: "ADVANCE", status: "CONFIRMED", paidRatio: 0.5, gw: "paystack" },
        { ref: "VEL-2026-1004", userId: null, room: rooms[0], unit: rooms[0].units[0], name: "Priya Menon", email: "priya@kochi.in", inOff: -6, nights: 3, plan: "FULL", status: "COMPLETED", paidRatio: 1, gw: "razorpay" },
        { ref: "VEL-2026-1005", userId: guest.id, room: rooms[4] || rooms[0], unit: null, name: guest.name, email: guest.email, inOff: 10, nights: 2, plan: "FULL", status: "CANCELLED", paidRatio: 1, gw: "stripe", refund: true },
      ];

      for (const d of demos) {
        const total = d.room.price * d.nights;
        const paid = Math.round(total * d.paidRatio * 100) / 100;
        const b = await db.booking.create({
          data: {
            ref: d.ref,
            userId: d.userId,
            roomTypeId: d.room.id,
            roomUnitId: d.unit?.id ?? null,
            guestName: d.name,
            guestEmail: d.email,
            checkIn: day(d.inOff),
            checkOut: day(d.inOff + d.nights),
            nights: d.nights,
            guests: 2,
            subtotal: total,
            total,
            paidAmount: paid,
            refundAmount: d.refund ? paid : 0,
            currency: "USD",
            paymentPlan: d.plan,
            status: d.status,
            cancelledAt: d.refund ? new Date() : null,
            cancelReason: d.refund ? "Flight rescheduled" : null,
          },
        });
        await db.transaction.create({
          data: { ref: `TRX-${d.ref}`, bookingId: b.id, gateway: d.gw, amount: paid, currency: "USD", type: "PAYMENT", status: "SUCCESS" },
        });
        if (d.refund) {
          await db.transaction.create({
            data: { ref: `RFD-${d.ref}`, bookingId: b.id, gateway: "refund", amount: paid, currency: "USD", type: "REFUND", status: "PENDING", note: "100% refund (policy)" },
          });
        }
      }
    }
  }

  // 5. Sample contact messages
  if ((await db.message.count()) === 0) {
    await db.message.createMany({
      data: [
        { name: "Arjun Sharma", email: "arjun@example.in", phone: "+91 98765 43210", topic: "Events & groups", body: "Hi, we are planning a 15-guest family retreat next month. Do you offer group rates?" },
        { name: "Fatima Noor", email: "fatima@example.pk", topic: "Room booking", body: "Is early check-in around 11 AM available for Ocean Deluxe?" },
      ],
    });
  }

  console.log("Live Demo data seeded for Vellora!");
}

main().finally(() => db.$disconnect());
