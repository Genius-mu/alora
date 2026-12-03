"use client";

import { useState } from "react";
import Reveal from "./Reveal";
import { units, formatAED } from "@/lib/data";

export default function FloorPlans() {
  const [activeKey, setActiveKey] = useState(units[0].key);
  const unit = units.find((u) => u.key === activeKey) ?? units[0];

  return (
    <section id="floor-plans" className="relative z-10 bg-ink px-5 py-28 text-sand md:px-10 md:py-36">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <p className="eyebrow">Floor plans</p>
          <h2 className="mt-5 font-display text-5xl leading-none md:text-7xl">Find your layout</h2>
        </Reveal>

        <div className="mt-12 flex flex-wrap gap-2">
          {units.map((u) => (
            <button
              key={u.key}
              onClick={() => setActiveKey(u.key)}
              className={`rounded-full border px-5 py-2.5 text-sm transition-all duration-300 ${
                u.key === activeKey
                  ? "border-sand bg-sand text-ink"
                  : "border-sand/25 text-sand/70 hover:border-sand/60 hover:text-sand"
              }`}
            >
              {u.short}
            </button>
          ))}
        </div>

        <div className="mt-12 grid gap-12 lg:grid-cols-[1.5fr_1fr] lg:items-center">
          <div key={unit.key} className="animate-[planIn_.7s_cubic-bezier(.2,.8,.2,1)]">
            <Plan rooms={unit.rooms} />
          </div>
          <div>
            <h3 className="font-display text-5xl">{unit.name}</h3>
            <p className="mt-5 leading-relaxed text-sand/70">{unit.blurb}</p>
            <dl className="mt-8 grid grid-cols-2 gap-6 border-t border-sand/15 pt-6 text-sm">
              <Fact k="Size" v={`${unit.sizeSqft[0].toLocaleString()}–${unit.sizeSqft[1].toLocaleString()} sq ft`} />
              <Fact k="Floors" v={`${unit.floors[0]}–${unit.floors[1]}`} />
              <Fact k="Views" v={unit.view} />
              <Fact k="From" v={formatAED(unit.fromAED)} />
            </dl>
            <a
              href="#register"
              className="mt-10 inline-block rounded-full bg-sand px-6 py-3 text-sm text-ink transition hover:bg-clay hover:text-white"
            >
              Request the full plan
            </a>
          </div>
        </div>
      </div>
      <style>{`@keyframes planIn{from{opacity:0;transform:translateY(24px) scale(.98)}to{opacity:1;transform:none}}`}</style>
    </section>
  );
}

function Fact({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-[0.6rem] uppercase tracking-[0.2em] text-sand/50">{k}</dt>
      <dd className="mt-1">{v}</dd>
    </div>
  );
}

// Architectural-style plan drawn from the room list (100 x 60 grid).
function Plan({ rooms }: { rooms: { name: string; x: number; y: number; w: number; h: number }[] }) {
  return (
    <svg viewBox="-2 -2 104 64" className="w-full" role="img" aria-label="Floor plan">
      {rooms.map((r) => {
        const outdoor = /balcony|terrace/i.test(r.name);
        return (
          <g key={r.name}>
            <rect
              x={r.x}
              y={r.y}
              width={r.w}
              height={r.h}
              fill={outdoor ? "rgba(201,169,124,0.18)" : "rgba(246,241,233,0.04)"}
              stroke="#f6f1e9"
              strokeWidth={0.5}
              strokeDasharray={outdoor ? "1.2 1" : undefined}
            />
            <text
              x={r.x + r.w / 2}
              y={r.y + r.h / 2}
              textAnchor="middle"
              dominantBaseline="middle"
              fill="#f6f1e9"
              fontSize={r.w < 22 ? 1.9 : 2.4}
              letterSpacing={0.25}
              style={{ textTransform: "uppercase" }}
            >
              {r.name}
            </text>
          </g>
        );
      })}
      <rect x={0} y={0} width={100} height={60} fill="none" stroke="#f6f1e9" strokeWidth={1.2} />
    </svg>
  );
}
