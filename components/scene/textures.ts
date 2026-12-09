import * as THREE from "three";

// Every texture in the scene is drawn here on a <canvas>: no image downloads, and the
// lit-window patterns stay deterministic between renders.

/** Small seeded PRNG (mulberry32) so layouts and lit windows don't change on reload. */
export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function toTexture(c: HTMLCanvasElement, srgb: boolean, anisotropy = 8) {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = anisotropy;
  t.needsUpdate = true;
  return t;
}

/* ------------------------------------------------------------------------------------------ */
/* Tower curtain wall                                                                          */
/* ------------------------------------------------------------------------------------------ */

/**
 * The tower facade atlas: FACADE_ROWS floor variants stacked vertically, FACADE_PANES glass
 * panes across one texture repeat. The geometry picks a row per floor through its UVs.
 */
export const FACADE_ROWS = 8;
export const FACADE_PANES = 8;
/** Width of one glass pane in world units. */
export const PANE_W = 0.16;

export type FacadeTextures = {
  /** sRGB albedo: aluminium mullions, spandrels, glass tint, curtains. */
  map: THREE.Texture;
  /** Linear data: R = lit-window amount, G = vision-glass mask, B = lamp warmth. */
  data: THREE.Texture;
};

export function createFacadeTextures(): FacadeTextures {
  const S = 1024;
  const rowH = S / FACADE_ROWS;
  const paneW = S / FACADE_PANES;
  const [ac, a] = makeCanvas(S, S);
  const [dc, d] = makeCanvas(S, S);
  const rand = rng(11);

  const mullion = 6;
  const transom = 5;
  const spandrel = Math.round(rowH * 0.17);

  a.fillStyle = "#dcd6cb";
  a.fillRect(0, 0, S, S);
  d.fillStyle = "#000";
  d.fillRect(0, 0, S, S);

  for (let r = 0; r < FACADE_ROWS; r++) {
    for (let c = 0; c < FACADE_PANES; c++) {
      const x = c * paneW;
      const y = r * rowH;
      const gx = x + mullion / 2;
      const gy = y + transom / 2;
      const gw = paneW - mullion;
      const gh = rowH - spandrel - transom / 2;

      // spandrel: opaque fritted band that hides the slab edge
      const sp = a.createLinearGradient(0, y + rowH - spandrel, 0, y + rowH);
      sp.addColorStop(0, "#3f4a49");
      sp.addColorStop(1, "#30393a");
      a.fillStyle = sp;
      a.fillRect(gx, y + rowH - spandrel + 2, gw, spandrel - 4);

      // vision glass
      const roll = rand();
      const j = 0.92 + rand() * 0.14;
      const shade = (hex: string) => {
        const col = new THREE.Color(hex).multiplyScalar(j);
        return `#${col.getHexString()}`;
      };
      const g = a.createLinearGradient(0, gy, 0, gy + gh);
      if (roll < 0.2) {
        // sheer curtains drawn
        g.addColorStop(0, shade("#b7b2a6"));
        g.addColorStop(1, shade("#a29e93"));
      } else if (roll < 0.42) {
        // deep interior
        g.addColorStop(0, shade("#33464a"));
        g.addColorStop(1, shade("#435659"));
      } else {
        g.addColorStop(0, shade("#4c6468"));
        g.addColorStop(1, shade("#617a7d"));
      }
      a.fillStyle = g;
      a.fillRect(gx, gy, gw, gh);
      if (roll < 0.2) {
        // curtain folds
        a.globalAlpha = 0.12;
        a.fillStyle = "#6d675c";
        for (let f = gx + 6; f < gx + gw; f += 9 + rand() * 6) a.fillRect(f, gy, 2, gh);
        a.globalAlpha = 1;
      }

      // emissive data
      const lit = rand() < 0.4;
      const warm = Math.floor(rand() * 255);
      const level = lit ? (rand() < 0.3 ? 0.55 : 1) : 0;
      const top = Math.round(255 * level);
      const bottom = Math.round(255 * level * (roll < 0.2 ? 0.85 : 0.55));
      const lg = d.createLinearGradient(0, gy, 0, gy + gh);
      lg.addColorStop(0, `rgb(${top},255,${warm})`);
      lg.addColorStop(1, `rgb(${bottom},255,${warm})`);
      d.fillStyle = lg;
      d.fillRect(gx, gy, gw, gh);
    }
  }

  return { map: toTexture(ac, true), data: toTexture(dc, false) };
}

/* ------------------------------------------------------------------------------------------ */
/* Context buildings                                                                           */
/* ------------------------------------------------------------------------------------------ */

/** Facade styles for the surrounding city. One texture repeat = `cols` bays by `rows` storeys. */
export type ContextStyle = {
  cellW: number;
  cellH: number;
  cols: number;
  rows: number;
  map: THREE.Texture;
  emissive: THREE.Texture;
};

