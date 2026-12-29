import Image from "next/image";
import Link from "next/link";
import { MapPin, Navigation, Phone } from "lucide-react";
import PageHero from "@/components/PageHero";
import Reveal from "@/components/Reveal";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { parseList } from "@/lib/format";

export const metadata = { title: "About" };
export const dynamic = "force-dynamic";

const parseValues = (raw: string): { title: string; desc: string }[] => {
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) && v.length ? v : [];
  } catch {
    return [];
  }
};

export default async function About() {
  const [s, units, types, rooms] = await Promise.all([
    getSettings(),
    db.roomUnit.count(),
    db.roomType.count({ where: { isActive: true } }),
    db.roomType.findMany({ where: { isActive: true }, take: 3, orderBy: { sortOrder: "asc" } }),
  ]);
  const stats = [
    [String(units), "Rooms & suites"],
    [String(types), "Room categories"],
    ["24/7", "Front desk & room service"],
    [`${Math.round(s.advancePercent)}%`, "Advance to reserve"],
  ];
  const gallery = rooms.map((r) => parseList(r.images)[0]).filter(Boolean);
  const values = parseValues(s.aboutValues);
  const coordMatch = s.mapEmbed?.match(/q=([-\d.]+),([-\d.]+)/);
  const directionsUrl = coordMatch
    ? `https://www.google.com/maps/dir/?api=1&destination=${coordMatch[1]},${coordMatch[2]}`
    : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${s.hotelName}, ${s.address}, ${s.city}`)}`;

  return (
    <>
      <PageHero eyebrow="About us" title={<>A hotel built around <em className="text-brass">slow mornings</em></>} image={s.aboutImage} />

      <section className="px-5 py-14 sm:px-6 md:py-28">
        <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2 md:gap-16">
          <Reveal className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl sm:aspect-[4/5] sm:rounded-[2rem] sm:rounded-tl-[6rem]">
              <Image src={s.aboutImage} alt={s.hotelName} fill sizes="50vw" className="object-cover" />
            </div>
            {gallery[1] && (
              <div className="absolute -right-4 -bottom-8 hidden h-48 w-48 overflow-hidden rounded-full border-8 border-paper md:block">
                <Image src={gallery[1]} alt="" fill sizes="200px" className="object-cover" />
              </div>
            )}
          </Reveal>
          <Reveal delay={0.1}>
            <p className="eyebrow">Our story</p>
            <h2 className="mt-4 font-display text-5xl leading-[1.05]">{s.aboutTitle}</h2>
            <p className="mt-6 whitespace-pre-line leading-relaxed text-mute">{s.aboutText}</p>
            <Link href="/rooms" className="mt-8 inline-block rounded-full bg-forest px-8 py-3.5 font-bold text-white transition hover:bg-clay">Explore rooms</Link>
          </Reveal>
        </div>
      </section>

      <section className="bg-forest px-5 py-12 text-paper sm:px-6 sm:py-20">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 sm:gap-10 md:grid-cols-4">
          {stats.map(([n, l]) => (
            <Reveal key={l}>
              <p className="font-display text-4xl text-brass sm:text-6xl">{n}</p>
              <p className="mt-1 text-xs text-paper/70 sm:mt-2 sm:text-sm">{l}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="px-5 py-14 sm:px-6 md:py-28">
        <div className="mx-auto max-w-7xl">
          <Reveal>
            <p className="eyebrow">What we value</p>
            <h2 className="mt-4 font-display text-5xl md:text-6xl">How we run the place</h2>
          </Reveal>
          <div className="mt-14 grid gap-px overflow-hidden rounded-[2rem] bg-ink/15 md:grid-cols-3">
            {values.map((v, i) => (
              <Reveal key={v.title + i} delay={i * 0.08} className="bg-paper p-10">
                <p className="font-display text-6xl text-brass/50">0{i + 1}</p>
                <p className="mt-6 font-display text-3xl">{v.title}</p>
                <p className="mt-3 text-mute">{v.desc}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {gallery.length > 0 && (
        <section className="px-5 pb-14 sm:px-6 md:pb-28">
          <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 md:mx-auto md:grid md:max-w-7xl md:grid-cols-3 md:gap-5 md:overflow-visible md:px-0">
            {gallery.map((src, i) => (
              <Reveal key={src} delay={i * 0.1} className="relative aspect-[4/3] w-[80vw] shrink-0 snap-center overflow-hidden rounded-2xl md:aspect-[3/4] md:w-auto md:rounded-[2rem]">
                <Image src={src} alt="" fill sizes="(max-width:768px) 80vw, 33vw" className="object-cover" />
              </Reveal>
            ))}
          </div>
        </section>
      )}

      {/* HOTEL LOCATION & GOOGLE MAPS */}
      <section className="bg-sand px-5 py-14 sm:px-6 md:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-12 lg:grid-cols-12">
          <Reveal className="lg:col-span-5">
            <p className="eyebrow">Find us</p>
            <h2 className="mt-4 font-display text-5xl leading-[1.05]">Our location on the map</h2>
            <p className="mt-5 text-mute">
              Tap below to open turn-by-turn directions directly in Google Maps and reach {s.hotelName} effortlessly.
            </p>
            <div className="mt-8 space-y-4 text-sm">
              <p className="flex items-start gap-3">
                <MapPin size={18} className="mt-0.5 shrink-0 text-brass" />
                <span><b className="block text-ink">{s.city}</b><span className="text-mute">{s.address}</span></span>
              </p>
              <p className="flex items-center gap-3">
                <Phone size={18} className="shrink-0 text-brass" />
                <span className="text-mute">{s.phone}</span>
              </p>
            </div>
            <a
              href={directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-8 inline-flex items-center gap-2.5 rounded-full bg-forest px-8 py-4 text-sm font-bold text-white transition hover:bg-clay"
            >
              <Navigation size={16} /> Track &amp; Get Directions on Google Maps
            </a>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-7">
            <div className="h-[400px] overflow-hidden rounded-[2rem] border border-ink/10 bg-paper shadow-sm">
              <iframe
                title={`${s.hotelName} location`}
                src={s.mapEmbed || `https://maps.google.com/maps?q=${encodeURIComponent(s.address)}&z=15&output=embed`}
                className="h-full w-full border-0"
                loading="lazy"
              />
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
