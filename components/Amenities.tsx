import Reveal from "./Reveal";
import { amenities } from "@/lib/data";

export default function Amenities() {
  return (
    <section className="relative z-10 bg-sand px-5 py-28 md:px-10 md:py-36">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <p className="eyebrow">Amenities</p>
          <h2 className="mt-5 max-w-3xl font-display text-5xl leading-[1.02] md:text-7xl">
            Everything you need, from the podium to the sky deck
          </h2>
        </Reveal>
        <div className="mt-16 grid gap-px overflow-hidden rounded-3xl border border-ink/10 bg-ink/10 sm:grid-cols-2 lg:grid-cols-4">
          {amenities.map((a, i) => (
            <Reveal key={a.name} delay={(i % 4) * 90} className="h-full">
              <div className="group flex h-full flex-col bg-sand p-7 transition-colors duration-500 hover:bg-dune/60">
                <span className="text-[0.6rem] uppercase tracking-[0.2em] text-gold">{a.where}</span>
                <h3 className="mt-6 font-display text-3xl leading-tight">{a.name}</h3>
                <p className="mt-3 text-sm leading-relaxed text-ink/65">{a.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
