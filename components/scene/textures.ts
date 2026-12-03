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
      sp.addColorStop(0, "#56625f");
      sp.addColorStop(1, "#414b4a");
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
      if (roll < 0.22) {
        // sheer curtains drawn
        g.addColorStop(0, shade("#d2cdc1"));
        g.addColorStop(1, shade("#bcb8ad"));
      } else if (roll < 0.4) {
        // deep interior
        g.addColorStop(0, shade("#5f7477"));
        g.addColorStop(1, shade("#748a8c"));
      } else {
        g.addColorStop(0, shade("#88a2a6"));
        g.addColorStop(1, shade("#a4bcbf"));
      }
      a.fillStyle = g;
      a.fillRect(gx, gy, gw, gh);
      if (roll < 0.22) {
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
      const bottom = Math.round(255 * level * (roll < 0.22 ? 0.85 : 0.55));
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

/** One texture repeat covers CONTEXT_COLS windows by CONTEXT_ROWS storeys. */
export const CONTEXT_COLS = 8;
export const CONTEXT_ROWS = 8;
export const CONTEXT_CELL_W = 0.28;
export const CONTEXT_CELL_H = 0.3;

export function createContextTextures() {
  const S = 1024;
  const cw = S / CONTEXT_COLS;
  const ch = S / CONTEXT_ROWS;
  const [ac, a] = makeCanvas(S, S);
  const [ec, e] = makeCanvas(S, S);
  const rand = rng(23);

  a.fillStyle = "#f3eee6";
  a.fillRect(0, 0, S, S);
  e.fillStyle = "#000";
  e.fillRect(0, 0, S, S);

  const lamps = ["#ffd29a", "#ffdcae", "#ffe6c4", "#ffc884"];

  for (let r = 0; r < CONTEXT_ROWS; r++) {
    for (let c = 0; c < CONTEXT_COLS; c++) {
      const x = c * cw + 22;
      const y = r * ch + 26;
      const w = cw - 44;
      const h = ch - 52;
      // slab line
      a.fillStyle = "#ddd5c8";
      a.fillRect(c * cw, r * ch + ch - 10, cw, 6);
      // window
      const roll = rand();
      a.fillStyle = roll < 0.18 ? "#a9aca4" : roll < 0.3 ? "#56666a" : "#6f8487";
      a.fillRect(x, y, w, h);
      a.fillStyle = "rgba(255,255,255,0.18)";
      a.fillRect(x, y, w, 4);
      if (rand() < 0.42) {
        const lamp = lamps[Math.floor(rand() * lamps.length)];
        const g = e.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, lamp);
        g.addColorStop(1, `${lamp}88`);
        e.fillStyle = g;
        e.fillRect(x, y, w, h);
      }
    }
  }
  return { map: toTexture(ac, true), emissive: toTexture(ec, true) };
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
