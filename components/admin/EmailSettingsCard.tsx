"use client";
import { useState } from "react";
import { ExternalLink, MailCheck, Server } from "lucide-react";

const inputCls =
  "w-full rounded-lg border border-ink/15 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-brass focus:ring-2 focus:ring-brass/20";
const labelCls = "mb-1.5 block text-xs font-bold uppercase tracking-wider text-mute";

export default function EmailSettingsCard({
  hotelName,
  smtpHost,
  smtpPort,
  smtpUser,
  hasPass,
  smtpFrom,
}: {
  hotelName: string;
  smtpHost: string;
  smtpPort: number | null;
  smtpUser: string;
  hasPass: boolean;
  smtpFrom: string;
}) {
  const initialMode: "reachead" | "smtp" = smtpHost && smtpHost !== "reachead" ? "smtp" : "reachead";
  const [mode, setMode] = useState<"reachead" | "smtp">(initialMode);

  return (
    <section className="rounded-2xl border border-ink/10 bg-white p-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl">Email delivery</h2>
          <p className="mt-0.5 text-sm text-mute">Used for OTP verification, booking confirmations, receipts, and cancellations.</p>
        </div>

        {/* Provider Switcher */}
        <div className="inline-flex rounded-full border border-ink/15 bg-sand/50 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode("reachead")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 transition ${
              mode === "reachead" ? "bg-forest text-white shadow-sm" : "text-ink/70 hover:text-ink"
            }`}
          >
            <MailCheck size={14} /> Reachead (Default)
          </button>
          <button
            type="button"
            onClick={() => setMode("smtp")}
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 transition ${
              mode === "smtp" ? "bg-forest text-white shadow-sm" : "text-ink/70 hover:text-ink"
            }`}
          >
            <Server size={14} /> Custom SMTP
          </button>
        </div>
      </div>

      <input type="hidden" name="mailProvider" value={mode} />

      {mode === "reachead" ? (
        <div className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <label className="block">
              <span className={labelCls}>Reachead API Key</span>
              <input
                name="reacheadApiKey"
                type="password"
                autoComplete="new-password"
                className={inputCls}
                placeholder={hasPass && initialMode === "reachead" ? "•••• saved (leave blank to keep)" : "Paste your Reachead Developer API Key"}
              />
            </label>
            <label className="block">
              <span className={labelCls}>From address (verified domain)</span>
              <input
                name="smtpFrom"
                defaultValue={smtpFrom}
                className={inputCls}
                placeholder={`${hotelName} <no-reply@yourdomain.com>`}
              />
            </label>
            <label className="block md:col-span-2">
              <span className={labelCls}>API Endpoint (optional)</span>
              <input
                name="reacheadEndpoint"
                defaultValue={initialMode === "reachead" && smtpUser ? smtpUser : "https://api.reachead.com/v1/emails"}
                className={inputCls}
                placeholder="https://api.reachead.com/v1/emails"
              />
            </label>
          </div>

          <div className="rounded-xl border border-brass/25 bg-sand/60 p-4 text-xs leading-relaxed text-ink/80">
            <div className="mb-1.5 flex items-center justify-between">
              <b className="text-forest">Quick Reachead Setup Guide</b>
              <a
                href="https://reachead.com/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 font-bold text-forest hover:underline"
              >
                Open reachead.com <ExternalLink size={12} />
              </a>
            </div>
            <ol className="list-decimal space-y-1 pl-4">
              <li>Create an account at <b>reachead.com</b> and open the Reachead Portal.</li>
              <li>Add your sending domain and verify the DNS records (SPF / DKIM).</li>
              <li>Generate a <b>Developer API Key</b>, paste it above with your verified From address, and click <b>Save settings</b>.</li>
            </ol>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-5 md:grid-cols-2">
            <label className="block">
              <span className={labelCls}>SMTP host</span>
              <input
                name="smtpHost"
                defaultValue={initialMode === "smtp" ? smtpHost : ""}
                className={inputCls}
                placeholder="smtp.gmail.com"
              />
            </label>
            <label className="block">
              <span className={labelCls}>SMTP port</span>
              <input name="smtpPort" type="number" defaultValue={smtpPort ?? 587} className={inputCls} placeholder="587" />
              <span className="mt-1 block text-xs text-mute">465 = SSL, 587 = STARTTLS</span>
            </label>
            <label className="block">
              <span className={labelCls}>SMTP user</span>
              <input
                name="smtpUser"
                defaultValue={initialMode === "smtp" ? smtpUser : ""}
                autoComplete="off"
                className={inputCls}
                placeholder="bookings@yourdomain.com"
              />
            </label>
            <label className="block">
              <span className={labelCls}>SMTP password</span>
              <input
                name="smtpPass"
                type="password"
                autoComplete="new-password"
                className={inputCls}
                placeholder={hasPass && initialMode === "smtp" ? "•••• saved (leave blank to keep)" : "App password / SMTP password"}
              />
            </label>
            <label className="block md:col-span-2">
              <span className={labelCls}>From address</span>
              <input name="smtpFrom" defaultValue={smtpFrom} className={inputCls} placeholder={`${hotelName} <bookings@yourdomain.com>`} />
            </label>
          </div>

          <div className="rounded-xl border border-ink/10 bg-sand/60 p-4 text-xs leading-relaxed text-ink/80">
            <b className="mb-1 block text-forest">Quick SMTP Setup Guide</b>
            <p>
              Works with Gmail (use a 16-digit <b>App Password</b> with <code>smtp.gmail.com:587</code>), Zoho Mail, Brevo, Mailgun, or cPanel Webmail.
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
