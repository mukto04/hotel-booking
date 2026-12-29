import { getSettings } from "@/lib/settings";
import { Card, Field, inputCls, PageHeader, SubmitButton } from "@/components/admin-ui";
import { ImageField } from "@/components/ImageFields";
import Banner from "@/components/admin/Banner";
import EmailSettingsCard from "@/components/admin/EmailSettingsCard";
import PremiumSelect from "@/components/PremiumSelect";
import { saveSettingsAction, sendTestEmailAction } from "@/lib/actions/admin-config";

const CURRENCIES = [
  "USD", "EUR", "GBP", "INR", "BDT", "PKR", "NGN", "GHS", "KES", "ZAR", "AED", "SAR", "MYR", "SGD", "CAD", "AUD", "JPY",
  "CHF", "CNY", "THB", "IDR", "LKR", "NPR", "EGP", "TRY", "BRL", "MXN",
];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const s = await getSettings();
  const currencies = CURRENCIES.includes(s.currency) ? CURRENCIES : [s.currency, ...CURRENCIES];

  return (
    <div className="max-w-4xl">
      <PageHeader title="Hotel settings" subtitle="Branding, booking rules, contact info and email (SMTP). Edit page sections in Section update." />
      <Banner saved={sp.saved} error={sp.error} />

      <form id="settings" action={saveSettingsAction} className="space-y-6 pb-4">
        <Card title="Branding">
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="Hotel name"><input name="hotelName" required defaultValue={s.hotelName} className={inputCls} /></Field>
            <Field label="Tagline"><input name="tagline" defaultValue={s.tagline} className={inputCls} /></Field>
            <Field label="Primary colour"><input name="primaryColor" type="color" defaultValue={s.primaryColor} className="h-11 w-full cursor-pointer rounded-lg border border-ink/15 bg-white p-1" /></Field>
            <Field label="Accent colour"><input name="accentColor" type="color" defaultValue={s.accentColor} className="h-11 w-full cursor-pointer rounded-lg border border-ink/15 bg-white p-1" /></Field>
            <div className="md:col-span-2"><ImageField name="logo" label="Logo (optional)" defaultValue={s.logo} recommendedSize="400 × 400 px (1:1 PNG/SVG)" /></div>
          </div>
        </Card>

        <Card title="Booking rules">
          <div className="grid gap-5 md:grid-cols-3">
            <Field label="Currency">
              <PremiumSelect
                name="currency"
                defaultValue={s.currency}
                options={currencies.map((c) => ({ value: c, label: c }))}
              />
            </Field>
            <Field label="Tax %"><input name="taxPercent" type="number" step="0.01" min="0" max="100" defaultValue={s.taxPercent} className={inputCls} /></Field>
            <Field label="Advance payment %" hint="1–100. 100 = full payment."><input name="advancePercent" type="number" step="1" min="1" max="100" defaultValue={s.advancePercent} className={inputCls} /></Field>
            <Field label="Check-in time"><input name="checkInTime" type="time" defaultValue={s.checkInTime} className={inputCls} /></Field>
            <Field label="Check-out time"><input name="checkOutTime" type="time" defaultValue={s.checkOutTime} className={inputCls} /></Field>
            <Field label="Pending hold (minutes)" hint="Unpaid bookings release the room after this."><input name="pendingHoldMinutes" type="number" min="5" defaultValue={s.pendingHoldMinutes} className={inputCls} /></Field>
          </div>
        </Card>

        <Card title="Contact & social">
          <div className="grid gap-5 md:grid-cols-2">
            <Field label="City / country"><input name="city" defaultValue={s.city} className={inputCls} /></Field>
            <Field label="Phone"><input name="phone" defaultValue={s.phone} className={inputCls} /></Field>
            <Field label="Address" className="md:col-span-2"><input name="address" defaultValue={s.address} className={inputCls} /></Field>
            <Field label="Public email"><input name="email" type="email" defaultValue={s.email} className={inputCls} /></Field>
            <Field label="Facebook URL"><input name="facebook" defaultValue={s.facebook ?? ""} className={inputCls} /></Field>
            <Field label="Instagram URL"><input name="instagram" defaultValue={s.instagram ?? ""} className={inputCls} /></Field>
            <Field label="X / Twitter URL"><input name="twitter" defaultValue={s.twitter ?? ""} className={inputCls} /></Field>
          </div>
        </Card>

        <EmailSettingsCard
          hotelName={s.hotelName}
          smtpHost={s.smtpHost ?? ""}
          smtpPort={s.smtpPort}
          smtpUser={s.smtpUser ?? ""}
          hasPass={Boolean(s.smtpPass)}
          smtpFrom={s.smtpFrom ?? ""}
        />

        <div className="sticky bottom-4 z-10 flex items-center justify-between gap-4 rounded-2xl border border-ink/10 bg-white/95 px-5 py-3 shadow-lg backdrop-blur">
          <p className="text-sm text-mute">Changes go live on the public site immediately.</p>
          <SubmitButton>Save settings</SubmitButton>
        </div>
      </form>

      <Card title="Send a test email" className="mt-6">
        <form action={sendTestEmailAction} className="flex flex-wrap items-end gap-4">
          <Field label="Send to" className="min-w-64 flex-1"><input name="to" type="email" required className={inputCls} placeholder="you@example.com" /></Field>
          <SubmitButton variant="ghost" pendingText="Sending…">Send test</SubmitButton>
        </form>
        <p className="mt-3 text-xs text-mute">Save your SMTP settings first — the test uses the saved values.</p>
      </Card>
    </div>
  );
}
