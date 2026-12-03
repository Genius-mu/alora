"use client";

import { useState } from "react";
import Reveal from "./Reveal";
import { paymentPlan, units, formatAED, investment } from "@/lib/data";

export default function PaymentPlan() {
  const [unitKey, setUnitKey] = useState(units[1].key);
  const unit = units.find((u) => u.key === unitKey) ?? units[0];

  return (
    <section id="payment-plan" className="relative z-10 bg-sand px-5 py-28 md:px-10 md:py-36">
      <div className="mx-auto max-w-7xl">
        <Reveal className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div>
            <p className="eyebrow">Payment plan</p>
            <h2 className="mt-5 font-display text-5xl leading-none md:text-7xl">20 · 50 · 30</h2>
          </div>
          <label className="flex items-center gap-3 text-sm text-stone">
            Example for
            <select
              value={unitKey}
              onChange={(e) => setUnitKey(e.target.value)}
              className="rounded-full border border-ink/20 bg-transparent px-4 py-2 text-ink outline-none focus:border-ink"
            >
              {units.map((u) => (
                <option key={u.key} value={u.key}>
                  {u.name}: from {formatAED(u.fromAED)}
                </option>
              ))}
            </select>
          </label>
        </Reveal>

        {/* proportional bar */}
        <Reveal delay={100} className="mt-14 flex h-3 overflow-hidden rounded-full">
          {paymentPlan.map((s, i) => (
            <div
              key={s.label}
              style={{ width: `${s.pct}%` }}
              className={i === 0 ? "bg-ink" : i === 1 ? "bg-clay" : "bg-gold"}
            />
          ))}
        </Reveal>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {paymentPlan.map((s, i) => (
            <Reveal key={s.label} delay={150 + i * 100}>
              <div className="rounded-3xl border border-ink/10 p-8">
                <p className="font-display text-6xl">{s.pct}%</p>
                <p className="mt-4 font-medium">{s.label}</p>
                <p className="mt-1 text-sm text-stone">{s.detail}</p>
                <p className="mt-6 border-t border-ink/10 pt-4 text-sm">
                  <span className="text-stone">{unit.short}: </span>
                  <span className="font-medium">{formatAED((unit.fromAED * s.pct) / 100)}</span>
                </p>
              </div>
            </Reveal>
          ))}
        </div>

        {/* investment */}
        <div className="mt-28">
          <Reveal>
            <p className="eyebrow">Why invest</p>
            <h3 className="mt-5 max-w-2xl font-display text-4xl leading-tight md:text-6xl">
              A strong case for owning in Dubai
            </h3>
          </Reveal>
          <div className="mt-12 grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
            {investment.map((s, i) => (
              <Reveal key={s.label} delay={i * 100}>
                <p className="font-display text-6xl text-gold md:text-7xl">{s.value}</p>
                <p className="mt-3 font-medium">{s.label}</p>
                <p className="mt-1 text-sm text-stone">{s.note}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
