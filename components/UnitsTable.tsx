import Reveal from "./Reveal";
import { units, formatAED, formatUSD } from "@/lib/data";

export default function UnitsTable() {
  return (
    <section className="relative z-10 bg-sand px-5 py-28 md:px-10 md:py-36">
      <div className="mx-auto max-w-7xl">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Availability & pricing</p>
            <h2 className="mt-5 font-display text-5xl leading-none md:text-7xl">The residences</h2>
          </div>
          <p className="max-w-sm text-sm leading-relaxed text-stone">
            Launch prices for phase one. Prices in UAE dirham, with an approximate US dollar
            equivalent.
          </p>
        </Reveal>

        <Reveal delay={100} className="mt-14 overflow-x-auto">
          <table className="w-full min-w-[720px] text-left">
            <thead>
              <tr className="border-b border-ink/20 text-[0.65rem] uppercase tracking-[0.2em] text-stone">
                <th className="py-4 font-medium">Type</th>
                <th className="py-4 font-medium">Size</th>
                <th className="py-4 font-medium">Floors</th>
                <th className="py-4 font-medium">Homes</th>
                <th className="py-4 font-medium">Views</th>
                <th className="py-4 text-right font-medium">From</th>
              </tr>
            </thead>
            <tbody>
              {units.map((u) => (
                <tr
                  key={u.key}
                  className="group border-b border-ink/10 transition-colors hover:bg-dune/40"
                >
                  <td className="py-6 font-display text-3xl">{u.name}</td>
                  <td className="py-6 text-sm">
                    {u.sizeSqft[0].toLocaleString()}–{u.sizeSqft[1].toLocaleString()} sq ft
                  </td>
                  <td className="py-6 text-sm">
                    {u.floors[0]}–{u.floors[1]}
                  </td>
                  <td className="py-6 text-sm">{u.count}</td>
                  <td className="py-6 text-sm text-stone">{u.view}</td>
                  <td className="py-6 text-right">
                    <span className="block font-medium">{formatAED(u.fromAED)}</span>
                    <span className="text-xs text-stone">{formatUSD(u.fromAED)}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Reveal>
      </div>
    </section>
  );
}