type Painter = (
  a: CanvasRenderingContext2D,
  e: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rand: () => number
) => void;

const LAMPS = ["#ffd29a", "#ffdcae", "#ffe6c4", "#ffc884"];

function contextStyle(seed: number, wall: string, cellW: number, paint: Painter): ContextStyle {
  const S = 1024;
  const cols = 8;
  const rows = 8;
  const cw = S / cols;
  const ch = S / rows;
  const [ac, a] = makeCanvas(S, S);
  const [ec, e] = makeCanvas(S, S);
  const rand = rng(seed);
  a.fillStyle = wall;
  a.fillRect(0, 0, S, S);
  e.fillStyle = "#000";
  e.fillRect(0, 0, S, S);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) paint(a, e, c * cw, r * ch, cw, ch, rand);
  return { cellW, cellH: 0.3, cols, rows, map: toTexture(ac, true), emissive: toTexture(ec, true) };
}

function lamp(e: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, rand: () => number) {
  const c = LAMPS[Math.floor(rand() * LAMPS.length)];
  const g = e.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, c);
  g.addColorStop(1, `${c}77`);
  e.fillStyle = g;
  e.fillRect(x, y, w, h);
}

export function createContextStyles() {
  // 0: rendered residential blocks with punched windows and balcony lines
  const residential = contextStyle(23, "#e8dcc8", 0.3, (a, e, x, y, w, h, rand) => {
    a.fillStyle = "#e2d8c8";
    a.fillRect(x, y + h - 12, w, 7);
    const wx = x + w * 0.2;
    const wy = y + h * 0.2;
    const ww = w * 0.6;
    const wh = h * 0.58;
    const roll = rand();
    a.fillStyle = roll < 0.2 ? "#7f8a8c" : roll < 0.45 ? "#4f5e63" : "#65767a";
    a.fillRect(wx, wy, ww, wh);
    a.fillStyle = "rgba(255,255,255,0.16)";
    a.fillRect(wx, wy, ww, 3);
    a.fillStyle = "#d9cfbf";
    a.fillRect(wx + ww / 2 - 1, wy, 3, wh);
    if (rand() < 0.22) lamp(e, wx, wy, ww, wh, rand);
  });
  // 1: glass towers with spandrel bands
  const glass = contextStyle(31, "#c9d0cf", 0.2, (a, e, x, y, w, h, rand) => {
    const sp = Math.round(h * 0.2);
    const g = a.createLinearGradient(0, y, 0, y + h - sp);
    const j = 0.9 + rand() * 0.15;
    const tone = (hex: string) => `#${new THREE.Color(hex).multiplyScalar(j).getHexString()}`;
    g.addColorStop(0, tone("#5a7176"));
    g.addColorStop(1, tone("#6e868a"));
    a.fillStyle = g;
    a.fillRect(x + 2, y + 2, w - 4, h - sp - 2);
    a.fillStyle = "#3f4e52";
    a.fillRect(x + 2, y + h - sp + 2, w - 4, sp - 4);
    if (rand() < 0.28) lamp(e, x + 2, y + 2, w - 4, h - sp - 2, rand);
  });
  // 2: offices with continuous ribbon windows
  const office = contextStyle(47, "#e2ded7", 0.3, (a, e, x, y, w, h, rand) => {
    const top = y + h * 0.18;
    const gh = h * 0.5;
    a.fillStyle = "#3e555b";
    a.fillRect(x, top, w, gh);
    a.fillStyle = "rgba(255,255,255,0.14)";
    a.fillRect(x, top, w, 3);
    a.fillStyle = "#c9cfcd";
    a.fillRect(x, top, 3, gh);
    if (rand() < 0.18) {
      e.fillStyle = "#fff1d9";
      e.fillRect(x, top, w, gh);
    }
  });
  return [residential, glass, office];
}

/* ------------------------------------------------------------------------------------------ */
/* Water ripples and the climbing screen                                                       */
/* ------------------------------------------------------------------------------------------ */

/** Streaky noise: its red channel nudges the creek's reflection like a light breeze. */
export function createRippleTexture() {
  const S = 256;
  const [c, x] = makeCanvas(S, S);
  const rand = rng(5);
  x.fillStyle = "rgb(128,128,128)";
  x.fillRect(0, 0, S, S);
  for (let i = 0; i < 900; i++) {
    const v = Math.floor(70 + rand() * 120);
    x.fillStyle = `rgba(${v},${v},${v},0.35)`;
    const px = rand() * S;
    const py = rand() * S;
    const rw = 6 + rand() * 30;
    const rh = 1 + rand() * 2.5;
    // draw wrapped so the texture tiles
    for (const ox of [-S, 0, S])
      for (const oy of [-S, 0, S]) {
        x.beginPath();
        x.ellipse(px + ox, py + oy, rw, rh, 0, 0, Math.PI * 2);
        x.fill();
      }
  }
  const t = toTexture(c, false, 4);
  t.repeat.set(6, 40);
  return t;
}

