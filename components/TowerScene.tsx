"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import * as THREE from "three";
import { currentState } from "@/lib/story";
import Atmosphere from "./scene/Atmosphere";
import Birds from "./scene/Birds";
import CameraRig from "./scene/CameraRig";
import Crane from "./scene/Crane";
import Surroundings from "./scene/Surroundings";
import Tower from "./scene/Tower";
import { createFacadeTextures } from "./scene/textures";
import { QUALITY, TIERS, initialQuality, type Quality } from "./scene/quality";

/** Filmic tone mapping straight from the renderer: no post-processing passes needed. */
function Renderer() {
  const { gl } = useThree();
  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 0.86;
  }, [gl]);
  return null;
}

function Contents({ quality, onReady }: { quality: Quality; onReady?: () => void }) {
  const getState = currentState;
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
      <Renderer />
      <Atmosphere getState={getState} quality={quality} />
      <Tower getState={getState} facade={facade} />
      <Crane getState={getState} />
      <Surroundings getState={getState} quality={quality} />
      <Birds count={QUALITY[quality].birds} />
      <CameraRig />
    </>
  );
}

/**
 * The page's single WebGL canvas. It sits fixed behind the content; the hero and the
 * tower story are transparent windows onto it. `active` stops rendering entirely while
 * neither is on screen.
 */
export default function TowerScene({ active, onReady }: { active: boolean; onReady?: () => void }) {
  const [ready, setReady] = useState(false);
  const [quality, setQuality] = useState<Quality>(initialQuality);
  // shadows are compiled into every shader, so they are chosen once at start-up
  const [shadows] = useState(() => QUALITY[quality].shadows);

  return (
    <Canvas
      shadows={shadows}
      dpr={[0.75, QUALITY[quality].dpr]}
      // keep rendering until the first frame has compiled, so scrolling in never hitches
      frameloop={active || !ready ? "always" : "never"}
      camera={{ fov: 35, position: [20, 10, 34], near: 0.1, far: 1500 }}
      gl={{ antialias: quality !== "low", powerPreference: "high-performance", stencil: false }}
    >
      <PerformanceMonitor
        flipflops={2}
        onDecline={() => setQuality((q) => TIERS[Math.min(TIERS.length - 1, TIERS.indexOf(q) + 1)])}
      />
      <Contents
        quality={quality}
        onReady={() => {
          setReady(true);
          onReady?.();
        }}
      />
    </Canvas>
  );
}
