import { Mail, MailOpen } from "lucide-react";
import { db } from "@/lib/db";
import { fmtDateTime } from "@/lib/format";
import { Empty, PageHeader } from "@/components/admin-ui";
import Banner from "@/components/admin/Banner";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { deleteMessageAction, markMessageReadAction } from "@/lib/actions/admin-config";

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const messages = await db.message.findMany({ orderBy: { createdAt: "desc" } });
  const unread = messages.filter((m) => !m.isRead).length;
  return (
    <div className="max-w-4xl">
      <PageHeader title="Messages" subtitle={`${unread} unread of ${messages.length}`} />
      <Banner saved={sp.saved} error={sp.error} />
      {messages.length === 0 ? (
        <Empty>No messages yet. Contact-form submissions will appear here.</Empty>
      ) : (
        <div className="space-y-3">
          {messages.map((m) => (
            <details key={m.id} className={`group rounded-2xl border bg-white ${m.isRead ? "border-ink/10" : "border-brass/60 bg-[#fffaf0] shadow-sm"}`}>
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-3 p-4">
                {m.isRead ? <MailOpen size={18} className="text-mute" /> : <Mail size={18} className="text-brass" />}
                <span className={`${m.isRead ? "font-medium" : "font-bold"}`}>{m.name}</span>
                <span className="truncate text-sm text-mute">{m.topic || "General enquiry"} — {m.body.slice(0, 70)}{m.body.length > 70 ? "…" : ""}</span>
                <span className="ml-auto text-xs text-mute">{fmtDateTime(m.createdAt)}</span>
              </summary>
              <div className="border-t border-ink/10 p-5">
                <p className="mb-1 text-sm"><a href={`mailto:${m.email}`} className="font-semibold text-forest underline">{m.email}</a>{m.phone && <span className="text-mute"> · {m.phone}</span>}</p>
                <p className="whitespace-pre-wrap py-4 text-sm leading-relaxed">{m.body}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.topic || "Your enquiry"}`)}`}
                    className="rounded-full bg-forest px-5 py-2 text-sm font-bold text-white hover:bg-clay"
                  >
                    Reply by email
                  </a>
                  <form action={markMessageReadAction}>
                    <input type="hidden" name="id" value={m.id} />
                    <input type="hidden" name="read" value={m.isRead ? "false" : "true"} />
                    <button className="rounded-full border border-ink/20 px-4 py-2 text-sm font-bold hover:border-forest">
                      Mark as {m.isRead ? "unread" : "read"}
                    </button>
                  </form>
                  <form action={deleteMessageAction}>
                    <input type="hidden" name="id" value={m.id} />
                    <ConfirmButton message="Delete this message?" className="rounded-full border border-red-200 px-4 py-2 text-sm font-bold text-red-600 hover:bg-red-50">Delete</ConfirmButton>
                  </form>
                </div>
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
