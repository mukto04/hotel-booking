import { db } from "@/lib/db";
import { Card, Empty, Field, inputCls, PageHeader, SubmitButton } from "@/components/admin-ui";
import Banner from "@/components/admin/Banner";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { deletePolicyAction, savePolicyAction, togglePolicyAction } from "@/lib/actions/admin-config";

function human(h: number) {
  if (h === 0) return "any time before check-in";
  if (h % 24 === 0) return `${h / 24} day${h === 24 ? "" : "s"}`;
  return `${h} hours`;
}

export default async function PoliciesPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const policies = await db.policy.findMany({ orderBy: { minHours: "desc" } });
  const active = policies.filter((p) => p.isActive);

  return (
    <div className="max-w-5xl">
      <PageHeader title="Cancellation policy" subtitle="Control how much guests get refunded depending on when they cancel." />
      <Banner saved={sp.saved} error={sp.error} />

      <Card title="How the rules are applied" className="mb-8">
        <ol className="space-y-2 text-sm text-ink/80">
          <li><b>1.</b> We compute the <b>hours before check-in</b> at the moment the guest cancels (using your check-in time).</li>
          <li><b>2.</b> Active tiers are checked from the <b>highest “minimum hours”</b> downward.</li>
          <li><b>3.</b> The first tier where <code className="rounded bg-sand px-1.5 py-0.5">hours before check-in ≥ minHours</code> wins, and the guest is refunded <b>that % of the amount paid</b>.</li>
          <li><b>4.</b> If no tier matches, the refund is <b>0%</b>.</li>
        </ol>
        <div className="mt-6 rounded-xl bg-sand/60 p-5">
          <p className="mb-4 text-xs font-bold uppercase tracking-wider text-mute">Timeline (left = earliest cancellation)</p>
          {active.length === 0 ? (
            <p className="text-sm text-mute">No active tiers — nothing is ever refunded.</p>
          ) : (
            <div className="flex items-stretch overflow-x-auto">
              {active.map((p, i) => (
                <div key={p.id} className="min-w-[9rem] flex-1">
                  <div className="relative h-3 rounded-full" style={{ background: `color-mix(in srgb, #1d3a2f ${p.refundPercent}%, #e7dcc5)`, marginRight: 3 }} />
                  <p className="mt-2 text-sm font-bold">{p.refundPercent}% refund</p>
                  <p className="text-xs text-mute">
                    {i === 0 ? `${human(p.minHours)} or more before` : `${human(p.minHours)} – ${human(active[i - 1].minHours)} before`}
                  </p>
                  <p className="text-xs text-mute">{p.label}</p>
                </div>
              ))}
              <div className="min-w-[9rem] flex-1">
                <div className="h-3 rounded-full bg-red-200" />
                <p className="mt-2 text-sm font-bold">0% refund</p>
                <p className="text-xs text-mute">Less than {human(active[active.length - 1].minHours)} before</p>
              </div>
            </div>
          )}
          <p className="mt-4 text-xs text-mute">→ Check-in</p>
        </div>
      </Card>

      <Card title="Refund tiers" className="mb-8">
        {policies.length === 0 ? (
          <Empty>No tiers yet. Add one below.</Empty>
        ) : (
          <div className="space-y-3">
            {policies.map((p) => (
              <div key={p.id} className={`rounded-xl border p-3 ${p.isActive ? "border-ink/10" : "border-dashed border-ink/20 opacity-60"}`}>
                <form action={savePolicyAction} className="grid items-end gap-3 md:grid-cols-[1fr_8rem_8rem_auto_auto]">
                  <input type="hidden" name="id" value={p.id} />
                  <Field label="Label"><input name="label" defaultValue={p.label} required className={inputCls} /></Field>
                  <Field label="Min hours"><input name="minHours" type="number" min="0" defaultValue={p.minHours} required className={inputCls} /></Field>
                  <Field label="Refund %"><input name="refundPercent" type="number" min="0" max="100" defaultValue={p.refundPercent} required className={inputCls} /></Field>
                  <label className="flex items-center gap-2 pb-2.5 text-sm font-semibold">
                    <input type="checkbox" name="isActive" defaultChecked={p.isActive} className="h-4 w-4 accent-[#1d3a2f]" /> Active
                  </label>
                  <SubmitButton variant="ghost" className="!px-4 !py-2 !text-xs">Save</SubmitButton>
                </form>
                <div className="mt-2 flex gap-3">
                  <form action={togglePolicyAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <button className="text-xs font-bold text-mute hover:text-forest">{p.isActive ? "Disable" : "Enable"}</button>
                  </form>
                  <form action={deletePolicyAction}>
                    <input type="hidden" name="id" value={p.id} />
                    <ConfirmButton message="Delete this tier?" className="text-xs font-bold text-red-600">Delete</ConfirmButton>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card title="Add a tier">
        <form action={savePolicyAction} className="grid items-end gap-3 md:grid-cols-[1fr_8rem_8rem_auto]">
          <Field label="Label"><input name="label" required className={inputCls} placeholder="Free cancellation" /></Field>
          <Field label="Min hours"><input name="minHours" type="number" min="0" required className={inputCls} placeholder="48" /></Field>
          <Field label="Refund %"><input name="refundPercent" type="number" min="0" max="100" required className={inputCls} placeholder="100" /></Field>
          <SubmitButton>Add tier</SubmitButton>
        </form>
      </Card>
    </div>
  );
}
