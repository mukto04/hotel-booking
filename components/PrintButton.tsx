"use client";
import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-full bg-forest px-6 py-2.5 text-sm font-bold text-white hover:bg-clay print:hidden"
    >
      <Printer size={16} /> Print / Save PDF
    </button>
  );
}
