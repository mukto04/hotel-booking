"use client";
import { useActionState } from "react";
import { setupAction } from "@/lib/actions/auth";
import PremiumSelect from "./PremiumSelect";

const input = "w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm outline-none focus:border-brass";
const label = "mb-1.5 block text-xs font-bold uppercase tracking-wider text-mute";

const CURRENCIES = ["USD", "EUR", "GBP", "INR", "BDT", "PKR", "NGN", "GHS", "KES", "ZAR", "AED", "SAR", "MYR", "SGD", "CAD", "AUD"];

export default function SetupForm() {
  const [state, action, pending] = useActionState(setupAction, undefined);
  return (
    <form action={action} className="mt-8 space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block sm:col-span-2">
          <span className={label}>Hotel Name</span>
          <input name="hotelName" required defaultValue="Aurelia" placeholder="e.g. Grand Horizon Hotel" className={input} />
        </label>
        <label className="block">
          <span className={label}>City / Location</span>
          <input name="city" defaultValue="Cox's Bazar, Bangladesh" placeholder="City, Country" className={input} />
        </label>
        <div className="block">
          <span className={label}>Default Currency</span>
          <PremiumSelect
            name="currency"
            defaultValue="USD"
            options={CURRENCIES.map((c) => ({ value: c, label: c }))}
          />
        </div>
      </div>

      <hr className="border-ink/10" />

      <div className="space-y-4">
        <label className="block">
          <span className={label}>Admin Full Name</span>
          <input name="name" required placeholder="Hotel Owner" className={input} />
        </label>
        <label className="block">
          <span className={label}>Admin Email</span>
          <input name="email" type="email" required placeholder="admin@yourhotel.com" className={input} />
        </label>
        <label className="block">
          <span className={label}>Admin Password (min 8 chars)</span>
          <input name="password" type="password" required minLength={8} placeholder="••••••••" className={input} />
        </label>
      </div>

      {state?.error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}

      <button disabled={pending} className="w-full rounded-full bg-forest py-3.5 text-sm font-bold text-white transition hover:bg-clay disabled:opacity-60">
        {pending ? "Setting up…" : "Complete setup & enter Admin"}
      </button>
    </form>
  );
}
