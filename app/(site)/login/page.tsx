import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "@/components/AuthForms";

export const metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const session = await getSession();
  if (session) redirect(session.role === "ADMIN" ? "/admin" : "/dashboard");
  const { next } = await searchParams;
  return (
    <section className="grid min-h-[85vh] place-items-center px-6 pt-32 pb-20">
      <div className="w-full max-w-md rounded-[2rem] border border-ink/10 bg-white p-8 shadow-sm md:p-10">
        <p className="eyebrow">Welcome back</p>
        <h1 className="mt-2 font-display text-4xl">Sign in</h1>
        <p className="mt-1 text-sm text-mute">Manage your bookings, payments, and invoices.</p>
        {process.env.NEXT_PUBLIC_DEMO_MODE === "true" && (
          <div className="mt-5 rounded-2xl border border-brass/30 bg-sand/70 p-4 text-xs">
            <p className="font-bold uppercase tracking-wider text-forest">Live Demo Accounts</p>
            <div className="mt-2 space-y-1 text-ink/80">
              <p><b>Admin:</b> <code className="font-mono">admin@vellora.demo</code> / <code className="font-mono">Admin@1234</code></p>
              <p><b>Guest:</b> <code className="font-mono">guest@vellora.demo</code> / <code className="font-mono">Guest@1234</code></p>
            </div>
          </div>
        )}
        <LoginForm next={next} />
      </div>
    </section>
  );
}
