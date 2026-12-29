"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarCheck, LayoutDashboard, LogOut, Receipt, UserCircle2 } from "lucide-react";
import { logoutAction } from "@/lib/actions/auth";

const nav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/bookings", label: "My bookings", icon: CalendarCheck },
  { href: "/dashboard/transactions", label: "Payments", icon: Receipt },
  { href: "/dashboard/profile", label: "Profile", icon: UserCircle2 },
];

export default function DashboardNav() {
  const path = usePathname();
  return (
    <div className="flex flex-wrap items-center gap-2">
      {nav.map((n) => {
        const active = n.exact ? path === n.href : path === n.href || path.startsWith(n.href + "/");
        return (
          <Link
            key={n.href}
            href={n.href}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
              active
                ? "border-forest bg-forest text-white shadow-sm"
                : "border-ink/15 bg-white text-ink hover:border-forest"
            }`}
          >
            <n.icon size={15} /> {n.label}
          </Link>
        );
      })}
      <form action={logoutAction}>
        <button className="inline-flex items-center gap-2 rounded-full border border-ink/15 px-4 py-2 text-sm font-semibold text-mute transition hover:border-clay hover:text-clay">
          <LogOut size={15} /> Sign out
        </button>
      </form>
    </div>
  );
}
