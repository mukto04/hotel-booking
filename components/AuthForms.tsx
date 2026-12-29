"use client";
import Link from "next/link";
import { useActionState } from "react";
import { loginAction, registerAction } from "@/lib/actions/auth";

const input = "w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-sm outline-none focus:border-brass";
const label = "mb-1.5 block text-xs font-bold uppercase tracking-wider text-mute";

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined);
  return (
    <form action={action} className="mt-8 space-y-5">
      {next && <input type="hidden" name="next" value={next} />}
      <label className="block">
        <span className={label}>Email</span>
        <input name="email" type="email" required placeholder="you@example.com" className={input} />
      </label>
      <label className="block">
        <span className={label}>Password</span>
        <input name="password" type="password" required placeholder="••••••••" className={input} />
      </label>
      {state?.error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className="w-full rounded-full bg-forest py-3.5 text-sm font-bold text-white transition hover:bg-clay disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
      <p className="text-center text-sm text-mute">
        New guest?{" "}
        <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="font-bold text-forest underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function RegisterForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(registerAction, undefined);
  return (
    <form action={action} className="mt-8 space-y-4">
      {next && <input type="hidden" name="next" value={next} />}
      <label className="block">
        <span className={label}>Full name</span>
        <input name="name" required placeholder="Your name" className={input} />
      </label>
      <label className="block">
        <span className={label}>Email</span>
        <input name="email" type="email" required placeholder="you@example.com" className={input} />
      </label>
      <label className="block">
        <span className={label}>Phone (optional)</span>
        <input name="phone" placeholder="+880…" className={input} />
      </label>
      <label className="block">
        <span className={label}>Password (min 6 chars)</span>
        <input name="password" type="password" required minLength={6} placeholder="••••••••" className={input} />
      </label>
      {state?.error && <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{state.error}</p>}
      <button disabled={pending} className="w-full rounded-full bg-forest py-3.5 text-sm font-bold text-white transition hover:bg-clay disabled:opacity-60">
        {pending ? "Creating account…" : "Create account"}
      </button>
      <p className="text-center text-sm text-mute">
        Already have an account?{" "}
        <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="font-bold text-forest underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
