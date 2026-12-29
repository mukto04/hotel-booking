import Link from "next/link";
import { Star } from "lucide-react";
import { db } from "@/lib/db";
import { Card, Empty, Field, inputCls, PageHeader, SubmitButton } from "@/components/admin-ui";
import Banner from "@/components/admin/Banner";
import ConfirmButton from "@/components/admin/ConfirmButton";
import { deleteFaqAction, deleteTestimonialAction, saveFaqAction, saveTestimonialAction } from "@/lib/actions/admin-config";

export default async function ContentPage({ searchParams }: { searchParams: Promise<{ tab?: string; saved?: string; error?: string }> }) {
  const sp = await searchParams;
  const tab = sp.tab === "faq" ? "faq" : "testimonials";
  const [testimonials, faqs] = await Promise.all([
    tab === "testimonials" ? db.testimonial.findMany() : Promise.resolve([]),
    tab === "faq" ? db.faq.findMany({ orderBy: { sortOrder: "asc" } }) : Promise.resolve([]),
  ]);
  const back = `/admin/content?tab=${tab}`;
  const tabCls = (on: boolean) => `rounded-full px-5 py-2 text-sm font-bold ${on ? "bg-forest text-white" : "bg-white text-ink/70 hover:text-forest"}`;

  return (
    <div className="max-w-4xl">
      <PageHeader title="Testimonials & FAQ" subtitle="Content shown on the public homepage and FAQ section." />
      <div className="mb-6 flex gap-2">
        <Link href="/admin/content?tab=testimonials" className={tabCls(tab === "testimonials")}>Testimonials</Link>
        <Link href="/admin/content?tab=faq" className={tabCls(tab === "faq")}>FAQ</Link>
      </div>
      <Banner saved={sp.saved} error={sp.error} />

      {tab === "testimonials" ? (
        <div className="space-y-5">
          <Card title="Add testimonial">
            <form action={saveTestimonialAction} className="grid gap-4 md:grid-cols-2">
              <input type="hidden" name="_back" value={back} />
              <Field label="Guest name"><input name="name" required className={inputCls} /></Field>
              <Field label="Location"><input name="location" className={inputCls} placeholder="London, UK" /></Field>
              <Field label="Stay"><input name="stay" className={inputCls} placeholder="Deluxe Sea View · 3 nights" /></Field>
              <Field label="Rating (1-5)"><input name="rating" type="number" min="1" max="5" defaultValue={5} className={inputCls} /></Field>
              <Field label="Review" className="md:col-span-2"><textarea name="text" rows={3} required className={inputCls} /></Field>
              <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="isActive" defaultChecked className="h-4 w-4 accent-[#1d3a2f]" /> Visible</label>
              <div className="text-right"><SubmitButton>Add</SubmitButton></div>
            </form>
          </Card>
          {testimonials.length === 0 && <Empty>No testimonials yet.</Empty>}
          {testimonials.map((t) => (
            <Card key={t.id}>
              <div className="mb-3 flex items-center gap-1 text-brass">
                {Array.from({ length: t.rating }).map((_, i) => <Star key={i} size={14} fill="currentColor" />)}
                {!t.isActive && <span className="ml-3 rounded-full bg-stone-100 px-2 py-0.5 text-[11px] font-bold uppercase text-stone-600">Hidden</span>}
              </div>
              <form action={saveTestimonialAction} className="grid gap-4 md:grid-cols-2">
                <input type="hidden" name="id" value={t.id} />
                <input type="hidden" name="_back" value={back} />
                <Field label="Guest name"><input name="name" required defaultValue={t.name} className={inputCls} /></Field>
                <Field label="Location"><input name="location" defaultValue={t.location} className={inputCls} /></Field>
                <Field label="Stay"><input name="stay" defaultValue={t.stay} className={inputCls} /></Field>
                <Field label="Rating (1-5)"><input name="rating" type="number" min="1" max="5" defaultValue={t.rating} className={inputCls} /></Field>
                <Field label="Review" className="md:col-span-2"><textarea name="text" rows={3} required defaultValue={t.text} className={inputCls} /></Field>
                <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="isActive" defaultChecked={t.isActive} className="h-4 w-4 accent-[#1d3a2f]" /> Visible</label>
                <div className="text-right"><SubmitButton variant="ghost">Save</SubmitButton></div>
              </form>
              <form action={deleteTestimonialAction} className="mt-2">
                <input type="hidden" name="id" value={t.id} />
                <input type="hidden" name="_back" value={back} />
                <ConfirmButton message="Delete this testimonial?">Delete</ConfirmButton>
              </form>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-5">
          <Card title="Add FAQ">
            <form action={saveFaqAction} className="grid gap-4 md:grid-cols-[1fr_8rem]">
              <input type="hidden" name="_back" value={back} />
              <Field label="Question"><input name="question" required className={inputCls} /></Field>
              <Field label="Order"><input name="sortOrder" type="number" defaultValue={faqs.length + 1} className={inputCls} /></Field>
              <Field label="Answer" className="md:col-span-2"><textarea name="answer" rows={3} required className={inputCls} /></Field>
              <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="isActive" defaultChecked className="h-4 w-4 accent-[#1d3a2f]" /> Visible</label>
              <div className="text-right"><SubmitButton>Add</SubmitButton></div>
            </form>
          </Card>
          {faqs.length === 0 && <Empty>No FAQs yet.</Empty>}
          {faqs.map((f) => (
            <Card key={f.id}>
              <form action={saveFaqAction} className="grid gap-4 md:grid-cols-[1fr_8rem]">
                <input type="hidden" name="id" value={f.id} />
                <input type="hidden" name="_back" value={back} />
                <Field label="Question"><input name="question" required defaultValue={f.question} className={inputCls} /></Field>
                <Field label="Order"><input name="sortOrder" type="number" defaultValue={f.sortOrder} className={inputCls} /></Field>
                <Field label="Answer" className="md:col-span-2"><textarea name="answer" rows={3} required defaultValue={f.answer} className={inputCls} /></Field>
                <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="isActive" defaultChecked={f.isActive} className="h-4 w-4 accent-[#1d3a2f]" /> Visible</label>
                <div className="text-right"><SubmitButton variant="ghost">Save</SubmitButton></div>
              </form>
              <form action={deleteFaqAction} className="mt-2">
                <input type="hidden" name="id" value={f.id} />
                <input type="hidden" name="_back" value={back} />
                <ConfirmButton message="Delete this FAQ?">Delete</ConfirmButton>
              </form>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
