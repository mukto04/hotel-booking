import { NextRequest, NextResponse } from "next/server";
import { settlePayment } from "@/lib/payments/service";

async function handle(req: NextRequest) {
  const q: Record<string, string> = {};
  req.nextUrl.searchParams.forEach((v, k) => (q[k] = v));
  if (req.method === "POST") {
    try {
      const fd = await req.formData();
      fd.forEach((v, k) => typeof v === "string" && (q[k] = v));
    } catch {}
  }
  const trx = q.trx;
  if (!trx) return NextResponse.redirect(new URL("/", req.url), 303);
  const r = await settlePayment(trx, q);
  const dest = r.bookingRef ? `/dashboard/bookings/${r.bookingRef}?${r.ok ? "paid=1" : "failed=1"}` : "/";
  return NextResponse.redirect(new URL(dest, req.url), 303);
}

export const GET = handle;
export const POST = handle;
