"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { project, formatAED } from "@/lib/data";
import { hero } from "@/lib/story";

// The hero is a window onto the shared 3D scene (see SceneLayer): scrolling it flies the
// camera from the far bank of the Creek up the finished tower. This section only drives
// `hero.progress` and animates the copy on top.
export default function Hero() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const section = sectionRef.current;
    if (!section) return;

    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        hero.progress = self.progress;
      },
    });

    const ctx = gsap.context(() => {
      // the scrim only exists for the headline: clear it with the copy so the scene reads crisp
      gsap.to(".hero-scrim", {
        opacity: 0,
        ease: "none",
        scrollTrigger: { trigger: section, start: "top top", end: "40% top", scrub: true },
      });
      gsap.to(".hero-copy", {
        y: -120,
        opacity: 0,
        ease: "none",
        scrollTrigger: { trigger: section, start: "top top", end: "45% top", scrub: true },
      });
      gsap.fromTo(
        ".hero-caption",
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          ease: "none",
          scrollTrigger: { trigger: section, start: "45% top", end: "75% top", scrub: true },
        }
      );
      gsap.from(".hero-line", {
        yPercent: 110,
        duration: 1.4,
        stagger: 0.12,
        ease: "expo.out",
        delay: 0.2,
      });
    }, section);

    return () => {
      trigger.kill();
      ctx.revert();
    };
  }, []);

  return (
    <section id="top" ref={sectionRef} className="relative h-[240vh]">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* light scrims keep the type readable over the live scene */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-sand/60 to-transparent" />
        <div className="hero-scrim pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-sand/85 via-sand/40 to-transparent" />

        <div className="hero-copy relative z-10 flex h-full flex-col justify-end px-5 pb-16 md:px-10 md:pb-20">
          <div className="mx-auto w-full max-w-7xl">
            <p className="eyebrow mb-5">
              {project.location} · Off-plan · Handover {project.handover}
            </p>
            <h1 className="font-display text-[19vw] leading-[0.82] text-ink md:text-[13vw]">
              <span className="block overflow-hidden">
                <span className="hero-line block">Alora</span>
              </span>
              <span className="block overflow-hidden">
                <span className="hero-line block italic text-gold">Tower</span>
              </span>
            </h1>
            <div className="mt-8 grid max-w-3xl grid-cols-3 gap-4 border-t border-ink/15 pt-5 text-sm">
              <Stat label="Starting from" value={formatAED(project.startingAED)} />
              <Stat label="Residences" value="1–3 BR & Penthouses" />
              <Stat label="Payment plan" value="20 / 50 / 30" />
            </div>
          </div>
        </div>

        <div className="hero-caption pointer-events-none absolute inset-0 z-10 flex items-center justify-center px-6 opacity-0">
          <p className="max-w-3xl text-center font-display text-4xl leading-tight text-ink md:text-6xl">
            48 storeys of light, rising over the <em className="text-gold">Creek</em>.
          </p>
        </div>

        <div className="absolute bottom-6 right-6 z-10 hidden items-center gap-3 text-xs uppercase tracking-[0.25em] text-stone md:flex">
          <span className="h-10 w-px animate-pulse bg-stone/60" /> Scroll
        </div>
      </div>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[0.65rem] uppercase tracking-[0.2em] text-stone">{label}</p>
      <p className="mt-1 font-medium text-ink">{value}</p>
    </div>
  );
}
