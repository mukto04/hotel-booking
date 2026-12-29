"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BedDouble, CalendarCheck, Home, PhoneCall, User } from "lucide-react";

export default function MobileBottomNav({ role }: { role?: string | null }) {
  const path = usePathname();
  const accountHref = role === "ADMIN" ? "/admin" : role ? "/dashboard" : "/login";

  const items = [
    { href: "/", label: "Home", icon: Home, match: (p: string) => p === "/" },
    { href: "/rooms", label: "Rooms", icon: BedDouble, match: (p: string) => p.startsWith("/rooms") || p.startsWith("/checkout") },
    {
      href: accountHref,
      label: role === "ADMIN" ? "Admin" : role ? "Stays" : "Sign in",
      icon: role ? CalendarCheck : User,
      match: (p: string) => p.startsWith("/dashboard") || p.startsWith("/login") || p.startsWith("/register"),
    },
    { href: "/contact", label: "Contact", icon: PhoneCall, match: (p: string) => p === "/contact" || p === "/about" },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-ink/10 bg-paper/95 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_30px_rgba(19,32,27,.08)] backdrop-blur-lg md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-4 gap-1">
        {items.map((item) => {
          const active = item.match(path);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl py-1.5 text-[11px] font-semibold transition active:scale-95 ${
                active ? "bg-forest text-white" : "text-ink/70 hover:text-ink"
              }`}
            >
              <item.icon size={19} className={active ? "text-brass" : ""} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
