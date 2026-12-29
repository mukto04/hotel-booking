import { db } from "./db";
import { round2 } from "./format";

/** Parse YYYY-MM-DD to a UTC-midnight Date (null if invalid). */
export function parseDay(s?: string | null): Date | null {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const d = new Date(`${s}T00:00:00.000Z`);
  return isNaN(d.getTime()) ? null : d;
}

export const toDayStr = (d: Date) => d.toISOString().slice(0, 10);
export const todayUTC = () => parseDay(new Date().toISOString().slice(0, 10))!;
export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86400000);
export const nightsBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 86400000);

/** Bookings that currently block inventory. Pending bookings only hold the room for `holdMinutes`. */
export function activeBookingFilter(holdMinutes: number) {
  const cutoff = new Date(Date.now() - holdMinutes * 60000);
  return {
    OR: [
      { status: { in: ["CONFIRMED", "CHECKED_IN"] } },
      { status: "PENDING", createdAt: { gt: cutoff } },
    ],
  };
}

/** Free room units of a type for [checkIn, checkOut). */
export async function freeUnits(roomTypeId: string, checkIn: Date, checkOut: Date, holdMinutes: number, ignoreBookingId?: string) {
  const units = await db.roomUnit.findMany({
    where: { roomTypeId, status: { not: "MAINTENANCE" } },
    orderBy: { number: "asc" },
  });
  const busy = await db.booking.findMany({
    where: {
      roomTypeId,
      roomUnitId: { not: null },
      checkIn: { lt: checkOut },
      checkOut: { gt: checkIn },
      ...(ignoreBookingId ? { id: { not: ignoreBookingId } } : {}),
      AND: [activeBookingFilter(holdMinutes)],
    },
    select: { roomUnitId: true },
  });
  const busyIds = new Set(busy.map((b) => b.roomUnitId));
  return units.filter((u) => !busyIds.has(u.id));
}

export type Coupon = { code: string; type: string; value: number; minAmount: number; maxUses: number | null; used: number; expiresAt: Date | null; isActive: boolean };

export async function findCoupon(code: string | null | undefined, subtotal: number) {
  if (!code) return { coupon: null, error: null as string | null };
  const c = await db.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
  if (!c || !c.isActive) return { coupon: null, error: "Invalid coupon code" };
  if (c.expiresAt && c.expiresAt < new Date()) return { coupon: null, error: "Coupon has expired" };
  if (c.maxUses != null && c.used >= c.maxUses) return { coupon: null, error: "Coupon usage limit reached" };
  if (subtotal < c.minAmount) return { coupon: null, error: `Minimum booking amount for this coupon is ${c.minAmount}` };
  return { coupon: c, error: null };
}

export function quote(pricePerNight: number, nights: number, coupon: Coupon | null, taxPercent: number) {
  const subtotal = round2(pricePerNight * nights);
  let discount = 0;
  if (coupon) discount = coupon.type === "PERCENT" ? (subtotal * coupon.value) / 100 : coupon.value;
  discount = round2(Math.min(discount, subtotal));
  const tax = round2(((subtotal - discount) * taxPercent) / 100);
  const total = round2(subtotal - discount + tax);
  return { subtotal, discount, tax, total };
}

export const advanceAmount = (total: number, advancePercent: number) => round2((total * advancePercent) / 100);

/** Check-in moment = check-in date + hotel check-in time (treated in server local time). */
export function checkInMoment(checkIn: Date, time: string) {
  const [h, m] = time.split(":").map(Number);
  return new Date(checkIn.getUTCFullYear(), checkIn.getUTCMonth(), checkIn.getUTCDate(), h || 0, m || 0);
}

export type PolicyRow = { label: string; minHours: number; refundPercent: number; isActive: boolean };

export function refundFor(
  booking: { checkIn: Date; paidAmount: number },
  policies: PolicyRow[],
  checkInTime: string,
  now = new Date(),
) {
  const hours = (checkInMoment(booking.checkIn, checkInTime).getTime() - now.getTime()) / 3600000;
  const rules = policies.filter((p) => p.isActive).sort((a, b) => b.minHours - a.minHours);
  const rule = rules.find((p) => hours >= p.minHours);
  const percent = rule?.refundPercent ?? 0;
  return { hours, percent, rule, amount: round2((booking.paidAmount * percent) / 100) };
}

export function makeRef() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 6; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return `HTL-${new Date().getFullYear()}-${s}`;
}
