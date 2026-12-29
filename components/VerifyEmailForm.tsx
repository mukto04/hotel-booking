"use client";
import { useActionState } from "react";
import { resendOtpAction, verifyOtpAction } from "@/lib/actions/auth";

export default function VerifyEmailForm({ next }: { next?: string }) {
  const [state, verify, verifying] = useActionState(verifyOtpAction, undefined);
  const [resendState, resend, resending] = useActionState(resendOtpAction, undefined);

  return (
    <div className="mt-6 space-y-4">
      <form action={verify} className="space-y-4">
        {next && <input type="hidden" name="next" value={next} />}
        <label className="block">
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-mute">6-digit verification code</span>
          <input
            name="otp"
            required
            maxLength={6}
            inputMode="numeric"
            placeholder="123456"
            className="w-full rounded-xl border border-ink/15 bg-white px-4 py-3.5 text-center font-mono text-2xl font-bold tracking-[0.4em] outline-none focus:border-brass"
          />
        </label>
        {state?.error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
        <button disabled={verifying} className="w-full rounded-full bg-forest py-3.5 text-sm font-bold text-white transition hover:bg-clay disabled:opacity-60">
          {verifying ? "Verifying…" : "Verify email"}
        </button>
      </form>

      <form action={resend} className="text-center">
        <button disabled={resending} className="text-sm font-semibold text-forest hover:underline disabled:opacity-60">
          {resending ? "Sending…" : "Didn't receive a code? Resend OTP"}
        </button>
        {resendState?.ok && <p className="mt-2 text-xs text-emerald-700">{resendState.ok}</p>}
        {resendState?.error && <p className="mt-2 text-xs text-red-600">{resendState.error}</p>}
      </form>
    </div>
  );
}
