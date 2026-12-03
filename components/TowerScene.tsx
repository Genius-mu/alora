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
import { QUALITY, TIERS, initialQuality, type Quality } from "./scene/quality";

export type SceneMode = "story" | "hero";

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

  const dbg = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : new URLSearchParams();
  return (
    <>
      <Atmosphere getState={getState} quality={quality} />
      {!dbg.has("notower") && <Tower getState={getState} facade={facade} />}
      {mode === "story" && !dbg.has("nocrane") && <Crane getState={getState} />}
      {!dbg.has("nocity") && <Surroundings getState={getState} quality={quality} />}
      <CameraRig mode={mode} />
      {!dbg.has("nofx") && <Effects quality={quality} />}
    </>
  );
}

export default function TowerScene({ mode = "story", onReady }: { mode?: SceneMode; onReady?: () => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [ready, setReady] = useState(false);
  const [quality, setQuality] = useState<Quality>(initialQuality);
  // the shadow filter is baked into every shader, so it is chosen once
  const [softShadows] = useState(() => QUALITY[quality].softShadows);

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
        shadows={typeof window !== "undefined" && window.location.search.includes("noshadow") ? false : softShadows ? "soft" : true}
        dpr={typeof window !== "undefined" && new URLSearchParams(window.location.search).get("dpr") ? Number(new URLSearchParams(window.location.search).get("dpr")) : QUALITY[quality].dpr}
        // keep rendering until the first frame has compiled, so scrolling in never hitches
        frameloop={visible || !ready ? "always" : "never"}
        camera={{ fov: 35, position: [20, 10, 34], near: 0.1, far: 1200 }}
        gl={{ antialias: false, powerPreference: "high-performance", stencil: false }}
      >
        <PerformanceMonitor
          flipflops={2}
          onDecline={() => setQuality((q) => TIERS[Math.min(TIERS.length - 1, TIERS.indexOf(q) + 1)])}
        />
        <Contents
          mode={mode}
          quality={quality}
          onReady={() => {
            setReady(true);
            onReady?.();
          }}
        />
      </Canvas>
    </div>
  );
}
