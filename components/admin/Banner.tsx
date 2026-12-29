import { CheckCircle2, AlertTriangle } from "lucide-react";

/** Success / error banner driven by ?saved=... and ?error=... */
export default function Banner({ saved, error }: { saved?: string; error?: string }) {
  if (!saved && !error) return null;
  return (
    <div
      className={`mb-6 flex items-start gap-3 rounded-xl border px-4 py-3 text-sm font-semibold ${
        error ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"
      }`}
    >
      {error ? <AlertTriangle size={18} className="mt-0.5 shrink-0" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0" />}
      <span>{error || (saved === "1" ? "Saved successfully." : saved)}</span>
    </div>
  );
}
