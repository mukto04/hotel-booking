import Link from "next/link";
import PremiumSelect from "@/components/PremiumSelect";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { money } from "@/lib/format";
import { toDayStr, todayUTC, addDays } from "@/lib/booking-utils";
import { createWalkInBookingAction } from "@/lib/actions/admin-ops";
import { PageHeader, Card, Field, inputCls, SubmitButton } from "@/components/admin-ui";

export const dynamic = "force-dynamic";

export default async function NewWalkIn({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const s = await getSettings();
  const types = await db.roomType.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" }, include: { _count: { select: { units: true } } } });
  const today = todayUTC();

  return (
    <div className="max-w-4xl">
      <PageHeader title="Walk-in booking" subtitle="Create a confirmed booking at the front desk" />
      {error && <p className="mb-6 rounded-lg bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">{error}</p>}
      <form action={createWalkInBookingAction} className="space-y-6">
        <Card title="Stay">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Room type" className="sm:col-span-2">
              <PremiumSelect
                name="roomTypeId"
                placeholder="Select a room type…"
                defaultValue={types[0]?.id ?? ""}
                options={types.map((t) => ({
                  value: t.id,
                  label: `${t.name} — ${money(t.price, s.currency)}/night`,
                  sub: `up to ${t.maxGuests} guests · ${t._count.units} rooms`,
                }))}
              />
            </Field>
            <Field label="Check-in"><input type="date" name="in" required min={toDayStr(today)} defaultValue={toDayStr(today)} className={inputCls} /></Field>
            <Field label="Check-out"><input type="date" name="out" required min={toDayStr(addDays(today, 1))} defaultValue={toDayStr(addDays(today, 1))} className={inputCls} /></Field>
            <Field label="Guests"><input type="number" name="guests" min={1} defaultValue={2} required className={inputCls} /></Field>
            <Field label="Coupon code" hint="Optional"><input name="couponCode" className={`${inputCls} uppercase`} /></Field>
          </div>
          <ul className="mt-5 grid gap-2 text-xs text-mute sm:grid-cols-2">
            {types.map((t) => <li key={t.id}><b className="text-ink">{t.name}</b> · {money(t.price, s.currency)}/night · sleeps {t.maxGuests} · {t.bed}</li>)}
          </ul>
        </Card>

        <Card title="Guest">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name"><input name="guestName" required className={inputCls} /></Field>
            <Field label="Email" hint="Linked to an existing account if one matches"><input type="email" name="guestEmail" required className={inputCls} /></Field>
            <Field label="Phone"><input name="guestPhone" className={inputCls} /></Field>
            <Field label="Notes"><input name="notes" className={inputCls} placeholder="Optional" /></Field>
          </div>
        </Card>

        <Card title="Initial payment">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={`Amount (${s.currency})`} hint="Leave 0 to collect later. Capped at the booking total."><input type="number" name="initialPayment" min={0} step="0.01" defaultValue={0} className={inputCls} /></Field>
            <Field label="Method">
              <PremiumSelect
                name="method"
                defaultValue="cash"
                options={[
                  { value: "cash", label: "Cash" },
                  { value: "card", label: "Card (POS)" },
                  { value: "bank", label: "Bank transfer" },
                ]}
              />
            </Field>
          </div>
        </Card>

        <div className="flex items-center gap-4">
          <SubmitButton pendingText="Creating…">Create booking</SubmitButton>
          <Link href="/admin/bookings" className="text-sm font-semibold text-mute">Cancel</Link>
        </div>
      </form>
    </div>
  );
}
