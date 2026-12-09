"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { theme } from "@/lib/theme";
import { TOTAL_FLOORS } from "@/lib/data";
import type { SceneState } from "@/lib/story";
import {
  FLOOR_H,
  PODIUM,
  PODIUM_FLOORS,
  TOWER_H,
  box,
  finGeometry,
  floorSpecs,
  glassGeometry,
  merge,
  perimeterBand,
  structureGeometry,
} from "./geometry";
import { createGlassMaterial, glowMaterial, type GlassUniforms } from "./materials";
import { createScreenTexture, type FacadeTextures } from "./textures";

const damp = THREE.MathUtils.damp;
const N = TOTAL_FLOORS;

export default function Tower({
  getState,
  facade,
}: {
  getState: () => SceneState;
  facade: FacadeTextures;
}) {
  const specs = useMemo(floorSpecs, []);
  const last = specs[N - 1];

  const r = useMemo(() => {
    const floors = specs.map((f, i) => ({
      structure: structureGeometry(f),
      glass: glassGeometry(f, i),
      fins: finGeometry(f),
    }));
    const concrete = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
    const fin = new THREE.MeshStandardMaterial({ color: "#ece6da", metalness: 0.55, roughness: 0.32 });
    const glass = specs.map((f) => createGlassMaterial(facade, f.podium ? "#f3e8d8" : "#ffffff"));

    // podium roof: deck, pool coping, planters, padel court (vertex-coloured, one draw call)
    const roofY = FLOOR_H;
    const podiumRoof = merge([
      box(PODIUM.width + 0.12, 0.06, PODIUM.depth + 0.12, 0, roofY + 0.03, 0, "#e3dacb"),
      box(1.62, 0.02, 0.54, 0, roofY + 0.07, 1.12, "#f5f1ea"),
      box(0.62, 0.012, 0.36, -1.1, roofY + 0.066, -1.1, "#4f8e95"),
      ...[-0.45, 0.05, 0.55, 1.05, 1.5].map((x) => box(0.2, 0.07, 0.2, x, roofY + 0.095, -1.18, "#748656")),
      ...[-1.6, 1.6].map((x) => box(0.2, 0.07, 1.6, x, roofY + 0.095, 0, "#748656")),
    ]);
    const pool = box(1.5, 0.012, 0.42, 0, roofY + 0.082, 1.12);
    const poolMat = new THREE.MeshStandardMaterial({
      color: "#3fa9c0",
      roughness: 0.05,
      metalness: 0.2,
      emissive: new THREE.Color("#1f9fc4"),
      emissiveIntensity: 0.15,
    });
    // entrance canopy at the lobby
    const canopy = box(1.6, 0.035, 0.55, 0, 0.32, PODIUM.depth / 2 + 0.27, "#f1ece4");

    // crown: sky-deck slab, glass balustrade, pergola, spire
    const cw = last.width + 0.3;
    const cd = last.depth + 0.3;
    const pergola = merge([
      ...[
        [1, 1],
        [1, -1],
        [-1, 1],
        [-1, -1],
        [0, 1],
        [0, -1],
      ].map(([sx, sz]) => box(0.055, 0.9, 0.055, (sx * (cw - 0.1)) / 2, 0.51, (sz * (cd - 0.1)) / 2)),
      box(cw, 0.05, 0.06, 0, 0.95, cd / 2 - 0.03),
      box(cw, 0.05, 0.06, 0, 0.95, -cd / 2 + 0.03),
      box(0.06, 0.05, cd, cw / 2 - 0.03, 0.95, 0),
      box(0.06, 0.05, cd, -cw / 2 + 0.03, 0.95, 0),
      ...Array.from({ length: 9 }, (_, k) => box(0.025, 0.04, cd - 0.1, -cw / 2 + ((k + 1) * cw) / 10, 0.94, 0)),
    ]);
    const deck = box(cw, 0.06, cd, 0, 0.03, 0);
    const balustrade = perimeterBand(cw - 0.04, cd - 0.04, 0.13, () => [0, 0]);
    balustrade.translate(0, 0.06, 0);
    const spire = new THREE.CylinderGeometry(0.012, 0.07, 2.4, 10);
    spire.translate(0, 0.95 + 1.2, 0);
    const beacon = new THREE.SphereGeometry(0.045, 12, 8);
    beacon.translate(0, 0.95 + 2.43, 0);

    const crownMat = new THREE.MeshStandardMaterial({
      color: "#f1eadf",
      roughness: 0.35,
      metalness: 0.2,
      emissive: new THREE.Color("#ffb867"),
      emissiveIntensity: 0,
    });
    const railMat = new THREE.MeshPhysicalMaterial({
      color: "#e4f1f2",
      roughness: 0.05,
      metalness: 0.1,
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
    });
    const beaconMat = glowMaterial("#ff2a1a", 4);

    // self-climbing safety screen (unit size, scaled each frame)
    const screen = perimeterBand(1, 1, 1, (s, top) => [s * 2.2, top ? 1 : 0]);
    const screenTex = createScreenTexture();
    const screenMat = new THREE.MeshStandardMaterial({
      map: screenTex,
      roughness: 0.7,
      metalness: 0.25,
      side: THREE.DoubleSide,
      transparent: true,
    });

    return {
      floors,
      concrete,
      fin,
      glass,
      podiumRoof,
      pool,
      poolMat,
      canopy,
      pergola,
      deck,
      balustrade,
      spire,
      beacon,
      crownMat,
      railMat,
      beaconMat,
      screen,
      screenTex,
      screenMat,
    };
  }, [specs, facade, last]);

  useEffect(
    () => () => {
      r.floors.forEach((f) => {
        f.structure.dispose();
        f.glass.dispose();
        f.fins.dispose();
      });
      r.glass.forEach((m) => m.dispose());
      [r.podiumRoof, r.pool, r.canopy, r.pergola, r.deck, r.balustrade, r.spire, r.beacon, r.screen].forEach((g) =>
        g.dispose()
      );
      [r.concrete, r.fin, r.poolMat, r.crownMat, r.railMat, r.beaconMat, r.screenMat].forEach((m) => m.dispose());
      r.screenTex.dispose();
    },
    [r]
  );

  // Damped animation state. Starts from the current scroll position so a mid-page reload
  // (or the always-finished hero) doesn't replay the build.
  const anim = useMemo(() => {
    const s = getState();
    return {
      rise: Float32Array.from({ length: N }, (_, i) => (s.structure > i ? 1 : 0)),
      clad: Float32Array.from({ length: N }, (_, i) => (s.cladding > i ? 1 : 0)),
      glow: new Float32Array(N),
      focus: 0,
      crown: 0,
      podium: 0,
      dusk: s.dusk,
      screenY: 0,
      screenOn: 0,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const groups = useRef<(THREE.Group | null)[]>([]);
  const glassRefs = useRef<(THREE.Mesh | null)[]>([]);
  const finRefs = useRef<(THREE.Mesh | null)[]>([]);
  const crownRef = useRef<THREE.Group>(null);
  const screenRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }, dt) => {
    const st = getState();
    const a = anim;
    const range = st.floors;
    a.focus = damp(a.focus, range ? 1 : 0, 4, dt);
    a.dusk = damp(a.dusk, st.dusk, 3, dt);
    const night = theme.night;
    const lit = 0.08 + Math.max(a.dusk * a.dusk * 2.6, night * 1.7);

    for (let i = 0; i < N; i++) {
      const g = groups.current[i];
      if (!g) continue;
      a.rise[i] = damp(a.rise[i], st.structure > i ? 1 : 0, 8, dt);
      a.clad[i] = damp(a.clad[i], st.cladding > i ? 1 : 0, 6, dt);
      const rs = a.rise[i];
      const rc = a.clad[i];

      g.visible = rs > 0.004;
      if (!g.visible) continue;
      // concrete floors are lowered into place from above
      g.position.y = specs[i].y + (1 - rs) * 0.9;
      const sc = 0.94 + rs * 0.06;
      g.scale.set(sc, 1, sc);

      const glass = glassRefs.current[i];
      const fins = finRefs.current[i];
      const on = rc > 0.01;
      if (glass) {
        glass.visible = on;
        glass.scale.y = Math.max(0.001, rc);
      }
      if (fins) {
        fins.visible = on;
        fins.scale.y = Math.max(0.001, rc);
      }

      const floorNo = i + 1;
      const inRange = range && floorNo >= range[0] && floorNo <= range[1] ? 1 : 0;
      a.glow[i] = damp(a.glow[i], inRange, 5, dt);

      const m = r.glass[i];
      const u = m.userData.uniforms as GlassUniforms;
      u.uGlow.value = a.glow[i] * 1.8;
      u.uLit.value = lit;
      m.opacity = Math.min(1, rc * 1.4) * (1 - a.focus * 0.5 * (1 - a.glow[i]));
    }

    // podium pool + crown respond to the amenities panel and to dusk
    a.crown = damp(a.crown, st.crown ? 1 : 0, 5, dt);
    a.podium = damp(a.podium, range && range[0] <= PODIUM_FLOORS ? 1 : 0, 5, dt);
    r.poolMat.emissiveIntensity = 0.12 + a.podium * 1.4 + Math.max(a.dusk * 0.9, night * 1.2);
    r.crownMat.emissiveIntensity = a.crown * 1.1 + Math.max(a.dusk * 0.55, night * 0.9);

    if (crownRef.current) {
      const top = a.clad[N - 1];
      crownRef.current.visible = top > 0.3;
      crownRef.current.scale.setScalar(Math.max(0.001, Math.min(1, (top - 0.3) / 0.7)));
    }
    // aviation light: short red flash, roughly 40 per minute
    const flash = (clock.elapsedTime % 1.5) < 0.55 ? 1 : 0.06;
    r.beaconMat.color.setRGB(4 * flash, 0.18 * flash, 0.1 * flash);

    // climbing screen rides the top three floors of the concrete frame
    const screen = screenRef.current;
    if (screen) {
      const k = Math.min(N - 1, Math.max(PODIUM_FLOORS, Math.ceil(st.structure) - 1));
      const building = st.build > 0.004 && st.structure < N + 0.5 && k > PODIUM_FLOORS + 1;
      a.screenOn = damp(a.screenOn, building ? 1 : 0, 4, dt);
      const bottom = specs[Math.max(PODIUM_FLOORS, k - 2)].y;
      a.screenY = a.screenY === 0 ? bottom : damp(a.screenY, bottom, 6, dt);
      const f = specs[k];
      screen.visible = a.screenOn > 0.02;
      screen.position.y = a.screenY + 0.02;
      screen.rotation.y = f.rot;
      screen.scale.set(f.width + 0.2, FLOOR_H * 3 + 0.12, f.depth + 0.2);
      r.screenMat.opacity = a.screenOn * 0.96;
    }
  });

  return (
    <group>
      {specs.map((f, i) => (
        <group
          key={i}
          ref={(el) => {
            groups.current[i] = el;
          }}
          position={[0, f.y, 0]}
          rotation={[0, f.rot, 0]}
          visible={false}
        >
          <mesh geometry={r.floors[i].structure} material={r.concrete} castShadow receiveShadow />
          <mesh
            ref={(el) => {
              glassRefs.current[i] = el;
            }}
            geometry={r.floors[i].glass}
            material={r.glass[i]}
            position={[0, 0.045, 0]}
            castShadow
            receiveShadow
          />
          <mesh
            ref={(el) => {
              finRefs.current[i] = el;
            }}
            geometry={r.floors[i].fins}
            material={r.fin}
            castShadow
            receiveShadow
          />
          {i === 0 && <mesh geometry={r.canopy} material={r.concrete} castShadow receiveShadow />}
          {i === PODIUM_FLOORS - 1 && (
            <>
              <mesh geometry={r.podiumRoof} material={r.concrete} castShadow receiveShadow />
              <mesh geometry={r.pool} material={r.poolMat} />
            </>
          )}
        </group>
      ))}

      <mesh ref={screenRef} geometry={r.screen} material={r.screenMat} visible={false} castShadow />

      <group ref={crownRef} position={[0, TOWER_H, 0]} rotation={[0, last.rot, 0]} visible={false}>
        <mesh geometry={r.deck} material={r.crownMat} castShadow receiveShadow />
        <mesh geometry={r.balustrade} material={r.railMat} />
        <mesh geometry={r.pergola} material={r.crownMat} castShadow />
        <mesh geometry={r.spire} material={r.crownMat} castShadow />
        <mesh geometry={r.beacon} material={r.beaconMat} />
      </group>
    </group>
  );
}
