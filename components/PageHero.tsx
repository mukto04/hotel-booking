import Image from "next/image";
import Reveal from "./Reveal";

export default function PageHero({ eyebrow, title, image }: { eyebrow: string; title: React.ReactNode; image: string }) {
  return (
    <section className="relative flex min-h-[42vh] items-center justify-center overflow-hidden bg-ink text-center text-white sm:min-h-[56vh]">
      <Image src={image} alt="" fill priority sizes="100vw" className="object-cover opacity-65" />
      <div className="absolute inset-0 bg-gradient-to-b from-ink/70 via-ink/45 to-ink/80" />
      <div className="relative mx-auto w-full max-w-4xl px-5 pt-24 pb-12 sm:px-6 sm:pt-32 sm:pb-20">
        <Reveal>
          <p className="eyebrow">{eyebrow}</p>
          <h1 className="mx-auto mt-3 max-w-3xl font-display text-3xl leading-[1.08] sm:mt-4 sm:text-5xl md:text-7xl">{title}</h1>
        </Reveal>
      </div>
    </section>
  );
}
