import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { BadgeCheck, ShieldAlert } from "lucide-react";
import { PasswordForm, ProfileForm } from "@/components/ProfileForms";

export const dynamic = "force-dynamic";

export default async function GuestProfilePage() {
  const user = await requireUser("/dashboard/profile");
  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <div className="rounded-2xl border border-ink/10 bg-white p-7">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="font-display text-2xl">Personal information</h2>
          {user.emailVerified ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <BadgeCheck size={14} /> Verified
            </span>
          ) : (
            <Link href="/verify-email" className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800">
              <ShieldAlert size={14} /> Verify email
            </Link>
          )}
        </div>
        <ProfileForm name={user.name} email={user.email} phone={user.phone || ""} />
      </div>

      <div className="rounded-2xl border border-ink/10 bg-white p-7">
        <h2 className="mb-5 font-display text-2xl">Change password</h2>
        <PasswordForm />
      </div>
    </div>
  );
}
