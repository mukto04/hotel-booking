"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, CalendarCheck, CalendarRange, BedDouble, ShieldCheck, CreditCard, Receipt, Ticket,
  Users, MessageSquare, Settings, FileText, UserPlus, LayoutTemplate, Briefcase,
} from "lucide-react";

type NavItem = { href: string; label: string; icon: typeof LayoutDashboard; exact?: boolean; badge?: boolean };
const groups: { title: string; items: NavItem[] }[] = [
  {
    title: "Operations",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/admin/bookings", label: "Bookings", icon: CalendarCheck },
      { href: "/admin/bookings/new", label: "Walk-in booking", icon: UserPlus },
      { href: "/admin/calendar", label: "Calendar", icon: CalendarRange },
      { href: "/admin/rooms", label: "Rooms & inventory", icon: BedDouble },
    ],
  },
  {
    title: "Money",
    items: [
      { href: "/admin/transactions", label: "Transactions", icon: Receipt },
      { href: "/admin/policies", label: "Cancellation policy", icon: ShieldCheck },
      { href: "/admin/coupons", label: "Coupons", icon: Ticket },
      { href: "/admin/gateways", label: "Payment gateways", icon: CreditCard },
    ],
  },
  {
    title: "Guests & content",
    items: [
      { href: "/admin/guests", label: "Guests", icon: Users },
      { href: "/admin/staff", label: "Hotel staff", icon: Briefcase },
      { href: "/admin/messages", label: "Messages", icon: MessageSquare, badge: true },
      { href: "/admin/sections", label: "Section update", icon: LayoutTemplate },
      { href: "/admin/content", label: "Testimonials & FAQ", icon: FileText },
      { href: "/admin/settings", label: "Hotel settings", icon: Settings },
    ],
  },
];

export default function AdminNav({ unread }: { unread: number }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:block lg:space-y-5 lg:px-4 lg:pb-6">
      {groups.map((g) => (
        <div key={g.title} className="flex gap-1 lg:block">
          <p className="mb-2 hidden px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-paper/40 lg:block">{g.title}</p>
          {g.items.map((i) => {
            const active = i.exact ? path === i.href : path === i.href || (path.startsWith(i.href + "/") && i.href !== "/admin/bookings") || (i.href === "/admin/bookings" && path.startsWith("/admin/bookings") && path !== "/admin/bookings/new");
            return (
              <Link
                key={i.href}
                href={i.href}
                className={`flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active ? "bg-paper text-forest font-semibold" : "text-paper/75 hover:bg-white/10"}`}
              >
                <i.icon size={17} />
                <span className="whitespace-nowrap">{i.label}</span>
                {i.badge && unread > 0 && <span className="ml-auto rounded-full bg-clay px-2 text-[10px] font-bold text-white">{unread}</span>}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
