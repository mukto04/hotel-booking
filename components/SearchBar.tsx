"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarDays, BedDouble, Users, Search } from "lucide-react";
import PremiumSelect from "./PremiumSelect";
import { getDict, type Lang } from "@/lib/i18n";

const iso = (d: Date) => d.toISOString().slice(0, 10);
const today = () => iso(new Date());
const tomorrow = () => iso(new Date(Date.now() + 86400000));

export default function SearchBar({
  categories,
  initial = {},
  target = "/rooms",
  lang = "en",
}: {
  categories: string[];
  initial?: { type?: string; guests?: string; in?: string; out?: string };
  target?: string;
  lang?: Lang;
}) {
  const router = useRouter();
  const t = getDict(lang);
  const [type, setType] = useState(initial.type || "All");
  const [guests, setGuests] = useState(String(Number(initial.guests) || 2));
  const [inDate, setIn] = useState(initial.in || today());
  const [outDate, setOut] = useState(initial.out || tomorrow());

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const p = new URLSearchParams();
    if (type !== "All") p.set("type", type);
    p.set("guests", guests);
    p.set("in", inDate);
    p.set("out", outDate);
    router.push(`${target}?${p.toString()}`);
  };

  const cell = "flex flex-1 items-center gap-3 px-4 py-3.5 md:px-5 md:py-3";
  const label = "block text-[10px] font-bold uppercase tracking-[0.18em] text-mute";
  const input = "w-full bg-transparent text-[14px] sm:text-[15px] font-semibold text-ink outline-none";

  return (
    <form
      onSubmit={submit}
      className="mx-auto grid w-full max-w-5xl grid-cols-2 divide-y divide-ink/10 rounded-3xl bg-paper text-ink shadow-[0_30px_80px_-20px_rgba(0,0,0,.55)] md:flex md:flex-row md:divide-x md:divide-y-0 md:rounded-full"
    >
      <div className={`${cell} border-r border-ink/10 md:border-r-0`}>
        <BedDouble size={19} className="shrink-0 text-brass" />
        <div className="w-full min-w-0">
          <span className={label}>{t.roomType}</span>
          <PremiumSelect
            variant="bare"
            value={type}
            onChange={setType}
            options={[{ value: "All", label: t.all }, ...categories.map((c) => ({ value: c, label: c }))]}
          />
        </div>
      </div>
      <div className={cell}>
        <Users size={19} className="shrink-0 text-brass" />
        <div className="w-full min-w-0">
          <span className={label}>{t.guests}</span>
          <PremiumSelect
            variant="bare"
            value={guests}
            onChange={setGuests}
            options={[1, 2, 3, 4, 5, 6].map((n) => ({
              value: String(n),
              label: `${n} ${n === 1 ? t.guest : t.guestsPlural}`,
            }))}
          />
        </div>
      </div>
      <label className={`${cell} border-r border-ink/10 md:border-r-0`}>
        <CalendarDays size={19} className="shrink-0 text-brass" />
        <span className="w-full min-w-0">
          <span className={label}>{t.checkIn}</span>
          <input
            type="date"
            min={today()}
            value={inDate}
            onChange={(e) => {
              setIn(e.target.value);
              if (outDate <= e.target.value) setOut(iso(new Date(new Date(e.target.value).getTime() + 86400000)));
            }}
            className={input}
          />
        </span>
      </label>
      <label className={cell}>
        <CalendarDays size={19} className="shrink-0 text-brass" />
        <span className="w-full min-w-0">
          <span className={label}>{t.checkOut}</span>
          <input type="date" min={inDate || today()} value={outDate} onChange={(e) => setOut(e.target.value)} className={input} />
        </span>
      </label>
      <button type="submit" className="col-span-2 flex shrink-0 items-center justify-center gap-2 rounded-b-3xl bg-forest px-9 py-4 text-sm font-bold text-white transition active:scale-[0.99] hover:bg-clay md:m-2 md:rounded-full">
        <Search size={18} /> {t.checkRooms}
      </button>
    </form>
  );
}
