"use client";
import { useActionState } from "react";
import { Send } from "lucide-react";
import { contactAction } from "@/lib/actions/auth";
import PremiumSelect from "./PremiumSelect";

const field = "w-full border-b border-ink/25 bg-transparent py-3 text-base outline-none transition placeholder:text-mute/60 focus:border-brass";

export default function ContactForm() {
  const [state, action, pending] = useActionState(contactAction, undefined);
  if (state?.ok)
    return (
      <div className="rounded-[2rem] bg-sand p-12 text-center">
        <p className="font-display text-4xl">Message sent ✓</p>
        <p className="mt-3 text-mute">{state.ok}</p>
      </div>
    );
  return (
    <form action={action} className="rounded-[2rem] bg-sand p-8 md:p-12">
      <div className="grid gap-8 md:grid-cols-2">
        <input name="name" required className={field} placeholder="Full name" />
        <input name="email" required type="email" className={field} placeholder="Email address" />
        <input name="phone" className={field} placeholder="Phone (optional)" />
        <PremiumSelect
          name="topic"
          variant="underline"
          defaultValue="Room booking"
          options={[
            { value: "Room booking", label: "Room booking" },
            { value: "Cancellation / refund", label: "Cancellation / refund" },
            { value: "Events & groups", label: "Events & groups" },
            { value: "Other", label: "Other" },
          ]}
        />
        <textarea name="body" required className={`${field} md:col-span-2`} rows={5} placeholder="How can we help?" />
      </div>
      {state?.error && <p className="mt-6 text-sm font-semibold text-clay">{state.error}</p>}
      <button disabled={pending} className="mt-10 inline-flex items-center gap-2 rounded-full bg-forest px-9 py-4 font-bold text-white transition hover:bg-clay disabled:opacity-60">
        {pending ? "Sending…" : "Send message"} <Send size={16} />
      </button>
    </form>
  );
}
