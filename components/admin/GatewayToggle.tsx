"use client";
import { useState, useTransition } from "react";
import { toggleGatewayAction } from "@/lib/actions/admin-config";

export default function GatewayToggle({ id, initialEnabled }: { id: string; initialEnabled: boolean }) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();

  const onChange = (next: boolean) => {
    setEnabled(next);
    setErr("");
    start(async () => {
      const r = await toggleGatewayAction(id, next);
      if (r?.error) {
        setEnabled(!next);
        setErr(r.error);
      }
    });
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <input type="hidden" name="isEnabled" value={enabled ? "1" : ""} />
      <label className={`flex cursor-pointer items-center gap-2.5 text-sm font-bold ${pending ? "opacity-60" : ""}`}>
        <span className="relative inline-flex h-7 w-12 items-center">
          <input
            type="checkbox"
            checked={enabled}
            disabled={pending}
            onChange={(e) => onChange(e.target.checked)}
            className="peer sr-only"
          />
          <span className="absolute inset-0 rounded-full bg-ink/20 transition peer-checked:bg-forest" />
          <span className="absolute left-1 h-5 w-5 rounded-full bg-white transition peer-checked:translate-x-5" />
        </span>
        <span>{pending ? "Saving…" : enabled ? "Enabled" : "Disabled"}</span>
      </label>
      {err && <span className="text-xs font-medium text-red-600">{err}</span>}
    </div>
  );
}
