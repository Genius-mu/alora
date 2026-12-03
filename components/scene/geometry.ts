import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { TOTAL_FLOORS } from "@/lib/data";
import { FACADE_PANES, FACADE_ROWS, PANE_W, rng } from "./textures";

export const FLOOR_H = 0.32;
export const SLAB_H = 0.045;
export const TOWER_H = TOTAL_FLOORS * FLOOR_H;
export const PODIUM_FLOORS = 3;
export const PODIUM = { width: 3.6, depth: 2.8 };

export type FloorSpec = { y: number; width: number; depth: number; rot: number; podium: boolean };

export function floorSpecs(): FloorSpec[] {
  return Array.from({ length: TOTAL_FLOORS }, (_, i) => {
    if (i < PODIUM_FLOORS) {
      return { y: i * FLOOR_H, ...PODIUM, rot: 0, podium: true };
    }
    const t = (i - PODIUM_FLOORS) / (TOTAL_FLOORS - PODIUM_FLOORS - 1);
    return {
      y: i * FLOOR_H,
      width: 2.3 - t * 0.6, // gentle taper
      depth: 1.55 - t * 0.4,
      rot: t * Math.PI * 0.32, // the twist
      podium: false,
    };
  });
}

/** A box translated to (x, y, z), optionally painted with a vertex colour. */
export function box(
  w: number,
  h: number,
  d: number,
  x = 0,
  y = 0,
  z = 0,
  color?: THREE.ColorRepresentation
) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.translate(x, y, z);
  if (color !== undefined) paint(g, color);
  return g;
}

export function paint(g: THREE.BufferGeometry, color: THREE.ColorRepresentation) {
  const c = new THREE.Color(color);
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(arr, i * 3);
  g.setAttribute("color", new THREE.BufferAttribute(arr, 3));
  return g;
}

export function merge(geos: THREE.BufferGeometry[]) {
  const out = mergeGeometries(geos, false)!;
  geos.forEach((g) => g.dispose());
  return out;
}

/** Corners of a w × d footprint, counter-clockwise from above, starting front-left. */
function corners(w: number, d: number): [number, number][] {
  return [
    [-w / 2, d / 2],
    [w / 2, d / 2],
    [w / 2, -d / 2],
    [-w / 2, -d / 2],
  ];
}

/**
 * Four outward-facing walls around a w × d footprint, from y = 0 to y = h, without caps.
 * `u` runs continuously around the perimeter so a texture wraps the corners cleanly.
 */
export function perimeterBand(
  w: number,
  d: number,
  h: number,
  uv: (perimeterDistance: number, top: boolean) => [number, number]
) {
  const pos: number[] = [];
  const nor: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  const cs = corners(w, d);
  let s = 0;
  for (let k = 0; k < 4; k++) {
    const [ax, az] = cs[k];
    const [bx, bz] = cs[(k + 1) % 4];
    const len = Math.hypot(bx - ax, bz - az);
    const nx = -(bz - az) / len;
    const nz = (bx - ax) / len;
    const base = pos.length / 3;
    pos.push(ax, 0, az, bx, 0, bz, bx, h, bz, ax, h, az);
    for (let v = 0; v < 4; v++) nor.push(nx, 0, nz);
    uvs.push(...uv(s, false), ...uv(s + len, false), ...uv(s + len, true), ...uv(s, true));
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    s += len;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  return g;
}

const GLASS_H = FLOOR_H - SLAB_H;

/** The glazed band of one floor. Its UVs pick a facade variant row and a random pane shift. */
export function glassGeometry(f: FloorSpec, i: number) {
  const rand = rng(1000 + i * 7);
  const row = Math.floor(rand() * FACADE_ROWS);
  const shift = Math.floor(rand() * FACADE_PANES) / FACADE_PANES; // whole panes, keeps mullions aligned
  const vLo = 1 - (row + 1) / FACADE_ROWS + 0.002;
  const vHi = 1 - row / FACADE_ROWS - 0.002;
  const span = FACADE_PANES * PANE_W;
  return perimeterBand(f.width, f.depth, GLASS_H, (s, top) => [s / span + shift, top ? vHi : vLo]);
}

/** Concrete frame of one floor: slab, lift core and perimeter columns, vertex-coloured. */
export function structureGeometry(f: FloorSpec) {
  const h = GLASS_H;
  const parts = [
    box(f.width + 0.12, SLAB_H, f.depth + 0.12, 0, SLAB_H / 2, 0, "#ece6dc"),
    box(f.width * 0.34, h, f.depth * 0.42, 0, SLAB_H + h / 2, 0, "#a9a399"),
  ];
  const cw = 0.055;
  const xs = f.podium ? [-1, -0.5, 0, 0.5, 1] : [-1, 0, 1];
  for (const sx of xs)
    for (const sz of [-1, 1]) {
      parts.push(
        box(cw, h, cw, sx * (f.width / 2 - 0.08), SLAB_H + h / 2, sz * (f.depth / 2 - 0.08), "#d8d1c5")
      );
    }
  return merge(parts);
}

/** Vertical aluminium fins on every second mullion, plus crisp corner posts. */
export function finGeometry(f: FloorSpec) {
  const h = GLASS_H;
  const out = 0.042;
  const parts: THREE.BufferGeometry[] = [];
  const cs = corners(f.width, f.depth);
  const step = PANE_W * 2;
  let s0 = 0;
  for (let k = 0; k < 4; k++) {
    const [ax, az] = cs[k];
    const [bx, bz] = cs[(k + 1) % 4];
    const len = Math.hypot(bx - ax, bz - az);
    const dx = (bx - ax) / len;
    const dz = (bz - az) / len;
    const nx = -dz;
    const nz = dx;
    const alongX = Math.abs(dx) > 0.5;
    // first fin position on this face that lands on a mullion line of the wrapped texture
    const first = Math.ceil(s0 / step) * step - s0;
    for (let s = first; s < len - 0.06; s += step) {
      if (s < 0.06) continue;
      const x = ax + dx * s + nx * (out / 2);
      const z = az + dz * s + nz * (out / 2);
      parts.push(alongX ? box(0.014, h, out, x, SLAB_H + h / 2, z) : box(out, h, 0.014, x, SLAB_H + h / 2, z));
    }
    parts.push(box(0.05, h, 0.05, ax, SLAB_H + h / 2, az));
    s0 += len;
  }
  return merge(parts);
}
