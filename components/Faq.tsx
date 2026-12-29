"use client";
import { useState } from "react";
import { Plus } from "lucide-react";

export default function Faq({ items }: { items: { question: string; answer: string }[] }) {
  const [open, setOpen] = useState(0);
  return (
    <div className="divide-y divide-ink/15 border-y border-ink/15">
      {items.map((f, i) => (
        <div key={f.question}>
          <button onClick={() => setOpen(open === i ? -1 : i)} className="flex w-full items-center justify-between gap-4 py-4 text-left sm:gap-6 sm:py-6">
            <span className="font-display text-lg leading-snug sm:text-2xl md:text-[1.7rem]">{f.question}</span>
            <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full border border-ink/20 transition sm:h-10 sm:w-10 ${open === i ? "rotate-45 border-brass bg-brass text-white" : ""}`}>
              <Plus size={16} />
            </span>
          </button>
          <div className={`grid transition-all duration-500 ${open === i ? "grid-rows-[1fr] pb-4 sm:pb-6" : "grid-rows-[0fr]"}`}>
            <p className="overflow-hidden pr-6 text-sm leading-relaxed text-mute sm:pr-14 sm:text-base">{f.answer}</p>
          </div>
        </div>
      ))}
    </div>
  );
}
