"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Globe } from "lucide-react";
import { LANGUAGES, type Lang } from "@/lib/i18n";

export default function LanguageSwitcher({ current, light = false }: { current: Lang; light?: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const active = LANGUAGES.find((l) => l.code === current) || LANGUAGES[0];

  const select = (code: Lang) => {
    document.cookie = `lang=${code}; path=/; max-age=${60 * 60 * 24 * 365}; SameSite=Lax`;
    setOpen(false);
    router.refresh();
  };

  return (
    <div ref={wrap} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label="Change language"
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
          light
            ? "border-white/30 text-white hover:bg-white/10"
            : "border-ink/15 bg-white/80 text-ink hover:border-forest"
        }`}
      >
        <Globe size={14} className="text-brass" />
        <span>{active.short}</span>
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-40 overflow-hidden rounded-2xl border border-ink/10 bg-paper p-1.5 text-ink shadow-[0_20px_50px_-12px_rgba(19,32,27,.28)]">
          {LANGUAGES.map((l) => {
            const isCur = l.code === current;
            return (
              <button
                type="button"
                key={l.code}
                onClick={() => select(l.code)}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition ${
                  isCur ? "bg-forest font-semibold text-white" : "hover:bg-sand"
                }`}
              >
                <span>{l.name}</span>
                {isCur && <Check size={14} className="text-brass" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
