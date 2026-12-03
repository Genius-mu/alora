import Reveal from "./Reveal";
import { locations } from "@/lib/data";

export default function Location() {
  return (
    <section id="location" className="relative z-10 bg-dune/50 px-5 py-28 md:px-10 md:py-36">
      <div className="mx-auto grid max-w-7xl gap-16 lg:grid-cols-[1fr_1.2fr] lg:items-center">
        <Reveal>
          <p className="eyebrow">Location</p>
          <h2 className="mt-5 font-display text-5xl leading-[1.02] md:text-7xl">
            Ten minutes from <em className="text-gold">everywhere</em>
          </h2>
          <p className="mt-6 max-w-md leading-relaxed text-ink/70">
            Dubai Creek Harbour sits between Downtown and the airport, next to the Ras Al Khor
            Wildlife Sanctuary. You get a waterfront address that&apos;s still close to the
            city&apos;s centre.
          </p>
          <ul className="mt-10 divide-y divide-ink/10 border-y border-ink/10">
            {locations.map((l) => (
              <li key={l.name} className="flex items-center justify-between py-4">
                <span>{l.name}</span>
                <span className="font-display text-2xl text-gold">{l.time}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-stone">Approximate drive times outside peak traffic.</p>
        </Reveal>

        <Reveal delay={150}>
          <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-sand">
            <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
              {/* stylised creek */}
              <path
                d="M100 30 C80 34 70 44 60 48 C50 52 44 58 34 64 C24 70 12 74 0 86 L0 96 C14 84 26 80 36 74 C46 68 54 62 64 56 C74 52 84 42 100 40 Z"
                fill="#8fb8bb"
                opacity="0.7"
              />
              {/* roads */}
              <path d="M0 60 L100 20" stroke="#c9a97c" strokeWidth="0.5" fill="none" strokeDasharray="1.5 1" />
              <path d="M10 100 L60 0" stroke="#c9a97c" strokeWidth="0.4" fill="none" strokeDasharray="1.5 1" />
              {/* travel lines from Alora */}
              {locations.map((l) => (
                <line key={l.name} x1="56" y1="46" x2={l.x} y2={l.y} stroke="#1f1b16" strokeWidth="0.15" opacity="0.4" />
              ))}
            </svg>
            {locations.map((l) => (
              <div
                key={l.name}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${l.x}%`, top: `${l.y}%` }}
              >
                <span className="block h-2 w-2 rounded-full bg-ink" />
                <span className="absolute left-3 top-1/2 hidden -translate-y-1/2 whitespace-nowrap text-[0.6rem] uppercase tracking-[0.15em] text-ink/70 md:block">
                  {l.name}
                </span>
              </div>
            ))}
            <div className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: "56%", top: "46%" }}>
              <span className="absolute inset-0 -m-3 animate-ping rounded-full bg-gold/40" />
              <span className="relative block rounded-full bg-gold px-3 py-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.15em] text-white">
                Alora
              </span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
