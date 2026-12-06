"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { rng } from "./textures";

/** One wing: a thin swept triangle from the body out to the tip. */
function wingGeometry(side: 1 | -1) {
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    "position",
    new THREE.Float32BufferAttribute([0, 0, -0.025, 0, 0, 0.03, side * 0.16, 0, -0.03], 3)
  );
  g.computeVertexNormals();
  return g;
}

/**
 * A loose flock of seabirds circling high over the Creek. Each bird glides on its own orbit
 * and flaps every few seconds; wings are two instanced meshes (one draw call each).
 */
export default function Birds({ count }: { count: number }) {
  const left = useRef<THREE.InstancedMesh>(null);
  const right = useRef<THREE.InstancedMesh>(null);
  const r = useMemo(() => {
    const rand = rng(91);
    const birds = Array.from({ length: 14 }, () => ({
      cx: -6 + rand() * 18,
      cz: 2 + rand() * 14,
      radius: 3 + rand() * 6,
      y: 9 + rand() * 9,
      speed: (0.12 + rand() * 0.1) * (rand() < 0.5 ? 1 : -1),
      phase: rand() * Math.PI * 2,
      flap: 5 + rand() * 3,
      scale: 0.8 + rand() * 0.5,
    }));
    const mat = new THREE.MeshBasicMaterial({ color: "#3b3631", side: THREE.DoubleSide, fog: true });
    return { birds, mat, gl: wingGeometry(-1), gr: wingGeometry(1) };
  }, []);

  useEffect(
    () => () => {
      r.gl.dispose();
      r.gr.dispose();
      r.mat.dispose();
    },
    [r]
  );

  const m = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  const s = useMemo(() => new THREE.Vector3(), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const L = left.current;
    const R = right.current;
    if (!L || !R) return;
    for (let i = 0; i < count; i++) {
      const b = r.birds[i];
      const a = b.phase + t * b.speed;
      p.set(b.cx + Math.cos(a) * b.radius, b.y + Math.sin(t * 0.3 + b.phase) * 0.4, b.cz + Math.sin(a) * b.radius);
      const heading = -a + (b.speed > 0 ? 0 : Math.PI);
      // flap in bursts, glide in between
      const burst = Math.max(0, Math.sin(t * 0.5 + b.phase * 3));
      const wing = Math.sin(t * b.flap + b.phase) * 0.55 * burst + 0.12;
      s.setScalar(b.scale);
      e.set(0, heading, wing);
      L.setMatrixAt(i, m.compose(p, q.setFromEuler(e), s));
      e.set(0, heading, -wing);
      R.setMatrixAt(i, m.compose(p, q.setFromEuler(e), s));
    }
    L.count = R.count = count;
    L.instanceMatrix.needsUpdate = true;
    R.instanceMatrix.needsUpdate = true;
  });

  return (
    <>
      <instancedMesh ref={left} args={[r.gl, r.mat, 14]} frustumCulled={false} />
      <instancedMesh ref={right} args={[r.gr, r.mat, 14]} frustumCulled={false} />
    </>
  );
}
