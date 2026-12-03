import Reveal from "./Reveal";
import { project, formatAED, formatUSD } from "@/lib/data";

const facts: [string, string][] = [
  ["Location", project.location],
  ["Developer", project.developer],
  ["Storeys", String(project.storeys)],
  ["Residences", String(project.residences)],
  ["Handover", project.handover],
  ["Starting from", `${formatAED(project.startingAED)} (${formatUSD(project.startingAED)})`],
];

export default function Overview() {
  return (
    <section className="relative z-10 bg-sand px-5 py-28 md:px-10 md:py-40">
      <div className="mx-auto grid max-w-7xl gap-16 lg:grid-cols-[1.1fr_1fr]">
        <Reveal>
          <p className="eyebrow">The project</p>
          <h2 className="mt-5 font-display text-5xl leading-[1.02] md:text-7xl">
            A tower shaped by <em className="text-gold">desert wind</em> and Creek light.
          </h2>
        </Reveal>
        <Reveal delay={150}>
          <p className="text-lg leading-relaxed text-ink/75">
            Alora rises 48 storeys at the water&apos;s edge of Dubai Creek Harbour. It has 260
            residences, from one-bedroom homes to eight sky penthouses. Each floor turns slightly
            as the tower climbs, so no two views are the same and every home gets morning or
            evening sun over the Creek.
          </p>
          <dl className="mt-10 grid grid-cols-2 gap-x-8 gap-y-6 border-t border-ink/15 pt-8">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-[0.65rem] uppercase tracking-[0.2em] text-stone">{k}</dt>
                <dd className="mt-1.5 font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </section>
  );
}
