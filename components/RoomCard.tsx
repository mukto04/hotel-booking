import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Eye, Maximize2, Users } from "lucide-react";
import { money } from "@/lib/format";

export type RoomCardData = {
  slug: string;
  name: string;
  category: string;
  price: number;
  size: number;
  maxGuests: number;
  view: string;
  tag: string | null;
  image: string;
};

export default function RoomCard({ r, currency, query = "", note }: { r: RoomCardData; currency: string; query?: string; note?: string }) {
  return (
    <Link href={`/rooms/${r.slug}${query}`} className="group block active:scale-[0.99] transition-transform">
      <div className="relative aspect-[16/11] overflow-hidden rounded-2xl bg-sand sm:aspect-[4/5] sm:rounded-[2rem] sm:rounded-tr-[5rem]">
        {r.image && (
          <Image src={r.image} alt={r.name} fill sizes="(max-width:768px) 100vw, 33vw" className="object-cover transition duration-[1200ms] group-hover:scale-105" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
        {r.tag && (
          <span className="absolute top-3.5 left-3.5 rounded-full bg-paper px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-forest sm:top-5 sm:left-5 sm:px-3 sm:text-[11px]">
            {r.tag}
          </span>
        )}
        <span className="absolute top-3.5 right-3.5 grid h-10 w-10 place-items-center rounded-full bg-brass text-white transition group-hover:rotate-45 group-hover:bg-clay sm:top-5 sm:right-5 sm:h-14 sm:w-14">
          <ArrowUpRight size={18} className="sm:h-6 sm:w-6" />
        </span>
        <div className="absolute inset-x-4 bottom-4 text-white sm:inset-x-6 sm:bottom-6">
          <p className="font-display text-2xl leading-none sm:text-3xl">{r.name}</p>
          {note && <p className="mt-1.5 inline-block rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] backdrop-blur sm:mt-2 sm:px-3 sm:py-1 sm:text-xs">{note}</p>}
        </div>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 sm:mt-5 sm:gap-3">
        <ul className="flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-mute sm:gap-x-5 sm:text-[13px]">
          <li className="flex items-center gap-1"><Users size={14} />{r.maxGuests}</li>
          <li className="flex items-center gap-1"><Maximize2 size={13} />{r.size} m²</li>
          {r.view && <li className="flex items-center gap-1"><Eye size={14} />{r.view}</li>}
        </ul>
        <p className="shrink-0 text-right">
          <span className="font-display text-2xl sm:text-3xl">{money(r.price, currency)}</span>
          <span className="text-[11px] text-mute sm:text-xs"> /night</span>
        </p>
      </div>
    </Link>
  );
}
