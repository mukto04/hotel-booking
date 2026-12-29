"use client";
import Image from "next/image";
import { useActionState, useState } from "react";
import { Check, Tag } from "lucide-react";
import { createBookingAction, previewCouponAction } from "@/lib/actions/booking";
import { money } from "@/lib/format";
import PremiumSelect from "./PremiumSelect";

type Gw = { id: string; name: string; description: string; regions: string; sandbox: boolean; online: boolean; feePercent: number; feeFixed: number; instructions: string };

export default function CheckoutForm(p: {
  room: { slug: string; name: string; price: number; image: string; category: string };
  inDate: string;
  outDate: string;
  nights: number;
  guests: number;
  maxGuests: number;
  currency: string;
  taxPercent: number;
  advancePercent: number;
  checkInTime: string;
  checkOutTime: string;
  gateways: Gw[];
  policies: { label: string; refundPercent: number }[];
  phone: string;
  guestName: string;
}) {
  const [state, action, pending] = useActionState(createBookingAction, undefined);
  const [plan, setPlan] = useState<"ADVANCE" | "FULL">("ADVANCE");
  const [gateway, setGateway] = useState(p.gateways[0].id);
  const [guests, setGuests] = useState(p.guests);
  const [code, setCode] = useState("");
  const [applied, setApplied] = useState<{ type: string; value: number; code: string } | null>(null);
  const [couponMsg, setCouponMsg] = useState("");

  const subtotal = Math.round(p.room.price * p.nights * 100) / 100;
  let discount = applied ? (applied.type === "PERCENT" ? (subtotal * applied.value) / 100 : applied.value) : 0;
  discount = Math.min(discount, subtotal);
  const tax = Math.round(((subtotal - discount) * p.taxPercent)) / 100;
  const total = Math.round((subtotal - discount + tax) * 100) / 100;
  const advance = Math.round(total * p.advancePercent) / 100;
  const basePayNow = plan === "FULL" ? total : advance;
  const gw = p.gateways.find((g) => g.id === gateway)!;
  const gwFee = Math.round(((basePayNow * (gw.feePercent || 0)) / 100 + (gw.feeFixed || 0)) * 100) / 100;
  const payNow = Math.round((basePayNow + gwFee) * 100) / 100;
  const m = (n: number) => money(n, p.currency);

  const applyCoupon = async () => {
    if (!code.trim()) return;
    const r = await previewCouponAction(code, subtotal);
    if (r.ok) {
      setApplied({ type: r.type!, value: r.value!, code: code.trim().toUpperCase() });
      setCouponMsg("Coupon applied ✓");
    } else {
      setApplied(null);
      setCouponMsg(r.error || "Invalid coupon");
    }
  };

  const card = "rounded-2xl border border-ink/10 bg-white p-5 sm:rounded-[1.75rem] sm:p-7";

  return (
    <form action={action} className="contents">
      <input type="hidden" name="room" value={p.room.slug} />
      <input type="hidden" name="in" value={p.inDate} />
      <input type="hidden" name="out" value={p.outDate} />
      <input type="hidden" name="plan" value={plan} />
      <input type="hidden" name="gateway" value={gateway} />
      <input type="hidden" name="coupon" value={applied?.code || ""} />

      <div className="space-y-6">
        <div className={card}>
          <h2 className="font-display text-2xl">1 · Guest details</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="block text-sm"><span className="mb-1 block font-semibold">Name</span><input disabled value={p.guestName} className="w-full rounded-xl border border-ink/15 bg-sand/50 px-4 py-3" /></label>
            <label className="block text-sm"><span className="mb-1 block font-semibold">Phone</span><input name="phone" defaultValue={p.phone} placeholder="+880…" className="w-full rounded-xl border border-ink/15 px-4 py-3" /></label>
            <div className="block text-sm"><span className="mb-1 block font-semibold">Guests</span>
              <PremiumSelect
                name="guests"
                value={String(guests)}
                onChange={(v) => setGuests(Number(v))}
                options={Array.from({ length: p.maxGuests }, (_, i) => ({ value: String(i + 1), label: `${i + 1} ${i === 0 ? "guest" : "guests"}` }))}
              />
            </div>
            <label className="block text-sm sm:col-span-2"><span className="mb-1 block font-semibold">Special requests (optional)</span><textarea name="notes" rows={2} className="w-full rounded-xl border border-ink/15 px-4 py-3" /></label>
          </div>
        </div>

        <div className={card}>
          <h2 className="font-display text-2xl">2 · Payment option</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {([["ADVANCE", `${Math.round(p.advancePercent)}% advance`, advance, `Pay the rest (${m(total - advance)}) at check-in or online later`], ["FULL", "Full payment", total, "Pay everything now, nothing due on arrival"]] as const).map(([id, t, amt, d]) => (
              <button type="button" key={id} onClick={() => setPlan(id)} className={`rounded-2xl border-2 p-5 text-left transition ${plan === id ? "border-forest bg-forest/5" : "border-ink/10 hover:border-ink/30"}`}>
                <span className="flex items-center justify-between">
                  <b>{t}</b>
                  <span className={`grid h-6 w-6 place-items-center rounded-full border ${plan === id ? "border-forest bg-forest text-white" : "border-ink/30"}`}>{plan === id && <Check size={14} />}</span>
                </span>
                <span className="mt-2 block font-display text-3xl">{m(amt)}</span>
                <span className="mt-1 block text-sm text-mute">{d}</span>
              </button>
            ))}
          </div>
        </div>

        <div className={card}>
          <h2 className="font-display text-2xl">3 · Pay with</h2>
          <div className="mt-5 space-y-3">
            {p.gateways.map((g) => (
              <button type="button" key={g.id} onClick={() => setGateway(g.id)} className={`flex w-full items-center justify-between rounded-2xl border-2 p-4 text-left transition ${gateway === g.id ? "border-forest bg-forest/5" : "border-ink/10 hover:border-ink/30"}`}>
                <span>
                  <b>{g.name}</b>{" "}
                  {(g.feePercent > 0 || g.feeFixed > 0) && (
                    <span className="ml-1.5 rounded bg-sand px-1.5 py-0.5 text-[10px] font-bold text-forest">
                      Fee: {g.feePercent > 0 ? `${g.feePercent}%` : ""}{g.feePercent > 0 && g.feeFixed > 0 ? " + " : ""}{g.feeFixed > 0 ? m(g.feeFixed) : ""}
                    </span>
                  )}
                  {g.sandbox && g.online && <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">TEST MODE</span>}
                  <span className="block text-sm text-mute">{g.description}</span>
                </span>
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${gateway === g.id ? "border-forest bg-forest text-white" : "border-ink/30"}`}>{gateway === g.id && <Check size={14} />}</span>
              </button>
            ))}
          </div>
          {!gw.online && (
            <div className="mt-4 rounded-xl bg-sand p-4 text-sm">
              <b>Your room is reserved immediately.</b> Pay at the hotel or by bank transfer.
              {gw.instructions && <p className="mt-2 whitespace-pre-line text-mute">{gw.instructions}</p>}
            </div>
          )}
        </div>
      </div>

      {/* summary */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className={card}>
          <div className="flex gap-4">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl bg-sand">{p.room.image && <Image src={p.room.image} alt="" fill sizes="96px" className="object-cover" />}</div>
            <div>
              <p className="eyebrow">{p.room.category}</p>
              <p className="font-display text-2xl leading-tight">{p.room.name}</p>
              <p className="mt-1 text-sm text-mute">{p.inDate} → {p.outDate}</p>
              <p className="text-sm text-mute">{p.nights} {p.nights === 1 ? "night" : "nights"} · {guests} {guests === 1 ? "guest" : "guests"}</p>
            </div>
          </div>
          <p className="mt-4 text-xs text-mute">Check-in from {p.checkInTime} · Check-out by {p.checkOutTime}</p>

          <div className="mt-6 flex gap-2">
            <div className="relative flex-1">
              <Tag size={15} className="absolute top-1/2 left-3 -translate-y-1/2 text-mute" />
              <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="Coupon code" className="w-full rounded-xl border border-ink/15 py-2.5 pr-3 pl-9 text-sm uppercase" />
            </div>
            <button type="button" onClick={applyCoupon} className="rounded-xl border border-forest px-4 text-sm font-bold text-forest hover:bg-forest hover:text-white">Apply</button>
          </div>
          {couponMsg && <p className={`mt-2 text-xs ${applied ? "text-emerald-700" : "text-clay"}`}>{couponMsg}</p>}

          <dl className="mt-6 space-y-2 border-t border-ink/10 pt-5 text-sm">
            <div className="flex justify-between"><dt className="text-mute">{m(p.room.price)} × {p.nights}</dt><dd>{m(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd>−{m(discount)}</dd></div>}
            {tax > 0 && <div className="flex justify-between"><dt className="text-mute">Taxes ({p.taxPercent}%)</dt><dd>{m(tax)}</dd></div>}
            <div className="flex justify-between border-t border-ink/10 pt-3 text-base font-bold"><dt>Total</dt><dd>{m(total)}</dd></div>
            {gwFee > 0 && <div className="flex justify-between text-mute"><dt>Gateway fee ({gw.name})</dt><dd>{m(gwFee)}</dd></div>}
            <div className="flex justify-between rounded-xl bg-forest px-4 py-3 text-base font-bold text-white"><dt>Pay now</dt><dd>{m(payNow)}</dd></div>
            {basePayNow < total && <div className="flex justify-between text-mute"><dt>Due at check-in</dt><dd>{m(total - basePayNow)}</dd></div>}
          </dl>

          <div className="mt-6 rounded-xl bg-sand p-4 text-xs text-mute">
            <p className="mb-2 font-bold text-ink">Cancellation policy</p>
            {p.policies.map((x) => <p key={x.label} className="flex justify-between"><span>{x.label}</span><b>{x.refundPercent}%</b></p>)}
          </div>

          {state?.error && <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
          <button disabled={pending} className="mt-6 w-full rounded-full bg-brass py-4 font-bold text-white transition hover:bg-clay disabled:opacity-60">
            {pending ? "Processing…" : gw.online ? `Pay ${m(payNow)} securely` : "Confirm reservation"}
          </button>
          <p className="mt-3 text-center text-xs text-mute">By booking you agree to the cancellation policy above.</p>
        </div>
      </aside>
    </form>
  );
}
