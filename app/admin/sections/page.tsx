import { getSettings } from "@/lib/settings";
import { Card, Field, inputCls, PageHeader, SubmitButton } from "@/components/admin-ui";
import { ImageField } from "@/components/ImageFields";
import Banner from "@/components/admin/Banner";
import LocationPicker from "@/components/admin/LocationPicker";
import { saveSectionsAction } from "@/lib/actions/admin-config";
import { parseList } from "@/lib/format";

export const dynamic = "force-dynamic";

type CardItem = { title: string; desc: string };
const parseCards = (raw: string, fallback: CardItem[]): CardItem[] => {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) && v.length ? v : fallback;
  } catch {
    return fallback;
  }
};

export default async function SectionsPage({ searchParams }: { searchParams: Promise<{ saved?: string; error?: string }> }) {
  const [s, sp] = await Promise.all([getSettings(), searchParams]);
  const amenities = parseList(s.amenitiesList).join("\n");
  const whyItems = parseCards(s.whyItems, [
    { title: "Honest pricing", desc: "No hidden fees. Taxes shown upfront at checkout." },
    { title: "Flexible cancellation", desc: "Up to 100% back, clearly calculated before you cancel." },
    { title: "Instant confirmation", desc: "Booking reference and invoice in your inbox in seconds." },
    { title: "Local & attentive", desc: "A team that lives here and knows the best table in town." },
  ]);
  const aboutValues = parseCards(s.aboutValues, [
    { title: "Warm, never stiff", desc: "Service that feels like a friend's home, with the polish of a proper hotel." },
    { title: "Rooted in place", desc: "Local food, local craft and local people on our team." },
    { title: "Transparent always", desc: "Clear rates, clear policies, no surprises at checkout." },
  ]);

  return (
    <div className="space-y-6 pb-20">
      <PageHeader title="Section update" subtitle="Edit every public website section — Hero, Amenities, Why Choose Us, About & Map." />
      <Banner saved={sp.saved} error={sp.error} />

      <form action={saveSectionsAction} className="space-y-6">
        <Card title="1 · Homepage Hero Banner">
          <div className="grid gap-4">
            <ImageField name="heroImage" defaultValue={s.heroImage} label="Hero background image" recommendedSize="1920 × 1080 px (16:9, JPG/WebP)" />
            <Field label="Hero headline"><input name="heroTitle" defaultValue={s.heroTitle} className={inputCls} /></Field>
            <Field label="Hero subtitle"><textarea name="heroSubtitle" rows={2} defaultValue={s.heroSubtitle} className={inputCls} /></Field>
          </div>
        </Card>

        <Card title="2 · Amenity Marquee Strip">
          <Field label="Amenities (one per line or comma separated)" hint="Scrolling strip below the Hero banner">
            <textarea name="amenitiesList" rows={4} defaultValue={amenities} className={inputCls} />
          </Field>
        </Card>

        <Card title="3 · Why Choose Us Section">
          <div className="space-y-5">
            <ImageField name="whyImage" defaultValue={s.whyImage} label="Featured highlight image" recommendedSize="1000 × 1250 px (4:5)" />
            <div className="grid gap-4 md:grid-cols-2">
              <Field label="Image overlay heading"><input name="whyHeading" defaultValue={s.whyHeading} className={inputCls} /></Field>
              <Field label="Image overlay subheading"><input name="whySubheading" defaultValue={s.whySubheading} className={inputCls} /></Field>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="rounded-xl border border-ink/10 bg-sand/40 p-4 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-brass">Feature Card #{i + 1}</p>
                  <Field label="Title"><input name={`why_title_${i}`} defaultValue={whyItems[i]?.title || ""} className={inputCls} /></Field>
                  <Field label="Description"><textarea name={`why_desc_${i}`} rows={2} defaultValue={whyItems[i]?.desc || ""} className={inputCls} /></Field>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card title="4 · About Page & Hotel Values">
          <div className="space-y-5">
            <ImageField name="aboutImage" defaultValue={s.aboutImage} label="About page hero & story image" recommendedSize="1000 × 1250 px (4:5)" />
            <Field label="Story heading"><input name="aboutTitle" defaultValue={s.aboutTitle} className={inputCls} /></Field>
            <Field label="Story text"><textarea name="aboutText" rows={4} defaultValue={s.aboutText} className={inputCls} /></Field>
            <div className="grid gap-4 md:grid-cols-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="rounded-xl border border-ink/10 bg-sand/40 p-4 space-y-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-brass">Value #0{i + 1}</p>
                  <Field label="Title"><input name={`val_title_${i}`} defaultValue={aboutValues[i]?.title || ""} className={inputCls} /></Field>
                  <Field label="Description"><textarea name={`val_desc_${i}`} rows={2} defaultValue={aboutValues[i]?.desc || ""} className={inputCls} /></Field>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card title="5 · Hotel Location & Google Maps">
          <LocationPicker defaultUrl={s.mapEmbed} />
        </Card>

        <div className="sticky bottom-4 z-10 flex items-center justify-between rounded-2xl border border-ink/10 bg-white/95 px-6 py-4 shadow-lg backdrop-blur">
          <p className="text-sm text-mute">Changes publish immediately to your live website.</p>
          <SubmitButton>Save all sections</SubmitButton>
        </div>
      </form>
    </div>
  );
}
