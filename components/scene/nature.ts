import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng } from "./textures";

/* ------------------------------------------------------------------------------------------ */
/* Noise                                                                                       */
/* ------------------------------------------------------------------------------------------ */

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}
function valueNoise(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x: number, y: number, octaves = 4) {
  let s = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < octaves; i++) {
    s += valueNoise(x * f, y * f) * amp;
    f *= 2.03;
    amp *= 0.5;
  }
  return s;
}
const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/* ------------------------------------------------------------------------------------------ */
/* Desert                                                                                      */
/* ------------------------------------------------------------------------------------------ */

export const DESERT = { inner: 56, outer: 760 };

/**
 * Open sand around the city that swells into real dunes toward the horizon. Dunes are wind
 * ridges (sharp crest, gentle back slope), warped by noise so no two look alike. The creek
 * keeps a carved channel all the way out so the water never disappears under sand.
 */
export function desertHeight(x: number, z: number, creek: { z0: number; z1: number }) {
  const r = Math.hypot(x, z);
  const zc = (creek.z0 + creek.z1) / 2;
  const half = (creek.z1 - creek.z0) / 2;

  // gentle undulation in the near desert, kept clear of the city's square ground
  const near = fbm(x * 0.035, z * 0.035) * 0.35 * smoothstep(88, 120, r);

  // wind ridges: a sawtooth along the wind direction, warped by large-scale noise
  const warp = fbm(x * 0.006 + 3.1, z * 0.006 - 1.7, 3) * 7;
  const along = (x * 0.82 + z * 0.57) * 0.032 + warp;
  const saw = along - Math.floor(along); // 0 → 1
  const ridge = saw < 0.7 ? smoothstep(0, 0.7, saw) : 1 - smoothstep(0.7, 1, saw); // long windward slope, steeper slip face
  const size = 0.45 + fbm(x * 0.01, z * 0.01, 3) * 0.9;
  const dunes = Math.pow(ridge, 1.6) * size * 9 * smoothstep(150, 320, r);

  let h = near + dunes + fbm(x * 0.09, z * 0.09, 2) * 0.25 * smoothstep(100, 200, r);

  // carve the creek channel and its banks out to the horizon
  const bank = Math.abs(z - zc) - half;
  if (x > 40 || x < -40) h *= smoothstep(0.5, 10 + Math.abs(x) * 0.04, bank);
  return h;
}

export function createDesert(creek: { z0: number; z1: number }) {
  const g = new THREE.RingGeometry(DESERT.inner, DESERT.outer, 170, 80);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);

  const flat = new THREE.Color("#e2d0b0"); // matches the city ground's desert edge
  const sand = new THREE.Color("#dcbc8c");
  const crest = new THREE.Color("#efdcb8");
  const trough = new THREE.Color("#c39a68");
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let z = pos.getZ(i);
    // pack rings densely near the city and sparsely at the horizon
    const r = Math.hypot(x, z);
    const t = Math.min(1, Math.max(0, (r - DESERT.inner) / (DESERT.outer - DESERT.inner)));
    const r2 = DESERT.inner + (DESERT.outer - DESERT.inner) * Math.pow(t, 1.9);
    x *= r2 / r;
    z *= r2 / r;
    const h = desertHeight(x, z, creek);
    pos.setXYZ(i, x, h - 0.04, z);
    uv.setXY(i, x * 0.05, z * 0.05);

    const k = Math.min(1, h / 12);
    c.copy(flat).lerp(sand, smoothstep(100, 220, r2));
    if (k > 0.55) c.lerp(crest, (k - 0.55) / 0.45 * 0.7);
    else c.lerp(trough, (0.55 - k) * 0.35 * smoothstep(160, 260, r2));
    const n = (fbm(x * 0.2, z * 0.2, 2) - 0.5) * 0.08;
    colors[i * 3] = c.r + n;
    colors[i * 3 + 1] = c.g + n;
    colors[i * 3 + 2] = c.b + n * 0.8;
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------------------------------ */
/* Date palms                                                                                  */
/* ------------------------------------------------------------------------------------------ */

const PALM_H = 0.6;
const LEAN = 0.05;

/** Slightly curved trunk with leaf-scar bands, vertex-coloured. */
export function palmTrunkGeometry() {
  const g = new THREE.CylinderGeometry(0.011, 0.02, PALM_H, 7, 10, true);
  g.translate(0, PALM_H / 2, 0);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  const a = new THREE.Color("#7d6a50");
  const b = new THREE.Color("#5b4a37");
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = y / PALM_H;
    pos.setX(i, pos.getX(i) + LEAN * t * t);
    c.copy(a).lerp(b, Math.sin(y * 160) * 0.5 + 0.5 > 0.7 ? 0.6 : 0.1);
    colors.set([c.r, c.g, c.b], i * 3);
  }
  g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

/** A crown of arching fronds: each a bent strip carrying the cut-out frond texture. */
export function palmCrownGeometry() {
  const rand = rng(77);
  const parts: THREE.BufferGeometry[] = [];
  const count = 16;
  for (let k = 0; k < count; k++) {
    const L = 0.3 + rand() * 0.1;
    const W = 0.1;
    const young = k < 3;
    const a0 = young ? 1.1 + rand() * 0.3 : 0.25 + rand() * 0.55; // launch angle
    const droop = young ? 0.4 : 2.2 + rand() * 1.8;
    const p = new THREE.PlaneGeometry(W, L, 1, 5);
    const pos = p.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const w = pos.getX(i);
      const t = pos.getY(i) + L / 2; // 0 at the base → L at the tip
      const x = t * Math.cos(a0);
      const y = t * Math.sin(a0) - droop * t * t;
      // leaflets fold up into a shallow V along the rib
      pos.setXYZ(i, x, y + Math.abs(w) * 0.35, w);
    }
    p.rotateY((k / count) * Math.PI * 2 + rand() * 0.3);
    p.translate(LEAN, PALM_H, 0);
    p.computeVertexNormals();
    parts.push(p);
  }
  const out = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return out;
}

/** Shared clock for everything that moves in the wind. */
export const wind = { uTime: { value: 0 } };

/** Patch a material so instanced palms sway, each with its own phase, more toward the top. */
export function withWindSway<T extends THREE.Material>(m: T, key: string) {
  m.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = wind.uTime;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nuniform float uTime;")
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
#ifdef USE_INSTANCING
  vec2 ip = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
#else
  vec2 ip = vec2(0.0);
#endif
  float ph = ip.x * 1.3 + ip.y * 0.9;
  float sway = smoothstep(0.15, 0.75, position.y);
  float flutter = length(position.xz - vec2(${LEAN.toFixed(3)}, 0.0));
  transformed.x += (sin(uTime * 1.2 + ph) * 0.016 + sin(uTime * 2.7 + ph * 1.7) * 0.005) * sway;
  transformed.z += cos(uTime * 1.0 + ph) * 0.011 * sway;
  transformed.y += sin(uTime * 4.0 + ph + flutter * 30.0) * 0.006 * flutter * 3.0;`
      );
  };
  m.customProgramCacheKey = () => key;
  return m;
}
