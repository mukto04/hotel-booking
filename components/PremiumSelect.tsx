"use client";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export type SelectOption = { value: string; label: string; sub?: string };

export default function PremiumSelect({
  name,
  options,
  value,
  defaultValue,
  onChange,
  placeholder = "Select…",
  variant = "default",
  className = "",
}: {
  name?: string;
  options: SelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  variant?: "default" | "bare" | "underline";
  className?: string;
}) {
  const controlled = value !== undefined;
  const [internal, setInternal] = useState(defaultValue ?? options[0]?.value ?? "");
  const current = controlled ? value : internal;
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const selected = options.find((o) => o.value === current);

  const pick = (v: string) => {
    if (!controlled) setInternal(v);
    onChange?.(v);
    setOpen(false);
  };

  const triggerCls = {
    default:
      "flex w-full items-center justify-between gap-2 rounded-xl border border-ink/15 bg-white px-3.5 py-2.5 text-left text-sm font-medium text-ink shadow-[0_1px_2px_rgba(19,32,27,.04)] transition hover:border-forest/40 focus:border-brass focus:outline-none focus:ring-2 focus:ring-brass/20",
    bare:
      "flex w-full items-center justify-between gap-2 bg-transparent py-0.5 text-left text-[15px] font-semibold text-ink outline-none",
    underline:
      "flex w-full items-center justify-between gap-2 border-b border-ink/25 bg-transparent py-3 text-left text-base text-ink outline-none transition focus:border-brass",
  }[variant];

  return (
    <div ref={wrap} className={`relative ${className}`}>
      {name && <input type="hidden" name={name} value={current} />}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className={triggerCls}
      >
        <span className={`truncate ${selected ? "" : "text-mute"}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-mute transition-transform duration-200 ${open ? "rotate-180 text-brass" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute left-0 z-50 mt-2 max-h-64 min-w-full overflow-y-auto rounded-2xl border border-ink/10 bg-paper p-1.5 shadow-[0_20px_50px_-12px_rgba(19,32,27,.28)] ring-1 ring-black/5">
          {options.map((opt) => {
            const active = opt.value === current;
            return (
              <button
                type="button"
                key={opt.value + opt.label}
                onClick={() => pick(opt.value)}
                className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-sm transition ${
                  active ? "bg-forest text-white font-semibold" : "text-ink hover:bg-sand"
                }`}
              >
                <span className="truncate">
                  {opt.label}
                  {opt.sub && (
                    <span className={`ml-2 text-xs ${active ? "text-white/75" : "text-mute"}`}>{opt.sub}</span>
                  )}
                </span>
                {active && <Check size={14} className="shrink-0 text-brass" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
