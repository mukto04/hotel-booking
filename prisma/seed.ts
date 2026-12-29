import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const img = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1400&q=80`;

const rooms = [
  { slug: "garden-standard", name: "Garden Standard", category: "Standard", price: 85, size: 28, maxGuests: 2, bed: "1 Queen bed", view: "Garden view", tag: "Best value", units: ["101", "102", "103", "104"], images: ["photo-1631049307264-da0ec9d70304", "photo-1578683010236-d716f9a3f461", "photo-1596394516093-501ba68a0ba6"], description: "A calm, light-filled room overlooking the tropical garden. Ideal for solo travellers and couples who want comfort without the extras." },
  { slug: "deluxe-king", name: "Deluxe King", category: "Deluxe", price: 140, size: 38, maxGuests: 2, bed: "1 King bed", view: "Pool view", tag: "Most booked", units: ["201", "202", "203", "204"], images: ["photo-1618773928121-c32242e63f39", "photo-1631049307264-da0ec9d70304", "photo-1578683010236-d716f9a3f461"], description: "Generous space, a king bed with premium linen and a work desk, steps away from the pool deck." },
  { slug: "ocean-deluxe", name: "Ocean Deluxe", category: "Deluxe", price: 175, size: 42, maxGuests: 3, bed: "1 King + sofa bed", view: "Sea view", tag: null, units: ["205", "206", "207"], images: ["photo-1582719478250-c89cae4dc85b", "photo-1618773928121-c32242e63f39", "photo-1596394516093-501ba68a0ba6"], description: "Wake up to the sea. A private balcony, a rain shower and a sofa bed that sleeps a third guest." },
  { slug: "family-retreat", name: "Family Retreat", category: "Family", price: 230, size: 62, maxGuests: 5, bed: "2 Queen beds", view: "Balcony", tag: "Kids stay free", units: ["301", "302", "303"], images: ["photo-1590490360182-c33d57733427", "photo-1582719478250-c89cae4dc85b", "photo-1578683010236-d716f9a3f461"], description: "Two bedrooms-in-one with space to spread out, a lounge corner and a balcony the whole family can enjoy." },
  { slug: "junior-suite", name: "Junior Suite", category: "Suite", price: 290, size: 70, maxGuests: 3, bed: "1 King bed", view: "Sea view", tag: null, units: ["401", "402"], images: ["photo-1611892440504-42a792e24d32", "photo-1584132967334-10e028bd69f7", "photo-1590490360182-c33d57733427"], description: "A separate living area, a soaking tub and sweeping sea views from every window." },
  { slug: "royal-suite", name: "Royal Aurelia Suite", category: "Suite", price: 480, size: 120, maxGuests: 4, bed: "1 King + lounge", view: "Panoramic sea", tag: "Signature", units: ["501"], images: ["photo-1584132967334-10e028bd69f7", "photo-1611892440504-42a792e24d32", "photo-1582719478250-c89cae4dc85b"], description: "Our signature suite: wraparound terrace, private dining, butler service and the best view in the house." },
];

const amenities = ["Free Wi-Fi", "Air conditioning", "Breakfast included", "Smart TV", "Mini bar", "Rain shower", "Safe", "Coffee & tea"];

async function main() {
  if ((await db.roomType.count()) > 0) {
    console.log("Database already seeded.");
    return;
  }
  await db.setting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });

  for (const [i, r] of rooms.entries()) {
    await db.roomType.create({
      data: {
        slug: r.slug, name: r.name, category: r.category, description: r.description, price: r.price, size: r.size,
        maxGuests: r.maxGuests, bed: r.bed, view: r.view, tag: r.tag, sortOrder: i,
        amenities: JSON.stringify(amenities), images: JSON.stringify(r.images.map(img)),
        units: { create: r.units.map((n) => ({ number: n, floor: n[0] })) },
      },
    });
  }

  await db.policy.createMany({
    data: [
      { label: "48+ hours before check-in", minHours: 48, refundPercent: 100 },
      { label: "12+ hours before check-in", minHours: 12, refundPercent: 50 },
      { label: "Less than 12 hours", minHours: 0, refundPercent: 0 },
    ],
  });
  // minHours 0 => matches everything remaining (also late cancellations); negative hours (after check-in time) are handled as 0%.

  const gws = ["stripe", "paypal", "razorpay", "paystack", "safepay", "sslcommerz", "manual"];
  for (const [i, id] of gws.entries()) {
    await db.gateway.create({ data: { id, sortOrder: i, isEnabled: ["stripe", "paypal", "manual"].includes(id), isSandbox: true } });
  }

  await db.coupon.create({ data: { code: "WELCOME10", type: "PERCENT", value: 10, minAmount: 0 } });

  await db.faq.createMany({
    data: [
      { question: "How does the advance payment work?", answer: "At checkout you choose either a 50% advance or full payment. With the advance option, the balance is collected at check-in or can be paid online from your dashboard any time before arrival.", sortOrder: 0 },
      { question: "What is the cancellation policy?", answer: "Cancel 48 hours or more before check-in for a full refund. Cancel 12 hours or more before check-in for a 50% refund. Inside 12 hours the booking is non-refundable. The exact refund is shown before you confirm.", sortOrder: 1 },
      { question: "Which payment methods do you accept?", answer: "International cards via Stripe, PayPal, plus local options such as Razorpay (India), Paystack (Nigeria), Safepay (Pakistan) and SSLCommerz (Bangladesh), depending on what the hotel has enabled.", sortOrder: 2 },
      { question: "What are the check-in and check-out times?", answer: "Check-in starts at 2:00 PM and check-out is at 12:00 PM. Early check-in and late check-out are available on request.", sortOrder: 3 },
      { question: "Can I modify my booking after confirming?", answer: "Contact us and we will help with date changes, subject to availability and rate differences.", sortOrder: 4 },
    ],
  });

  await db.testimonial.createMany({
    data: [
      { name: "Nadia Rahman", location: "Dhaka", text: "The sea-facing balcony at sunrise is something I'll remember for years. Check-in took two minutes and the staff knew our names by dinner.", stay: "Ocean Deluxe · 3 nights" },
      { name: "Daniel Okafor", location: "Lagos", text: "Booked with 50% advance, paid the rest at the desk. When our flight changed, cancelling the day before was painless and the refund landed fast.", stay: "Junior Suite · 4 nights" },
      { name: "Priya Menon", location: "Kochi", text: "Spotless rooms, a proper breakfast and a pool that's never crowded. Honest pricing, with no surprise charges on the bill.", stay: "Family Retreat · 5 nights" },
    ],
  });
  console.log("Seeded demo content.");
}

main().finally(() => db.$disconnect());
