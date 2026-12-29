import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { RegisterForm } from "@/components/AuthForms";

export const metadata = { title: "Create account" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const session = await getSession();
  if (session) redirect(session.role === "ADMIN" ? "/admin" : "/dashboard");
  const { next } = await searchParams;
  return (
    <section className="grid min-h-[85vh] place-items-center px-6 pt-32 pb-20">
      <div className="w-full max-w-md rounded-[2rem] border border-ink/10 bg-white p-8 shadow-sm md:p-10">
        <p className="eyebrow">Guest account</p>
        <h1 className="mt-2 font-display text-4xl">Create account</h1>
        <p className="mt-1 text-sm text-mute">Book faster and track your stays anytime.</p>
        <RegisterForm next={next} />
      </div>
    </section>
  );
}
