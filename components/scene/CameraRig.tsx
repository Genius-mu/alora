"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { TOTAL_FLOORS } from "@/lib/data";
import { hero, stage, story, storyState } from "@/lib/story";
import { FLOOR_H, TOWER_H } from "./geometry";

const { lerp, clamp } = THREE.MathUtils;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const smooth = (t: number) => t * t * (3 - 2 * t);

// Window-level pointer (the canvases sit under text overlays, so R3F's own pointer is blind).
const pointer = { x: 0, y: 0 };
let listening = false;
function listen() {
  if (listening || typeof window === "undefined") return;
  listening = true;
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
    },
    { passive: true }
  );
}

type Pose = { angle: number; radius: number; y: number; lookY: number; offset: number };

function storyPose(wide: boolean): Pose {
  const p = story.progress;
  const { s, floors: range, crown, structure } = storyState(p);
  let lookY: number;
  let radius: number;
  if (s < 1) {
    // follow the working deck up, then pull back to see the whole tower top out
    const deck = Math.min(structure, TOTAL_FLOORS) * FLOOR_H;
    lookY = lerp(Math.max(2.2, deck * 0.62), TOWER_H * 0.52, smooth(clamp((s - 0.55) / 0.45, 0, 1)));
    radius = lerp(17, 30, smooth(s));
  } else if (crown) {
    lookY = TOWER_H * 0.5;
    radius = 31;
  } else if (range) {
    lookY = ((range[0] + range[1]) / 2) * FLOOR_H;
    radius = 8.5 + (range[1] - range[0]) * FLOOR_H * 0.75;
  } else {
    lookY = TOWER_H * 0.5;
    radius = 28;
  }
  return {
    angle: 0.7 + p * Math.PI * 1.15,
    radius,
    y: lookY + radius * 0.2,
    lookY,
    // the story text sits on the left on wide screens, so frame the tower right of centre
    offset: wide ? radius * 0.2 : 0,
  };
}

function heroPose(wide: boolean): Pose {
  const p = ease(clamp(hero.progress, 0, 1));
  const radius = lerp(34, 16, p);
  return {
    // over the Creek, looking up the water at the tower, then rising along the facade
    angle: lerp(1.36, 0.95, p),
    radius,
    y: lerp(1.1, 16.5, p),
    lookY: lerp(8.2, 14, p),
    offset: wide ? radius * 0.17 : 0,
  };
}

export default function CameraRig() {
  const { camera, size } = useThree();
  const pos = useRef<THREE.Vector3 | null>(null);
  const look = useRef<THREE.Vector3 | null>(null);
  const ptr = useRef(new THREE.Vector2());
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpLook = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);

  const cut = useRef(stage.cut);

  useEffect(listen, []);

  useFrame(({ clock }, dt) => {
    const wide = size.width >= 1024;
    const portrait = size.width < size.height;
    const mode = stage.mode;
    const pose = mode === "hero" ? heroPose(wide) : storyPose(wide);
    const t = clock.elapsedTime;

    ptr.current.x += (pointer.x - ptr.current.x) * (1 - Math.exp(-2.5 * dt));
    ptr.current.y += (pointer.y - ptr.current.y) * (1 - Math.exp(-2.5 * dt));

    const radius = pose.radius * (portrait ? 1.3 : 1);
    // a slow idle drift plus a touch of mouse parallax keeps the shot alive
    const angle = pose.angle + ptr.current.x * 0.07 + Math.sin(t * 0.07) * 0.025;
    right.set(Math.cos(angle), 0, -Math.sin(angle));

    tmpPos.set(
      Math.sin(angle) * radius,
      pose.y + ptr.current.y * 0.5 + Math.sin(t * 0.11) * 0.08,
      Math.cos(angle) * radius
    );
    tmpLook.set(0, pose.lookY - (portrait ? radius * 0.08 : 0), 0).addScaledVector(right, -pose.offset);

    if (cut.current !== stage.cut && pos.current && look.current) {
      // the shot changed while the canvas was covered: jump straight to the new framing
      cut.current = stage.cut;
      pos.current.copy(tmpPos);
      look.current.copy(tmpLook);
    }
    if (!pos.current || !look.current) {
      // first frame: start further out and higher, then glide in
      pos.current = tmpPos.clone().multiplyScalar(1.35).add(new THREE.Vector3(0, 4, 0));
      look.current = tmpLook.clone();
    }
    const k = 1 - Math.exp(-(mode === "hero" ? 2.2 : 3) * dt);
    pos.current.lerp(tmpPos, k);
    look.current.lerp(tmpLook, k);
    camera.position.copy(pos.current);
    camera.lookAt(look.current);
  });

  return null;
}
