import { headers } from "next/headers";
import { db } from "../db";
import { decryptJson } from "../crypto";
import { getSettings } from "../settings";
import { sendMail, mailLayout } from "../mail";
import { money, round2 } from "../format";
import { getGatewayDef, supportsCurrency, type GatewayCtx } from "./gateways";

export async function getOrigin() {
  if (process.env.NEXT_PUBLIC_APP_URL) return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "localhost:3000";
  const proto = h.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const newTrxRef = () => `TRX-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

/** Gateways a guest can choose at checkout (enabled + supports hotel currency). */
export async function availableGateways(currency: string) {
  const rows = await db.gateway.findMany({ where: { isEnabled: true }, orderBy: { sortOrder: "asc" } });
  return rows
    .map((r) => ({ row: r, def: getGatewayDef(r.id) }))
    .filter((x) => x.def && supportsCurrency(x.def, currency))
    .map((x) => ({
      id: x.def!.id,
      name: x.def!.name,
      description: x.def!.description,
      regions: x.def!.regions,
      sandbox: x.row.isSandbox,
      online: x.def!.online,
      feePercent: x.row.feePercent,
      feeFixed: x.row.feeFixed,
      instructions: x.def!.online ? "" : decryptJson(x.row.credentials).instructions || "",
    }));
}

/** Create a pending payment transaction and return where to send the guest. `amount` is the booking principal; gateway fee is added automatically. */
export async function startPayment(bookingId: string, gatewayId: string, amount: number): Promise<{ url: string; manual?: boolean }> {
  const booking = await db.booking.findUniqueOrThrow({ where: { id: bookingId } });
  const row = await db.gateway.findUnique({ where: { id: gatewayId } });
  const def = getGatewayDef(gatewayId);
  if (!row || !row.isEnabled || !def) throw new Error("Payment method unavailable");
  if (!supportsCurrency(def, booking.currency)) throw new Error(`${def.name} does not support ${booking.currency}`);
  if (booking.status === "CANCELLED") throw new Error("This booking has been cancelled");
  const remaining = round2(booking.total - booking.paidAmount);
  if (remaining <= 0) throw new Error("This booking is already fully paid");
  const principal = round2(Math.min(amount, remaining));
  if (principal <= 0) throw new Error("Nothing to pay");
  const fee = gatewayFee(principal, row.feePercent, row.feeFixed);
  const chargeAmount = round2(principal + fee);

  const trx = await db.transaction.create({
    data: { ref: newTrxRef(), bookingId, gateway: gatewayId, amount: chargeAmount, fee, currency: booking.currency, type: "PAYMENT", status: "PENDING" },
  });

  if (!def.online) return { url: `/dashboard/bookings/${booking.ref}?manual=1`, manual: true };

  const origin = await getOrigin();
  const creds = decryptJson(row.credentials);
  const hasKeys = def.fields.filter((f) => !f.textarea).every((f) => creds[f.key]);
  if (!hasKeys) {
    if (row.isSandbox) return { url: `/pay/mock?trx=${trx.ref}` };
    await db.transaction.update({ where: { id: trx.id }, data: { status: "FAILED", note: "Gateway keys missing" } });
    throw new Error(`${def.name} is not configured`);
  }

  const settings = await getSettings();
  const ctx: GatewayCtx = {
    trxRef: trx.ref,
    amount: chargeAmount,
    currency: booking.currency,
    returnUrl: `${origin}/api/payments/return?trx=${trx.ref}`,
    customer: { name: booking.guestName, email: booking.guestEmail, phone: booking.guestPhone },
    siteName: settings.hotelName,
    creds,
    sandbox: row.isSandbox,
    query: {},
  };
  try {
    const r = await def.create!(ctx);
    await db.transaction.update({ where: { id: trx.id }, data: { gatewayRef: r.gatewayRef } });
    return { url: r.url };
  } catch (e) {
    await db.transaction.update({ where: { id: trx.id }, data: { status: "FAILED", note: (e as Error).message.slice(0, 300) } });
    throw e;
  }
}

/** Verify a returned payment with the gateway and settle the booking. Idempotent. */
export async function settlePayment(trxRef: string, query: Record<string, string>) {
  const trx = await db.transaction.findUnique({ where: { ref: trxRef }, include: { booking: true } });
  if (!trx) return { ok: false, bookingRef: null as string | null };
  const bookingRef = trx.booking.ref;
  if (trx.status === "SUCCESS") return { ok: true, bookingRef };
  if (trx.status === "FAILED" || trx.type !== "PAYMENT") return { ok: false, bookingRef };

  const row = await db.gateway.findUnique({ where: { id: trx.gateway } });
  const def = getGatewayDef(trx.gateway);
  if (!row || !def) return { ok: false, bookingRef };
  const creds = decryptJson(row.credentials);
  const hasKeys = def.fields.filter((f) => !f.textarea).every((f) => creds[f.key]);

  let ok = false;
  let gatewayRef = trx.gatewayRef || undefined;
  try {
    if (!hasKeys) {
      // demo checkout, only valid for sandbox gateways
      ok = row.isSandbox && query.mock === "success";
    } else if (def.verify) {
      const r = await def.verify({
        trxRef: trx.ref,
        gatewayRef: trx.gatewayRef,
        amount: trx.amount,
        currency: trx.currency,
        returnUrl: "",
        customer: { name: "", email: "" },
        siteName: "",
        creds,
        sandbox: row.isSandbox,
        query,
      });
      ok = r.ok;
      gatewayRef = r.gatewayRef || gatewayRef;
    }
  } catch (e) {
    await db.transaction.update({ where: { id: trx.id }, data: { note: `verify error: ${(e as Error).message.slice(0, 200)}` } });
    return { ok: false, bookingRef };
  }

  if (!ok) {
    await db.transaction.update({ where: { id: trx.id }, data: { status: "FAILED", note: trx.note || "Payment not completed" } });
    return { ok: false, bookingRef };
  }
  await recordSuccess(trx.id, gatewayRef);
  return { ok: true, bookingRef };
}

export const gatewayFee = (amount: number, feePercent: number, feeFixed: number) =>
  round2((amount * (feePercent || 0)) / 100 + (feeFixed || 0));

/** Mark a payment transaction successful and update the booking (also used by admin for manual payments). */
export async function recordSuccess(trxId: string, gatewayRef?: string) {
  const trx = await db.transaction.findUniqueOrThrow({ where: { id: trxId }, include: { booking: true } });
  if (trx.status === "SUCCESS") return;
  const b = trx.booking;
  const principalPaid = round2(Math.max(0, trx.amount - (trx.fee || 0)));
  const paid = round2(Math.min(b.total, b.paidAmount + principalPaid));
  const claimed = await db.transaction.updateMany({
    where: { id: trxId, status: "PENDING" },
    data: { status: "SUCCESS", gatewayRef: gatewayRef ?? trx.gatewayRef },
  });
  if (claimed.count === 0) return;
  await db.booking.update({
    where: { id: b.id },
    data: { paidAmount: paid, status: b.status === "PENDING" ? "CONFIRMED" : b.status },
  });
  await sendBookingEmail(b.id, b.status === "PENDING" ? "confirmed" : "receipt", trx.amount);
}

export async function sendBookingEmail(bookingId: string, kind: "confirmed" | "cancelled" | "receipt", paidNow?: number) {
  const b = await db.booking.findUnique({ where: { id: bookingId }, include: { roomType: true } });
  if (!b) return;
  const s = await getSettings();
  const d = (x: Date) => x.toISOString().slice(0, 10);
  const due = Math.max(0, round2(b.total - b.paidAmount));
  const title = kind === "confirmed" ? "Booking Confirmed" : kind === "receipt" ? "Payment Received" : "Booking Cancelled";
  const body =
    kind === "confirmed"
      ? `<p style="margin-top:0">Hi <b>${b.guestName}</b>, your reservation is confirmed!</p>
         <table width="100%" cellpadding="8" cellspacing="0" style="border-collapse:collapse;margin:16px 0;font-size:14px;background:#f5efe4;border-radius:10px">
           <tr><td style="color:#6b7068">Reference</td><td align="right"><b>${b.ref}</b></td></tr>
           <tr><td style="color:#6b7068">Room</td><td align="right"><b>${b.roomType.name}</b></td></tr>
           <tr><td style="color:#6b7068">Dates</td><td align="right">${d(b.checkIn)} → ${d(b.checkOut)} (${b.nights} nights)</td></tr>
           <tr><td style="color:#6b7068">Total</td><td align="right"><b>${money(b.total, b.currency)}</b></td></tr>
           <tr><td style="color:#6b7068">Paid</td><td align="right" style="color:#1d3a2f"><b>${money(b.paidAmount, b.currency)}</b></td></tr>
           <tr><td style="color:#6b7068">Balance due</td><td align="right"><b>${money(due, b.currency)}</b></td></tr>
         </table>`
      : kind === "receipt"
        ? `<p style="margin-top:0">Hi <b>${b.guestName}</b>, we received your payment of <b>${money(paidNow ?? 0, b.currency)}</b> for booking <b>${b.ref}</b>.</p>
           <p>Total paid: <b>${money(b.paidAmount, b.currency)}</b> · Remaining balance: <b>${money(due, b.currency)}</b>.</p>`
        : `<p style="margin-top:0">Hi <b>${b.guestName}</b>, booking <b>${b.ref}</b> (${b.roomType.name}) has been cancelled.</p>
           <p>Refund amount: <b>${money(b.refundAmount, b.currency)}</b></p>`;
  await sendMail(
    b.guestEmail,
    `${title} · ${b.ref}`,
    mailLayout(title, body, s.hotelName, { primary: s.primaryColor, accent: s.accentColor }),
  );
}
