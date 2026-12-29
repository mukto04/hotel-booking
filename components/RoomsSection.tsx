"use client";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import RoomCard, { type RoomCardData } from "./RoomCard";

export default function RoomsSection({ rooms, categories, currency }: { rooms: RoomCardData[]; categories: string[]; currency: string }) {
  const [cat, setCat] = useState("All");
  const list = rooms.filter((r) => cat === "All" || r.category === cat);

  return (
    <section id="rooms" className="scroll-mt-20 px-5 py-16 sm:px-6 md:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Rooms & suites</p>
            <h2 className="mt-3 max-w-xl font-display text-4xl leading-[1.05] sm:text-5xl md:mt-4 md:text-6xl">
              Find the room that <em className="text-moss">fits your stay</em>
            </h2>
          </div>
          <div className="no-scrollbar -mx-5 flex flex-nowrap gap-2 overflow-x-auto px-5 sm:mx-0 sm:flex-wrap sm:px-0">
            {["All", ...categories].map((t) => (
              <button
                key={t}
                onClick={() => setCat(t)}
                className={`shrink-0 rounded-full border px-5 py-2 text-sm font-semibold transition active:scale-95 ${cat === t ? "border-forest bg-forest text-white" : "border-ink/20 bg-white/70 hover:border-forest"}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <motion.div layout className="mt-10 grid gap-x-8 gap-y-10 sm:mt-14 sm:gap-y-14 md:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {list.map((r, i) => (
              <motion.div
                layout
                key={r.slug}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.45, delay: i * 0.04 }}
              >
                <RoomCard r={r} currency={currency} />
              </motion.div>
            ))}
          </AnimatePresence>
        </motion.div>

        <div className="mt-16 text-center">
          <Link href="/rooms" className="inline-block rounded-full border border-forest px-8 py-3.5 font-bold text-forest transition hover:bg-forest hover:text-white">
            View all rooms & check availability
          </Link>
        </div>
      </div>
    </section>
  );
}
