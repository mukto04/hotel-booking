import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { decryptJson } from "@/lib/crypto";
import { GATEWAYS, supportsCurrency } from "@/lib/payments/gateways";
import { Card, Field, inputCls, PageHeader, SubmitButton } from "@/components/admin-ui";
import Banner from "@/components/admin/Banner";
import GatewayToggle from "@/components/admin/GatewayToggle";
import { saveGatewayAction } from "@/lib/actions/admin-config";

const HINTS: Record<string, string> = {
  stripe: "Dashboard → Developers → API keys. Use the sk_test_… key for sandbox and sk_live_… for live.",
  paypal: "developer.paypal.com → Apps & Credentials. Create a REST app and copy Client ID and Secret (Sandbox/Live tabs).",
  razorpay: "Razorpay Dashboard → Account & Settings → API Keys. Generate test or live keys.",
  paystack: "Paystack Dashboard → Settings → API Keys & Webhooks. Copy the secret key (sk_test_… / sk_live_…).",
  safepay: "Safepay Dashboard → Developer settings. Copy the public key and secret key for sandbox or production.",
  sslcommerz: "Register at sslcommerz.com (sandbox: developer.sslcommerz.com). The store ID and password are emailed to you.",
  manual: "No keys needed. Guests reserve the booking and pay offline; you record the payment from the booking page.",
};

export default async function GatewaysPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const [s, rows] = await Promise.all([getSettings(), db.gateway.findMany()]);
  const byId = new Map(rows.map((r) => [r.id, r]));

  return (
    <div className="max-w-5xl">
      <PageHeader title="Payment gateways" subtitle={`Hotel currency: ${s.currency}. Enable the methods guests can use at checkout.`} />
      <Banner saved={sp.saved} error={sp.error} />
      <div className="space-y-6">
        {GATEWAYS.map((g) => {
          const row = byId.get(g.id);
          const creds = decryptJson(row?.credentials || "");
          const sandbox = row ? row.isSandbox : true;
          const ok = supportsCurrency(g, s.currency);
          const hasKeys = !g.online || g.fields.filter((f) => !f.textarea).every((f) => Boolean((creds[f.key] || "").trim()));
          return (
            <Card key={g.id}>
              <form action={saveGatewayAction}>
                <input type="hidden" name="id" value={g.id} />
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-2xl">{g.name}</h2>
                      <span className="rounded-full bg-sand px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-mute">{g.regions}</span>
                      {hasKeys ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-emerald-800">
                          {g.online ? `Connected ✓ (${sandbox ? "Sandbox" : "Live"})` : "Ready ✓"}
                        </span>
                      ) : sandbox ? (
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-800">
                          Demo Mode (No keys)
                        </span>
                      ) : (
                        <span className="rounded-full bg-red-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-red-700">
                          Keys Missing
                        </span>
                      )}
                      {!ok && (
                        <span className="rounded-full bg-amber-100 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-800">
                          Doesn’t support {s.currency}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-mute">{g.description}</p>
                    {!ok && g.currencies !== "*" && (
                      <p className="mt-1 text-xs text-amber-800">Supported: {g.currencies.join(", ")}. Guests won’t see this option unless your currency matches.</p>
                    )}
                  </div>
                  <GatewayToggle id={g.id} initialEnabled={row?.isEnabled ?? false} />
                </div>

                {g.online && (
                  <div className="mt-5 inline-flex rounded-full border border-ink/15 p-1 text-sm font-bold">
                    <label className="cursor-pointer">
                      <input type="radio" name="mode" value="sandbox" defaultChecked={sandbox} className="peer sr-only" />
                      <span className="block rounded-full px-4 py-1.5 peer-checked:bg-brass peer-checked:text-white">Sandbox</span>
                    </label>
                    <label className="cursor-pointer">
                      <input type="radio" name="mode" value="live" defaultChecked={!sandbox} className="peer sr-only" />
                      <span className="block rounded-full px-4 py-1.5 peer-checked:bg-forest peer-checked:text-white">Live</span>
                    </label>
                  </div>
                )}

                <div className="mt-5 grid gap-4 md:grid-cols-2">
                  {g.fields.map((f) => {
                    const saved = !!creds[f.key];
                    return (
                      <Field key={f.key} label={f.label} className={f.textarea ? "md:col-span-2" : ""}>
                        {f.textarea ? (
                          <textarea name={`cred_${f.key}`} rows={4} defaultValue={creds[f.key] || ""} className={inputCls} />
                        ) : f.secret ? (
                          <input
                            type="password"
                            name={`cred_${f.key}`}
                            autoComplete="new-password"
                            className={inputCls}
                            placeholder={saved ? "•••• saved (leave blank to keep)" : f.placeholder || ""}
                          />
                        ) : (
                          <input name={`cred_${f.key}`} defaultValue={creds[f.key] || ""} className={inputCls} placeholder={f.placeholder || ""} />
                        )}
                      </Field>
                    );
                  })}
                  <Field label="Gateway fee (%)" hint="Added to checkout total (0 = no fee)">
                    <input name="feePercent" type="number" step="0.01" min="0" max="50" defaultValue={row?.feePercent ?? 0} className={inputCls} />
                  </Field>
                  <Field label={`Fixed fee (${s.currency})`} hint="Flat charge per transaction (0 = none)">
                    <input name="feeFixed" type="number" step="0.01" min="0" defaultValue={row?.feeFixed ?? 0} className={inputCls} />
                  </Field>
                </div>

                <p className="mt-4 rounded-lg bg-sand/60 px-4 py-3 text-xs text-ink/70">
                  <b>Where to get keys:</b> {HINTS[g.id] || "See the provider dashboard."}
                  {g.online && <> <b>Sandbox</b> mode with empty keys uses the built-in demo checkout, so you can test the full flow without an account.</>}
                </p>
                <div className="mt-5 flex justify-end">
                  <SubmitButton>Save {g.name.split(" (")[0]}</SubmitButton>
                </div>
              </form>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
