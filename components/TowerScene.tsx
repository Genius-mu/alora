"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import { hero, heroState, story, storyState, type SceneState } from "@/lib/story";
import Atmosphere from "./scene/Atmosphere";
import CameraRig from "./scene/CameraRig";
import Crane from "./scene/Crane";
import Effects from "./scene/Effects";
import Surroundings from "./scene/Surroundings";
import Tower from "./scene/Tower";
import { createFacadeTextures } from "./scene/textures";

export type SceneMode = "story" | "hero";
type Quality = "high" | "low";

function initialQuality(): Quality {
  if (typeof window === "undefined") return "high";
  const small = window.matchMedia("(max-width: 767px)").matches;
  const cores = navigator.hardwareConcurrency ?? 8;
  return small || cores <= 4 ? "low" : "high";
}

function Contents({
  mode,
  quality,
  onReady,
}: {
  mode: SceneMode;
  quality: Quality;
  onReady?: () => void;
}) {
  const getState = useMemo<() => SceneState>(
    () => (mode === "hero" ? () => heroState(hero.progress) : () => storyState(story.progress)),
    [mode]
  );
  const facade = useMemo(createFacadeTextures, []);
  useEffect(
    () => () => {
      facade.map.dispose();
      facade.data.dispose();
    },
    [facade]
  );

  // tell the page once the first frame (and its shader compile) is on screen
  const ready = useRef(false);
  useFrame(() => {
    if (ready.current) return;
    ready.current = true;
    requestAnimationFrame(() => onReady?.());
  });

  return (
    <>
      <Atmosphere getState={getState} quality={quality} />
      <Tower getState={getState} facade={facade} />
      {mode === "story" && <Crane getState={getState} />}
      <Surroundings getState={getState} quality={quality} />
      <CameraRig mode={mode} />
      <Effects quality={quality} />
    </>
  );
}

export default function TowerScene({ mode = "story", onReady }: { mode?: SceneMode; onReady?: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [quality, setQuality] = useState<Quality>(initialQuality);
  const [dpr, setDpr] = useState(() => (initialQuality() === "high" ? 1.5 : 1));

  // stop rendering entirely while the canvas is off-screen
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "200px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrap} className="h-full w-full">
      <Canvas
        shadows="soft"
        dpr={dpr}
        frameloop={visible ? "always" : "never"}
        camera={{ fov: 35, position: [20, 10, 34], near: 0.1, far: 1200 }}
        gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      >
        <PerformanceMonitor
          flipflops={2}
          onDecline={() => {
            setQuality("low");
            setDpr(1);
          }}
        />
        <Contents mode={mode} quality={quality} onReady={onReady} />
      </Canvas>
    </div>
  );
}
