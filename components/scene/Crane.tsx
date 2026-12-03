"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { TOTAL_FLOORS } from "@/lib/data";
import type { SceneState } from "@/lib/story";
import { FLOOR_H, box, merge } from "./geometry";
import { glowMaterial } from "./materials";

const damp = THREE.MathUtils.damp;
const SECTION = 0.32; // mast section height
const HALF = 0.075; // half-width of the square mast
const MAX_SECTIONS = 72;
const JIB = 4.6;
const COUNTER = 1.6;
const POS = new THREE.Vector3(2.35, 0, -0.55);

const UP = new THREE.Vector3(0, 1, 0);

/** A thin box from a to b: the building block of every lattice. */
function strut(a: THREE.Vector3, b: THREE.Vector3, t = 0.01) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.BoxGeometry(t, dir.length(), t);
  const q = new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize());
  g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
  return g;
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function mastSection() {
  const parts: THREE.BufferGeometry[] = [];
  const c = [
    [-HALF, -HALF],
    [HALF, -HALF],
    [HALF, HALF],
    [-HALF, HALF],
  ];
  for (let k = 0; k < 4; k++) {
    const [x0, z0] = c[k];
    const [x1, z1] = c[(k + 1) % 4];
    parts.push(strut(v(x0, 0, z0), v(x0, SECTION, z0), 0.016)); // chord
    parts.push(strut(v(x0, 0, z0), v(x1, SECTION, z1), 0.008)); // diagonal
    parts.push(strut(v(x0, 0.002, z0), v(x1, 0.002, z1), 0.008)); // ring
  }
  return merge(parts);
}

/** Triangular lattice boom along +x (jib) with two bottom chords and one top chord. */
function boom(length: number, height: number, width: number, bays: number) {
  const parts: THREE.BufferGeometry[] = [];
  const w = width / 2;
  parts.push(strut(v(0, 0, -w), v(length, 0, -w), 0.016));
  parts.push(strut(v(0, 0, w), v(length, 0, w), 0.016));
  parts.push(strut(v(0, height, 0), v(length * 0.97, height * 0.35, 0), 0.016));
  for (let i = 0; i < bays; i++) {
    const x0 = (i / bays) * length;
    const x1 = ((i + 1) / bays) * length;
    const topY = (x: number) => height + ((height * 0.35 - height) * x) / (length * 0.97);
    const xm = (x0 + x1) / 2;
    parts.push(strut(v(x0, 0, -w), v(xm, topY(xm), 0), 0.007));
    parts.push(strut(v(x0, 0, w), v(xm, topY(xm), 0), 0.007));
    parts.push(strut(v(x1, 0, -w), v(xm, topY(xm), 0), 0.007));
    parts.push(strut(v(x1, 0, w), v(xm, topY(xm), 0), 0.007));
    parts.push(strut(v(x0, 0, -w), v(x0, 0, w), 0.007));
  }
  return merge(parts);
}

