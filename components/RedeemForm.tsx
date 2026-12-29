"use client";
import { useState } from "react";
import { CheckCircle2, Download, KeyRound, Loader2, MessageCircle, ShieldCheck } from "lucide-react";

const WHATSAPP_URL = "https://wa.me/447882760266";
const input = "w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm outline-none transition focus:border-brass focus:ring-2 focus:ring-brass/20";
const label = "mb-1.5 block text-xs font-bold uppercase tracking-wider text-mute";

export default function RedeemForm() {
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ planName: string; code: string; downloadUrl: string; reDownload?: boolean } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, name, email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not verify code.");
      } else {
        setResult(data);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (result) {
    return (
      <div className="mt-6 space-y-5 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-700">
          <CheckCircle2 size={34} />
        </div>
        <div>
          <p className="eyebrow text-emerald-700">{result.reDownload ? "License Verified" : "Code Redeemed Successfully"}</p>
          <h2 className="mt-1 font-display text-3xl">{result.planName}</h2>
          <p className="mt-1 font-mono text-xs text-mute">License: {result.code}</p>
        </div>
        <div className="rounded-2xl bg-sand/70 p-4 text-left text-xs text-ink/80">
          <p className="font-bold text-forest">What&apos;s inside your download:</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4">
            <li>Complete Next.js 15 + Prisma white-label source code</li>
            <li>Built-in <code>/setup</code> first-time installation wizard</li>
            <li>Step-by-step <code>README.md</code> deployment guide (Local, VPS, Vercel)</li>
          </ul>
        </div>
        <a
          href={result.downloadUrl}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-forest py-4 text-sm font-bold text-white shadow-sm transition hover:bg-clay"
        >
          <Download size={18} /> Download Source Code (.zip)
        </a>
        <p className="text-xs text-mute">
          Need help deploying?{" "}
          <a href={WHATSAPP_URL} target="_blank" rel="noreferrer" className="font-bold text-forest underline">
            Chat with us on WhatsApp
          </a>
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="mt-7 space-y-4">
      <label className="block">
        <span className={label}>DealMirror Purchase Code</span>
        <div className="relative">
          <KeyRound size={16} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-brass" />
          <input
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="DM1-XXXX-XXXX-XXXX"
            className={`${input} pl-10 font-mono uppercase tracking-wider`}
          />
        </div>
      </label>

      <label className="block">
        <span className={label}>Full Name</span>
        <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Your full name" className={input} />
      </label>

      <label className="block">
        <span className={label}>Email Address</span>
        <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={input} />
        <span className="mt-1 block text-[11px] text-mute">Used to bind your license and allow future re-downloads.</span>
      </label>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-700">
          <p>{error}</p>
          <a
            href={WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-forest underline"
          >
            <MessageCircle size={14} /> Contact DealMirror Support on WhatsApp
          </a>
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex w-full items-center justify-center gap-2 rounded-full bg-forest py-3.5 text-sm font-bold text-white transition hover:bg-clay disabled:opacity-60"
      >
        {loading ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
        {loading ? "Verifying license…" : "Verify & Unlock Download"}
      </button>

      <div className="pt-2 text-center">
        <a
          href={WHATSAPP_URL}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-mute hover:text-forest"
        >
          <MessageCircle size={14} className="text-emerald-600" /> Need assistance? Contact WhatsApp Support
        </a>
      </div>
    </form>
  );
}
