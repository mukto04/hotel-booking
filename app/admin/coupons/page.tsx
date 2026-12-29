import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { money } from "@/lib/format";
import { Badge, Card, Empty, Field, inputCls, PageHeader, SubmitButton } from "@/components/admin-ui";
import Banner from "@/components/admin/Banner";
import PremiumSelect from "@/components/PremiumSelect";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { deleteCouponAction, saveCouponAction } from "@/lib/actions/admin-config";

function CouponFields({ c }: { c?: { code: string; type: string; value: number; minAmount: number; maxUses: number | null; expiresAt: Date | null; isActive: boolean } }) {
  return (
    <>
      <Field label="Code"><input name="code" required defaultValue={c?.code} className={`${inputCls} uppercase`} placeholder="WELCOME10" /></Field>
      <Field label="Type">
        <PremiumSelect
          name="type"
          defaultValue={c?.type ?? "PERCENT"}
          options={[
            { value: "PERCENT", label: "Percent %" },
            { value: "FLAT", label: "Flat amount" },
          ]}
        />
      </Field>
      <Field label="Value"><input name="value" type="number" step="0.01" min="0" required defaultValue={c?.value} className={inputCls} /></Field>
      <Field label="Min. order"><input name="minAmount" type="number" step="0.01" min="0" defaultValue={c?.minAmount ?? 0} className={inputCls} /></Field>
      <Field label="Max uses" hint="Blank = unlimited"><input name="maxUses" type="number" min="1" defaultValue={c?.maxUses ?? ""} className={inputCls} /></Field>
      <Field label="Expires"><input name="expiresAt" type="date" defaultValue={c?.expiresAt ? c.expiresAt.toISOString().slice(0, 10) : ""} className={inputCls} /></Field>
      <label className="flex items-center gap-2 pb-2.5 text-sm font-semibold">
        <input type="checkbox" name="isActive" defaultChecked={c ? c.isActive : true} className="h-4 w-4 accent-[#1d3a2f]" /> Active
      </label>
    </>
  );
}

export default async function CouponsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const [s, coupons] = await Promise.all([getSettings(), db.coupon.findMany({ orderBy: { code: "asc" } })]);
  const now = new Date();
  return (
    <div className="max-w-6xl">
      <PageHeader title="Coupons" subtitle="Discount codes guests can apply at checkout." />
      <Banner saved={sp.saved} error={sp.error} />

      <Card title="Create coupon" className="mb-8">
        <form action={saveCouponAction} className="grid items-end gap-4 md:grid-cols-4">
          <CouponFields />
          <SubmitButton>Create</SubmitButton>
        </form>
      </Card>

      {coupons.length === 0 ? (
        <Empty>No coupons yet.</Empty>
      ) : (
        <div className="space-y-3">
          {coupons.map((c) => {
            const expired = c.expiresAt && c.expiresAt < now;
            return (
              <Card key={c.id}>
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <span className="font-display text-2xl">{c.code}</span>
                  <span className="font-bold text-brass">{c.type === "PERCENT" ? `${c.value}% off` : `${money(c.value, s.currency)} off`}</span>
                  <Badge status={!c.isActive || expired ? "CANCELLED" : "CONFIRMED"}>{expired ? "Expired" : c.isActive ? "Active" : "Disabled"}</Badge>
                  <span className="text-xs text-mute">Used {c.used}{c.maxUses ? ` / ${c.maxUses}` : ""}</span>
                </div>
                <form action={saveCouponAction} className="grid items-end gap-4 md:grid-cols-4">
                  <input type="hidden" name="id" value={c.id} />
                  <CouponFields c={c} />
                  <SubmitButton variant="ghost">Save</SubmitButton>
                </form>
                <form action={deleteCouponAction} className="mt-3">
                  <input type="hidden" name="id" value={c.id} />
                  <ConfirmButton message={`Delete coupon ${c.code}?`}>Delete</ConfirmButton>
                </form>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