export default function Crane({ getState }: { getState: () => SceneState }) {
  const r = useMemo(() => {
    const yellow = new THREE.MeshStandardMaterial({ color: "#d9a92e", roughness: 0.5, metalness: 0.35, transparent: true });
    const grey = new THREE.MeshStandardMaterial({ color: "#a7a49d", roughness: 0.85, transparent: true });
    const white = new THREE.MeshStandardMaterial({ color: "#f2efe8", roughness: 0.4, transparent: true });
    const dark = new THREE.MeshStandardMaterial({ color: "#2b2f33", roughness: 0.4, metalness: 0.6, transparent: true });
    const load = new THREE.MeshPhysicalMaterial({
      color: "#9fc4c8",
      roughness: 0.1,
      metalness: 0.5,
      transparent: true,
    });
    const light = glowMaterial("#ff2a1a", 4);

    const mast = mastSection();
    const head = merge([
      boom(JIB, 0.17, 0.15, 18), // jib
      ...[-1, 1].map((s) => strut(v(0, 0, s * 0.075), v(-COUNTER, 0, s * 0.075), 0.02)), // counter-jib
      ...Array.from({ length: 6 }, (_, k) => strut(v(-k * 0.3, 0, -0.075), v(-k * 0.3, 0, 0.075), 0.01)),
      // cat-head: pyramid above the slewing ring
      ...[
        [-HALF, -HALF],
        [HALF, -HALF],
        [HALF, HALF],
        [-HALF, HALF],
      ].map(([x, z]) => strut(v(x, 0, z), v(0, 0.75, 0), 0.016)),
      // pendant ties from the apex to the jib and counter-jib
      strut(v(0, 0.75, 0), v(JIB * 0.62, 0.17 - 0.17 * 0.65 * 0.62, 0), 0.006),
      strut(v(0, 0.75, 0), v(-COUNTER, 0.02, 0), 0.006),
      box(0.2, 0.07, 0.2, 0, -0.035, 0), // slewing ring
    ]);
    const weights = merge([0, 1, 2].map((k) => box(0.12, 0.22, 0.2, -COUNTER + 0.08 + k * 0.125, -0.08, 0)));
    const cab = merge([box(0.13, 0.12, 0.13, 0.05, -0.09, 0.15)]);
    const cabGlass = box(0.012, 0.08, 0.11, 0.12, -0.08, 0.15);
    const trolley = box(0.1, 0.03, 0.16, 0, -0.02, 0);
    const cable = box(0.005, 1, 0.005, 0, -0.5, 0);
    const hook = merge([box(0.05, 0.06, 0.03, 0, -0.03, 0)]);
    const panel = box(0.34, 0.2, 0.012, 0, -0.17, 0);
    const lamp = new THREE.SphereGeometry(0.03, 10, 8);
    const sleeve = merge(
      [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ].map(([sx, sz]) => box(0.022, 0.42, 0.022, sx * (HALF + 0.025), -0.21, sz * (HALF + 0.025)))
    );

    const base = box(0.44, 0.06, 0.44, 0, 0.03, 0);

    return { yellow, grey, white, dark, load, light, mast, head, weights, cab, cabGlass, trolley, cable, hook, panel, lamp, sleeve, base };
  }, []);

  useEffect(
    () => () => {
      Object.values(r).forEach((o) => (o as { dispose?: () => void }).dispose?.());
    },
    [r]
  );

  const mastRef = useRef<THREE.InstancedMesh>(null);
  const headRef = useRef<THREE.Group>(null);
  const slewRef = useRef<THREE.Group>(null);
  const trolleyRef = useRef<THREE.Group>(null);
  const cableRef = useRef<THREE.Mesh>(null);
  const hookRef = useRef<THREE.Group>(null);
  const groupRef = useRef<THREE.Group>(null);

  const anim = useMemo(() => {
    const s = getState();
    const top = Math.min(s.structure, TOTAL_FLOORS) * FLOOR_H + 1.3;
    return { top: Math.max(1.6, top), fade: s.build < 0.995 ? 1 : 0, sections: -1 };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tmp = useMemo(() => new THREE.Matrix4(), []);

  useFrame(({ clock }, dt) => {
    const st = getState();
    const a = anim;
    const t = clock.elapsedTime;

    a.fade = damp(a.fade, st.build < 0.995 ? 1 : 0, 2.5, dt);
    const g = groupRef.current;
    if (!g) return;
    g.visible = a.fade > 0.01;
    if (!g.visible) return;
    for (const m of [r.yellow, r.grey, r.white, r.dark, r.load]) m.opacity = a.fade;
    r.light.opacity = a.fade;

    // the mast climbs with the concrete frame, staying ~4 floors above the working deck
    const target = Math.max(1.6, Math.min(st.structure, TOTAL_FLOORS) * FLOOR_H + 1.3);
    a.top = damp(a.top, target, 3, dt);

    const mast = mastRef.current;
    if (mast) {
      const whole = Math.min(MAX_SECTIONS - 1, Math.floor(a.top / SECTION));
      if (whole !== a.sections) {
        for (let i = 0; i < whole; i++) {
          tmp.makeTranslation(0, i * SECTION, 0);
          mast.setMatrixAt(i, tmp);
        }
        a.sections = whole;
      }
      // one telescoping section slides inside the climbing frame to meet the head exactly
      tmp.makeTranslation(0, Math.max(0, a.top - SECTION), 0);
      mast.setMatrixAt(whole, tmp);
      mast.count = whole + 1;
      mast.instanceMatrix.needsUpdate = true;
    }

    if (headRef.current) headRef.current.position.y = a.top;
    if (slewRef.current) slewRef.current.rotation.y = 2.2 + Math.sin(t * 0.13) * 0.85 + Math.sin(t * 0.05) * 0.3;
    const reach = 1.1 + (Math.sin(t * 0.21) * 0.5 + 0.5) * 2.9;
    if (trolleyRef.current) trolleyRef.current.position.x = reach;
    const drop = 0.35 + (Math.sin(t * 0.31 + 1.2) * 0.5 + 0.5) * 0.9;
    if (cableRef.current) cableRef.current.scale.y = drop;
    if (hookRef.current) {
      hookRef.current.position.y = -drop;
      hookRef.current.rotation.y = Math.sin(t * 0.4) * 0.5;
      hookRef.current.rotation.z = Math.sin(t * 0.9) * 0.03;
    }
    const flash = (t % 1.2) < 0.5 ? 1 : 0.05;
    r.light.color.setRGB(4 * flash, 0.18 * flash, 0.1 * flash);
  });

  return (
    <group ref={groupRef} position={POS}>
      <instancedMesh
        ref={mastRef}
        args={[r.mast, r.yellow, MAX_SECTIONS]}
        castShadow
        receiveShadow
        frustumCulled={false}
      />
      <mesh geometry={r.base} material={r.grey} receiveShadow />
      <group ref={headRef}>
        <mesh geometry={r.sleeve} material={r.dark} />
        <group ref={slewRef}>
          <mesh geometry={r.head} material={r.yellow} castShadow />
          <mesh geometry={r.weights} material={r.grey} castShadow />
          <mesh geometry={r.cab} material={r.white} castShadow />
          <mesh geometry={r.cabGlass} material={r.dark} />
          <mesh geometry={r.lamp} material={r.light} position={[0, 0.78, 0]} />
          <mesh geometry={r.lamp} material={r.light} position={[JIB, 0.08, 0]} />
          <mesh geometry={r.lamp} material={r.light} position={[-COUNTER, 0.05, 0]} />
          <group ref={trolleyRef}>
            <mesh geometry={r.trolley} material={r.dark} />
            <mesh ref={cableRef} geometry={r.cable} material={r.dark} />
            <group ref={hookRef}>
              <mesh geometry={r.hook} material={r.yellow} />
              <mesh geometry={r.panel} material={r.load} castShadow />
            </group>
          </group>
        </group>
      </group>
    </group>
  );
}
