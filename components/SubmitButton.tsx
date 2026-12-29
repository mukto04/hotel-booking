"use client";
import { useFormStatus } from "react-dom";

export default function SubmitButton({
  children,
  className = "",
  pendingText = "Saving…",
  variant = "primary",
}: {
  children: React.ReactNode;
  className?: string;
  pendingText?: string;
  variant?: "primary" | "danger" | "ghost";
}) {
  const { pending } = useFormStatus();
  const v = {
    primary: "bg-forest text-white hover:bg-clay",
    danger: "bg-red-600 text-white hover:bg-red-700",
    ghost: "border border-ink/20 hover:border-forest",
  }[variant];
  return (
    <button type="submit" disabled={pending} className={`rounded-full px-6 py-2.5 text-sm font-bold transition disabled:opacity-60 ${v} ${className}`}>
      {pending ? pendingText : children}
    </button>
  );
}
