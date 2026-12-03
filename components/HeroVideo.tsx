"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { project, formatAED } from "@/lib/data";

// Scroll-scrubbed hero video.
// Put your clip at /public/videos/hero.mp4 (see README for the ffmpeg command
// that makes scrubbing smooth). Until then, an illustrated desert-sky fallback shows.
export default function HeroVideo() {
  const sectionRef = useRef<HTMLElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasVideo, setHasVideo] = useState(true);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section) return;

    let target = 0;
    let current = 0;
    let trigger: ScrollTrigger | undefined;

    const setupScrub = () => {
      trigger = ScrollTrigger.create({
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        onUpdate: (self) => {
          if (video && video.duration) target = self.progress * video.duration;
        },
      });
    };

    // Ease the video time toward the scroll target so scrubbing feels smooth.
    const tick = () => {
      if (!video || !video.duration) return;
      current += (target - current) * 0.15;
      if (Math.abs(video.currentTime - current) > 0.01) video.currentTime = current;
    };
    gsap.ticker.add(tick);

    if (video) {
      if (video.readyState >= 1) setupScrub();
      else video.addEventListener("loadedmetadata", setupScrub, { once: true });
    }

    const ctx = gsap.context(() => {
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
      gsap.ticker.remove(tick);
      trigger?.kill();
      ctx.revert();
    };
  }, []);

  return (
    <section id="top" ref={sectionRef} className="relative h-[240vh]">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        <DesertFallback />
        {hasVideo && (
          <video
            ref={videoRef}
            src="/videos/hero.mp4"
            muted
            playsInline
            preload="auto"
            onError={() => setHasVideo(false)}
            className="absolute inset-0 h-full w-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-b from-sand/50 via-transparent to-sand/80" />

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

// Illustrated desert-daylight backdrop used when no hero video is present.
function DesertFallback() {
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden
    >
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#dfeaec" />
          <stop offset="0.55" stopColor="#f3e9da" />
          <stop offset="1" stopColor="#ecd9bb" />
        </linearGradient>
        <linearGradient id="glass" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#c9dcdf" />
          <stop offset="1" stopColor="#9fbcc0" />
        </linearGradient>
      </defs>
      <rect width="1600" height="900" fill="url(#sky)" />
      <circle cx="1180" cy="260" r="90" fill="#fbf3e4" />
      {/* distant skyline */}
      <g fill="#d6c7ad" opacity="0.7">
        <rect x="120" y="520" width="40" height="160" />
        <rect x="175" y="470" width="30" height="210" />
        <path d="M300 680 L318 300 L336 680 Z" />
        <rect x="380" y="540" width="60" height="140" />
        <rect x="1300" y="500" width="45" height="180" />
        <rect x="1360" y="560" width="70" height="120" />
      </g>
      {/* hero tower silhouette */}
      <g>
        <path d="M760 690 L770 180 L860 160 L880 690 Z" fill="url(#glass)" />
        <path d="M770 180 L860 160 L866 140 L776 160 Z" fill="#f4efe6" />
        <line x1="818" y1="150" x2="818" y2="90" stroke="#a87a3d" strokeWidth="3" />
        {Array.from({ length: 22 }).map((_, i) => (
          <line
            key={i}
            x1={762 + i * 0.4}
            x2={878 - i * 0.6}
            y1={680 - i * 23}
            y2={680 - i * 23 - 2}
            stroke="#f4efe6"
            strokeWidth="2"
            opacity="0.8"
          />
        ))}
      </g>
      {/* creek + dunes */}
      <path d="M0 690 Q400 660 800 700 T1600 680 V760 H0 Z" fill="#a9c8ca" opacity="0.8" />
      <path d="M0 740 Q300 700 700 750 T1600 730 V900 H0 Z" fill="#e7d8bf" />
      <path d="M0 800 Q500 760 1000 810 T1600 800 V900 H0 Z" fill="#dcc6a1" />
    </svg>
  );
}
