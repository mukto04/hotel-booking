import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import SetupForm from "@/components/SetupForm";

export const metadata = { title: "First-Time Setup" };
export const dynamic = "force-dynamic";

export default async function SetupPage() {
  if ((await db.user.count({ where: { role: "ADMIN" } })) > 0) redirect("/login");
  return (
    <div className="grid min-h-screen place-items-center bg-sand px-6 py-16">
      <div className="w-full max-w-lg rounded-[2rem] bg-paper p-8 shadow-xl md:p-12">
        <p className="eyebrow">White-label setup</p>
        <h1 className="mt-3 font-display text-4xl leading-tight">Launch your hotel</h1>
        <p className="mt-2 text-sm text-mute">
          Create your admin account and basic hotel details. You can customize everything else from the Admin Panel.
        </p>
        <SetupForm />
      </div>
    </div>
  );
}
