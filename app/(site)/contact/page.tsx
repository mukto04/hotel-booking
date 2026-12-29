import { Clock, Mail, MapPin, Phone } from "lucide-react";
import PageHero from "@/components/PageHero";
import Reveal from "@/components/Reveal";
import ContactForm from "@/components/ContactForm";
import { getSettings } from "@/lib/settings";

export const metadata = { title: "Contact" };
export const dynamic = "force-dynamic";

export default async function Contact() {
  const s = await getSettings();
  const info = [
    [MapPin, "Visit", s.address],
    [Phone, "Call", s.phone],
    [Mail, "Write", s.email],
    [Clock, "Front desk", `Open 24 hours · Check-in ${s.checkInTime} · Check-out ${s.checkOutTime}`],
  ] as const;

  return (
    <>
      <PageHero eyebrow="Contact" title={<>Let&apos;s plan your <em className="text-brass">stay</em></>} image={s.heroImage} />
      <section className="px-5 py-14 sm:px-6 md:py-28">
        <div className="mx-auto grid max-w-7xl gap-10 md:grid-cols-12 md:gap-16">
          <Reveal className="md:col-span-5">
            <p className="eyebrow">Get in touch</p>
            <h2 className="mt-3 font-display text-3xl leading-[1.05] sm:mt-4 sm:text-5xl">We usually reply within the hour</h2>
            <ul className="mt-10 space-y-7">
              {info.map(([Icon, t, d]) => (
                <li key={t} className="flex gap-5">
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-sand text-forest"><Icon size={20} /></span>
                  <span>
                    <b className="block font-display text-xl">{t}</b>
                    <span className="text-mute">{d}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={0.1} className="md:col-span-7"><ContactForm /></Reveal>
        </div>
      </section>
      {s.mapEmbed && (
        <section className="px-5 pb-14 sm:px-6 md:pb-28">
          <div className="mx-auto h-[280px] max-w-7xl overflow-hidden rounded-2xl sm:h-[420px] sm:rounded-[2rem]">
            <iframe title="Map" className="h-full w-full grayscale-[.4]" loading="lazy" src={s.mapEmbed} />
          </div>
        </section>
      )}
    </>
  );
}
