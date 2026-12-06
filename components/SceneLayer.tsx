"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { stage } from "@/lib/story";

const TowerScene = dynamic(() => import("./TowerScene"), { ssr: false });

/** Sections that are transparent windows onto the 3D scene. */
const WINDOWS = ["top", "residences"];

/**
 * One fixed, full-screen canvas behind the whole page. The hero and the tower story are
 * see-through, so scrolling them drives the same scene. Rendering stops whenever neither
 * is on screen, and the shot switches (hero → story) while the Overview covers it.
 */
export default function SceneLayer() {
  const [active, setActive] = useState(true);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const seen = new Map<string, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => seen.set(e.target.id, e.isIntersecting));
        setActive([...seen.values()].some(Boolean));
      },
      { rootMargin: "100px 0px" }
    );
    WINDOWS.forEach((id) => {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    });

    const story = document.getElementById("residences");
    const onScroll = () => {
      if (!story) return;
      const mode = story.getBoundingClientRect().top < window.innerHeight * 0.5 ? "story" : "hero";
      if (mode !== stage.mode) {
        stage.mode = mode;
        stage.cut++;
      }
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="fixed inset-0 z-0"
      style={{ visibility: active || !ready ? "visible" : "hidden" }}
    >
      <TowerScene active={active} onReady={() => setReady(true)} />
      {/* soft cover until the first frame is ready, so the page never flashes an empty canvas */}
      <div
        className={`pointer-events-none absolute inset-0 bg-sand transition-opacity duration-1000 ${
          ready ? "opacity-0" : "opacity-100"
        }`}
      />
    </div>
  );
}
