"use client";
import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";

async function upload(file: File): Promise<string> {
  const fd = new FormData();
  fd.append("file", file);
  const r = await fetch("/api/upload", { method: "POST", body: fd });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error || "Upload failed");
  return j.url;
}

/** Single image. Submits the URL in a hidden input called `name`. */
export function ImageField({
  name,
  defaultValue = "",
  label,
  recommendedSize,
}: {
  name: string;
  defaultValue?: string | null;
  label?: string;
  recommendedSize?: string;
}) {
  const [url, setUrl] = useState(defaultValue || "");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      {label && (
        <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-mute">{label}</span>
          {recommendedSize && (
            <span className="rounded-full bg-sand px-2.5 py-0.5 text-[11px] font-medium text-forest">
              Recommended: {recommendedSize}
            </span>
          )}
        </div>
      )}
      <input type="hidden" name={name} value={url} />
      <div className="flex items-center gap-3">
        <div className="grid h-20 w-28 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-ink/25 bg-sand/60">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {url ? <img src={url} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="text-mute" />}
        </div>
        <div className="flex-1 space-y-2">
          <input
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Paste image URL or upload"
            className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm"
          />
          <div className="flex items-center gap-3">
            <button type="button" onClick={() => ref.current?.click()} className="rounded-full border border-ink/20 px-4 py-1.5 text-xs font-bold hover:border-forest">
              {busy ? <Loader2 size={14} className="animate-spin" /> : "Upload"}
            </button>
            {err && <span className="text-xs text-red-600">{err}</span>}
          </div>
        </div>
        <input
          ref={ref}
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            setBusy(true);
            setErr("");
            try {
              setUrl(await upload(f));
            } catch (x) {
              setErr((x as Error).message);
            }
            setBusy(false);
          }}
        />
      </div>
    </div>
  );
}

/** Multiple images. Submits a JSON array string in hidden input `name`. */
export function ImageListField({
  name,
  defaultValue = [],
  label,
  recommendedSize = "1200 × 900 px (4:3) or 1200 × 1500 px (4:5), max 6MB",
}: {
  name: string;
  defaultValue?: string[];
  label?: string;
  recommendedSize?: string;
}) {
  const [list, setList] = useState<string[]>(defaultValue);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const ref = useRef<HTMLInputElement>(null);
  return (
    <div>
      {label && (
        <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-mute">{label}</span>
          {recommendedSize && (
            <span className="rounded-full bg-sand px-2.5 py-0.5 text-[11px] font-medium text-forest">
              Recommended: {recommendedSize}
            </span>
          )}
        </div>
      )}
      <input type="hidden" name={name} value={JSON.stringify(list)} />
      <div className="flex flex-wrap gap-3">
        {list.map((u, i) => (
          <div key={u + i} className="group relative h-24 w-32 overflow-hidden rounded-xl border border-ink/15">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={u} alt="" className="h-full w-full object-cover" />
            {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 text-[10px] text-white">Cover</span>}
            <button type="button" onClick={() => setList(list.filter((_, j) => j !== i))} className="absolute top-1 right-1 grid h-6 w-6 place-items-center rounded-full bg-black/70 text-white">
              <X size={12} />
            </button>
          </div>
        ))}
        <button type="button" onClick={() => ref.current?.click()} className="grid h-24 w-32 place-items-center rounded-xl border border-dashed border-ink/30 text-mute hover:border-forest hover:text-forest">
          {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />}
        </button>
      </div>
      <div className="mt-3 flex gap-2">
        <input
          placeholder="…or paste an image URL and press Enter"
          className="w-full rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              const v = e.currentTarget.value.trim();
              if (v) setList([...list, v]);
              e.currentTarget.value = "";
            }
          }}
        />
      </div>
      {err && <p className="mt-1 text-xs text-red-600">{err}</p>}
      <input
        ref={ref}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={async (e) => {
          const files = Array.from(e.target.files || []);
          if (!files.length) return;
          setBusy(true);
          setErr("");
          try {
            const urls: string[] = [];
            for (const f of files) urls.push(await upload(f));
            setList((l) => [...l, ...urls]);
          } catch (x) {
            setErr((x as Error).message);
          }
          setBusy(false);
          e.target.value = "";
        }}
      />
    </div>
  );
}
