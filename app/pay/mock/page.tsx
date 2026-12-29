import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { money } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { ShieldCheck } from "lucide-react";

export default async function MockPay({ searchParams }: { searchParams: Promise<{ trx?: string }> }) {
  const { trx: ref } = await searchParams;
  const trx = ref ? await db.transaction.findUnique({ where: { ref }, include: { booking: true } }) : null;
  if (!trx || trx.status !== "PENDING") notFound();
  const s = await getSettings();
  return (
    <div className="grid min-h-screen place-items-center bg-sand px-6 py-24">
      <div className="w-full max-w-md rounded-[2rem] bg-paper p-10 text-center shadow-xl">
        <ShieldCheck className="mx-auto text-brass" size={40} />
        <p className="eyebrow mt-4">Demo checkout · {trx.gateway}</p>
        <p className="mt-4 font-display text-5xl">{money(trx.amount, trx.currency)}</p>
        <p className="mt-2 text-mute">{s.hotelName} · {trx.booking.ref}</p>
        <p className="mt-6 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
          Sandbox mode with no API keys entered. This simulates the gateway page. Add real keys in Admin → Payment Gateways.
        </p>
        <div className="mt-8 grid gap-3">
          <a href={`/api/payments/return?trx=${trx.ref}&mock=success`} className="rounded-full bg-forest py-3.5 font-bold text-white hover:bg-clay">Pay now (simulate success)</a>
          <a href={`/api/payments/return?trx=${trx.ref}&mock=fail`} className="rounded-full border border-ink/20 py-3.5 font-semibold">Fail payment</a>
        </div>
      </div>
    </div>
  );
}
