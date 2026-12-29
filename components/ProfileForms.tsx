"use client";
import { useActionState } from "react";
import { changePasswordAction, updateProfileAction } from "@/lib/actions/auth";

const input = "w-full rounded-xl border border-ink/15 bg-white px-4 py-2.5 text-sm outline-none focus:border-brass";
const label = "mb-1.5 block text-xs font-bold uppercase tracking-wider text-mute";

export function ProfileForm({ name, email, phone }: { name: string; email: string; phone: string }) {
  const [state, action, pending] = useActionState(updateProfileAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={label}>Full name</span>
          <input name="name" required defaultValue={name} className={input} />
        </label>
        <label className="block">
          <span className={label}>Phone number</span>
          <input name="phone" defaultValue={phone} placeholder="+880…" className={input} />
        </label>
      </div>
      <label className="block">
        <span className={label}>Email address</span>
        <input disabled value={email} className={`${input} bg-sand/50 text-mute`} />
      </label>
      {state?.error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{state.ok}</p>}
      <button disabled={pending} className="rounded-full bg-forest px-7 py-2.5 text-sm font-bold text-white transition hover:bg-clay disabled:opacity-60">
        {pending ? "Saving…" : "Save profile"}
      </button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className={label}>Current password</span>
          <input name="currentPassword" type="password" required className={input} />
        </label>
        <label className="block">
          <span className={label}>New password (min 6 chars)</span>
          <input name="newPassword" type="password" required minLength={6} className={input} />
        </label>
      </div>
      {state?.error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      {state?.ok && <p className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{state.ok}</p>}
      <button disabled={pending} className="rounded-full border border-forest px-7 py-2.5 text-sm font-bold text-forest transition hover:bg-forest hover:text-white disabled:opacity-60">
        {pending ? "Updating…" : "Update password"}
      </button>
    </form>
  );
}
