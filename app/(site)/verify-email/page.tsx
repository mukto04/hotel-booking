import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import VerifyEmailForm from "@/components/VerifyEmailForm";

export const metadata = { title: "Verify Email" };
export const dynamic = "force-dynamic";

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const [user, s, { next }] = await Promise.all([requireUser("/verify-email"), getSettings(), searchParams]);
  if (user.emailVerified || user.role === "ADMIN") redirect(next || "/dashboard");
  const smtpReady = Boolean(s.smtpHost && s.smtpUser);

  return (
    <section className="grid min-h-[85vh] place-items-center px-6 pt-32 pb-20">
      <div className="w-full max-w-md rounded-[2rem] border border-ink/10 bg-white p-8 shadow-sm md:p-10">
        <p className="eyebrow">Email verification</p>
        <h1 className="mt-2 font-display text-4xl">Verify your email</h1>
        <p className="mt-2 text-sm text-mute">
          We sent a 6-digit code to <b className="text-ink">{user.email}</b>. Enter it below to activate your account.
        </p>

        {!smtpReady && user.otpCode && (
          <div className="mt-4 rounded-xl bg-amber-50 p-3.5 text-xs text-amber-900">
            <b>SMTP not configured yet (Demo mode):</b> Your OTP code is <span className="font-mono font-bold text-sm">{user.otpCode}</span>. Configure SMTP in Admin → Hotel Settings to send live emails.
          </div>
        )}

        <VerifyEmailForm next={next} />
      </div>
    </section>
  );
}
