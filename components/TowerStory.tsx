"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { storyPanels } from "@/lib/data";
import { story, storyState } from "@/lib/story";

const TowerScene = dynamic(() => import("./TowerScene"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-dune/40" />,
});

export default function TowerStory() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const st = ScrollTrigger.create({
      trigger: ref.current,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        story.progress = self.progress;
        const next = storyState(self.progress).active;
        setActive((prev) => (prev === next ? prev : next));
      },
    });
    return () => st.kill();
  }, []);

  return (
    <section
      id="residences"
      ref={ref}
      className="relative"
      style={{ height: `${storyPanels.length * 100}vh` }}
    >
      {/* sticky 3D canvas */}
      <div className="sticky top-0 h-screen w-full">
        <TowerScene />
        {/* progress rail */}
        <ol className="absolute right-5 top-1/2 z-10 hidden -translate-y-1/2 flex-col gap-3 md:flex">
          {storyPanels.map((p, i) => (
            <li key={p.key} className="flex items-center justify-end gap-3">
              <span
                className={`text-[0.65rem] uppercase tracking-[0.2em] transition-all duration-500 ${
                  i === active ? "text-ink opacity-100" : "text-stone opacity-0"
                }`}
              >
                {p.key === "rise" ? "The rise" : p.key === "amenities" ? "Amenities" : p.title}
              </span>
              <span
                className={`block h-px transition-all duration-500 ${
                  i === active ? "w-10 bg-ink" : "w-4 bg-stone/50"
                }`}
              />
            </li>
          ))}
        </ol>
      </div>

      {/* scrolling text panels, overlaid on the canvas */}
      <div className="absolute inset-0">
        {storyPanels.map((p, i) => (
          <div
            key={p.key}
            className="flex h-screen items-end px-5 pb-8 md:px-10 lg:w-[46%] lg:items-center lg:pb-0 lg:pl-16"
          >
            <article
              className={`w-full max-w-md rounded-3xl border border-white/60 bg-sand/75 p-7 shadow-[0_20px_60px_-30px_rgba(31,27,22,0.35)] backdrop-blur-xl transition-all duration-700 md:p-9 ${
                i === active ? "translate-y-0 opacity-100" : "translate-y-6 opacity-40"
              }`}
            >
              <p className="eyebrow">{p.eyebrow}</p>
              <h2 className="mt-4 font-display text-4xl leading-[1.02] text-ink md:text-5xl">
                {p.title}
              </h2>
              <p className="mt-5 text-[0.95rem] leading-relaxed text-ink/75">{p.body}</p>
              {p.facts && (
                <dl className="mt-7 grid grid-cols-3 gap-3 border-t border-ink/10 pt-5">
                  {p.facts.map(([k, v]) => (
                    <div key={k}>
                      <dt className="text-[0.6rem] uppercase tracking-[0.2em] text-stone">{k}</dt>
                      <dd className="mt-1 text-sm font-medium text-ink">{v}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </article>
          </div>
        ))}
      </div>
    </section>
  );
}
