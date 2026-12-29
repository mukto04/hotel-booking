import Image from "next/image";
import { Award, BadgeCheck, CalendarX2, Quote, Waves, Wallet, Star } from "lucide-react";
import SearchBar from "@/components/SearchBar";
import RoomsSection from "@/components/RoomsSection";
import Faq from "@/components/Faq";
import Reveal from "@/components/Reveal";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { getCategories, getRoomCards } from "@/lib/rooms";
import { getT } from "@/lib/i18n-server";
import { parseList } from "@/lib/format";

export const dynamic = "force-dynamic";

const WHY_ICONS = [Wallet, CalendarX2, BadgeCheck, Award];
const parseWhy = (raw: string): { title: string; desc: string }[] => {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) && v.length ? v : [];
  } catch {
    return [];
  }
};

export default async function Home() {
  const [s, rooms, policies, testimonials, faqs, { lang, t }] = await Promise.all([
    getSettings(),
    getRoomCards(),
    db.policy.findMany({ where: { isActive: true }, orderBy: { minHours: "desc" } }),
    db.testimonial.findMany({ where: { isActive: true }, take: 3 }),
    db.faq.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    getT(),
  ]);
  const categories = getCategories(rooms);
  const advance = Math.round(s.advancePercent);
  const amenities = parseList(s.amenitiesList);
  const whyItems = parseWhy(s.whyItems);

  return (
    <>
      {/* HERO */}
      <section className="relative flex min-h-[100svh] items-center overflow-hidden bg-ink text-white">
        <Image src={s.heroImage} alt="" fill priority sizes="100vw" className="object-cover" />
        <div className="absolute inset-0 bg-ink/40" />
        <div className="absolute inset-0 bg-gradient-to-b from-ink/75 via-ink/40 to-ink/85" />
        <div className="relative mx-auto w-full max-w-7xl px-5 pt-24 pb-12 sm:px-6 sm:pt-28 sm:pb-16">
          <Reveal>
            <p className="eyebrow !text-white/80">{s.city}</p>
            <h1 className="mt-4 max-w-4xl font-display text-4xl leading-[1.02] sm:mt-5 sm:text-6xl md:text-8xl">{s.heroTitle}</h1>
            <p className="mt-4 max-w-xl text-base text-white/85 sm:mt-6 sm:text-lg">{s.heroSubtitle}</p>
          </Reveal>
          <Reveal delay={0.2} className="mt-8 sm:mt-12">
            <SearchBar categories={categories} lang={lang} />
          </Reveal>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-white/80 sm:mt-8 sm:gap-x-8 sm:text-sm">
            <span className="flex items-center gap-2"><Star size={16} className="fill-brass text-brass" /> {t.lovedByGuests}</span>
            <span>{t.bestRate}</span>
            <span>{t.noFees}</span>
          </div>
        </div>
      </section>

      {/* AMENITY MARQUEE */}
      <div className="overflow-hidden bg-forest py-3.5 text-paper sm:py-5">
        <div className="marquee flex w-max gap-7 whitespace-nowrap font-display text-lg italic sm:gap-12 sm:text-2xl">
          {[...amenities, ...amenities].map((a, i) => (
            <span key={i} className="flex items-center gap-7 sm:gap-12">{a} <span className="text-brass">✦</span></span>
          ))}
        </div>
      </div>

      <RoomsSection rooms={rooms.slice(0, 6)} categories={categories} currency={s.currency} />

      {/* BOOKING POLICY */}
      <section className="px-5 pb-16 sm:px-6 md:pb-28">
        <div className="grain relative mx-auto grid max-w-7xl gap-10 overflow-hidden rounded-[2rem] bg-forest p-7 text-paper sm:rounded-[2.5rem] sm:p-10 md:grid-cols-2 md:gap-12 md:p-16">
          <div>
            <p className="eyebrow">{t.bookConfidence}</p>
            <h2 className="mt-3 font-display text-3xl leading-[1.08] sm:mt-4 sm:text-5xl">{t.policyTitle}</h2>
            <p className="mt-6 max-w-md text-paper/70">Reserve with a {advance}% advance or pay in full. Our cancellation terms are simple and shown before you pay.</p>
            <div className="mt-8 grid grid-cols-2 gap-4">
              <div className="rounded-2xl border border-paper/20 p-5">
                <p className="font-display text-4xl text-brass">{advance}%</p>
                <p className="mt-1 text-sm text-paper/70">Advance, balance at check-in</p>
              </div>
              <div className="rounded-2xl border border-paper/20 p-5">
                <p className="font-display text-4xl text-brass">100%</p>
                <p className="mt-1 text-sm text-paper/70">Full payment, nothing left to do</p>
              </div>
            </div>
          </div>
          <ol className="relative space-y-8 border-l border-paper/25 pl-8">
            {policies.map((p) => (
              <li key={p.id} className="relative">
                <span className="absolute -left-[2.45rem] top-2 h-3 w-3 rounded-full bg-brass ring-4 ring-forest" />
                <p className="text-xs uppercase tracking-[0.2em] text-paper/60">{p.label}</p>
                <p className="font-display text-4xl">{p.refundPercent > 0 ? `${p.refundPercent}% refund` : "No refund"}</p>
                <p className="text-sm text-paper/60">{p.refundPercent === 100 ? "Full paid amount returned" : p.refundPercent > 0 ? "Part of the paid amount returned" : "The room is held for you"}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="px-5 pb-16 sm:px-6 md:pb-28">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <p className="eyebrow">{t.whyChooseUs}</p>
            <h2 className="mt-3 max-w-2xl font-display text-4xl leading-[1.05] sm:mt-4 sm:text-5xl md:text-6xl">{t.smallDetails1} <em className="text-moss">{t.smallDetails2}</em></h2>
          </Reveal>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-14 sm:gap-5 md:grid-cols-6 md:grid-rows-2">
            <Reveal className="relative col-span-2 min-h-[220px] overflow-hidden rounded-2xl sm:min-h-[320px] sm:rounded-[2rem] md:col-span-3 md:row-span-2">
              <Image
                src={s.whyImage || "https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=1400&q=80"}
                alt={s.whyHeading || "Hotel highlight"}
                fill
                sizes="(max-width:768px) 100vw, 50vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
              <div className="absolute right-5 bottom-5 left-5 text-white sm:right-8 sm:bottom-8 sm:left-8">
                <Waves className="text-brass" size={22} />
                <p className="mt-2 font-display text-2xl sm:mt-3 sm:text-4xl">{s.whyHeading || "Pool, beach & calm"}</p>
                <p className="mt-1 max-w-sm text-xs text-white/80 sm:mt-2 sm:text-base">{s.whySubheading || "Open from sunrise to midnight, never crowded."}</p>
              </div>
            </Reveal>
            {whyItems.map((item, i) => {
              const I = WHY_ICONS[i % WHY_ICONS.length];
              return (
                <Reveal key={item.title + i} delay={i * 0.08} className="rounded-2xl bg-sand p-4 sm:rounded-[2rem] sm:p-8 md:col-span-3">
                  <I className="text-brass" size={22} />
                  <p className="mt-3 font-display text-lg leading-snug sm:mt-5 sm:text-3xl">{item.title}</p>
                  <p className="mt-1.5 text-xs leading-relaxed text-mute sm:mt-2 sm:text-base">{item.desc}</p>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      {testimonials.length > 0 && (
        <section className="bg-sand px-5 py-16 sm:px-6 md:py-28">
          <div className="mx-auto max-w-7xl">
            <Reveal>
              <p className="eyebrow">{t.guestStories}</p>
              <h2 className="mt-3 font-display text-3xl sm:mt-4 sm:text-5xl md:text-6xl">{t.lovedEverywhere}</h2>
            </Reveal>
            <div className="no-scrollbar -mx-5 mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mt-14 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0">
              {testimonials.map((t, i) => (
                <Reveal key={t.id} delay={i * 0.1} className="w-[84vw] shrink-0 snap-center sm:w-[65vw] md:w-auto">
                  <figure className={`flex h-full flex-col rounded-2xl bg-paper p-6 sm:rounded-[2rem] sm:p-8 ${i === 1 ? "md:-translate-y-6" : ""}`}>
                    <Quote className="text-brass" size={26} />
                    <blockquote className="mt-4 flex-1 font-display text-lg leading-relaxed sm:mt-5 sm:text-xl">{t.text}</blockquote>
                    <figcaption className="mt-6 flex items-center gap-3 border-t border-ink/10 pt-4 sm:mt-8 sm:gap-4 sm:pt-5">
                      <span className="grid h-10 w-10 place-items-center rounded-full bg-forest font-display text-lg text-paper sm:h-12 sm:w-12 sm:text-xl">{t.name[0]}</span>
                      <span>
                        <b className="block text-sm sm:text-base">{t.name}, {t.location}</b>
                        <span className="text-xs text-mute sm:text-sm">{t.stay}</span>
                      </span>
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQ */}
      {faqs.length > 0 && (
        <section id="faq" className="scroll-mt-20 px-5 py-16 sm:px-6 md:py-28">
          <div className="mx-auto grid max-w-7xl gap-8 md:grid-cols-12 md:gap-14">
            <Reveal className="md:col-span-4">
              <p className="eyebrow">{t.faq}</p>
              <h2 className="mt-3 font-display text-3xl leading-[1.05] sm:mt-4 sm:text-5xl">{t.faqTitle}</h2>
              <p className="mt-3 text-sm text-mute sm:mt-5 sm:text-base">Can&apos;t find your answer? Write to {s.email}.</p>
            </Reveal>
            <div className="md:col-span-8"><Faq items={faqs} /></div>
          </div>
        </section>
      )}
    </>
  );
}