/** Ribbed panels of the self-climbing safety screen wrapped around the top floors. */
export function createScreenTexture() {
  const [c, x] = makeCanvas(128, 256);
  x.fillStyle = "#3d474e";
  x.fillRect(0, 0, 128, 256);
  for (let y = 0; y < 256; y += 16) {
    x.fillStyle = "#56626a";
    x.fillRect(0, y, 128, 3);
  }
  x.fillStyle = "#c7a24a";
  x.fillRect(0, 0, 128, 10);
  x.fillRect(0, 246, 128, 10);
  for (let px = 0; px < 128; px += 64) {
    x.fillStyle = "#2f373d";
    x.fillRect(px, 0, 3, 256);
  }
  const t = toTexture(c, true, 4);
  return t;
}

/* ------------------------------------------------------------------------------------------ */
/* Nature: water normals, sand detail, palm fronds                                             */
/* ------------------------------------------------------------------------------------------ */

/** Turn a tileable height function into a tangent-space normal map. */
function normalMapFrom(S: number, height: (u: number, v: number) => number, strength: number, repeat: number) {
  const [c, x] = makeCanvas(S, S);
  const img = x.createImageData(S, S);
  const h = new Float32Array(S * S);
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) h[j * S + i] = height(i / S, j / S);
  const at = (i: number, j: number) => h[((j + S) % S) * S + ((i + S) % S)];
  for (let j = 0; j < S; j++)
    for (let i = 0; i < S; i++) {
      const dx = (at(i + 1, j) - at(i - 1, j)) * strength;
      const dy = (at(i, j + 1) - at(i, j - 1)) * strength;
      const l = Math.hypot(dx, dy, 1);
      const o = (j * S + i) * 4;
      img.data[o] = ((-dx / l) * 0.5 + 0.5) * 255;
      img.data[o + 1] = ((-dy / l) * 0.5 + 0.5) * 255;
      img.data[o + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      img.data[o + 3] = 255;
    }
  x.putImageData(img, 0, 0);
  const t = toTexture(c, false, 8);
  t.repeat.set(repeat, repeat);
  return t;
}

/** Small wind-driven wavelets: a sum of tileable travelling sines at many angles. */
export function createWaterNormalTexture() {
  const rand = rng(21);
  const waves = Array.from({ length: 34 }, () => {
    const kx = Math.round((rand() - 0.5) * 22) || 1;
    const ky = Math.round((rand() - 0.5) * 22);
    return { kx, ky, a: Math.pow(Math.hypot(kx, ky), -1.4), p: rand() * Math.PI * 2 };
  });
  const TAU = Math.PI * 2;
  return normalMapFrom(256, (u, v) => waves.reduce((s, w) => s + Math.sin(TAU * (w.kx * u + w.ky * v) + w.p) * w.a, 0), 4, 1);
}

/** Wind ripples in sand: fine parallel crests, broken up with a little noise. */
export function createSandNormalTexture() {
  const rand = rng(33);
  const TAU = Math.PI * 2;
  const bumps = Array.from({ length: 10 }, () => ({ kx: Math.floor(rand() * 5) + 1, ky: Math.floor(rand() * 5), p: rand() * TAU }));
  return normalMapFrom(
    256,
    (u, v) => {
      const warp = bumps.reduce((s, b) => s + Math.sin(TAU * (b.kx * u + b.ky * v) + b.p), 0) * 0.04;
      const ripple = Math.sin(TAU * (14 * v + 3 * u + warp * 6));
      return Math.pow(ripple * 0.5 + 0.5, 1.6) + warp;
    },
    4,
    1
  );
}

/** A single palm frond: central rib with drooping leaflets, drawn with alpha for cut-out. */
export function createFrondTexture() {
  const W = 128;
  const H = 512;
  const [c, x] = makeCanvas(W, H);
  const rand = rng(51);
  x.clearRect(0, 0, W, H);
  x.lineCap = "round";
  // rib runs from the base (bottom) to the tip (top)
  for (let y = H - 8; y > 10; y -= 7) {
    const t = 1 - y / H; // 0 at base → 1 at tip
    const len = (W / 2 - 4) * Math.sin(Math.min(1, t * 1.25) * Math.PI) * (0.85 + rand() * 0.25);
    for (const side of [-1, 1]) {
      const shade = 70 + Math.floor(rand() * 40);
      x.strokeStyle = `rgb(${shade - 20},${shade + 40},${shade - 35})`;
      x.lineWidth = 2.2 + rand() * 1.4;
      x.beginPath();
      x.moveTo(W / 2, y);
      x.quadraticCurveTo(W / 2 + side * len * 0.5, y - 10, W / 2 + side * len, y - 20 - rand() * 14);
      x.stroke();
    }
  }
  x.strokeStyle = "#6d6a3c";
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(W / 2, H);
  x.lineTo(W / 2, 6);
  x.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
