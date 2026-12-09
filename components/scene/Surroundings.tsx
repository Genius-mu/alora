"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { SceneState } from "@/lib/story";
import { QUALITY, type Quality } from "./quality";
import { box, merge, paint } from "./geometry";
import {
  createContextStyles,
  createFrondTexture,
  createSandNormalTexture,
  createWaterNormalTexture,
  rng,
  type ContextStyle,
} from "./textures";
import { createDesert, palmCrownGeometry, palmTrunkGeometry, wind, withWindSway } from "./nature";
import { theme } from "@/lib/theme";

const damp = THREE.MathUtils.damp;

const PITCH = 5.2; // city grid spacing
const ROAD = 1.1;
const INNER = PITCH - ROAD;
export const CREEK = { z0: 3.6, z1: 13.0 };
const EXTENT = 60; // the ground texture covers [-EXTENT, EXTENT] on x and z

type Rect = { x: number; z: number; w: number; d: number };
/** style: 0 residential, 1 glass tower, 2 office */
type Lot = Rect & { h: number; tint: string; style: 0 | 1 | 2 };

const STOREY = 0.3;
const TINTS = ["#d8c4a2", "#cdb48f", "#e2d2b6", "#bfae96", "#c9b59a", "#a8998a", "#d4bd9b", "#b7a58c", "#9c9286"];
const GLASSY = ["#d2d5d6", "#c3c9cc", "#b9c0c3"];
const pick = <T,>(arr: T[], rand: () => number) => arr[Math.floor(rand() * arr.length)];

function cityLayout() {
  const rand = rng(7);
  const lots: Lot[] = [];
  const parks: Rect[] = [];
  const blocks: Rect[] = [];
  const snap = (h: number) => Math.max(1, Math.round(h / STOREY)) * STOREY;

  for (let gx = -11; gx <= 11; gx++)
    for (let gz = -11; gz <= 11; gz++) {
      const cx = gx * PITCH;
      const cz = gz * PITCH;
      const dist = Math.hypot(cx, cz);
      if (dist > 56) continue;
      if (cz + INNER / 2 > CREEK.z0 - 0.5 && cz - INNER / 2 < CREEK.z1 + 0.5) continue;
      if (gx === 0 && gz === 0) continue; // Alora's own plot
      blocks.push({ x: cx, z: cz, w: INNER, d: INNER });
      if (dist < 44 && rand() < 0.14) {
        parks.push({ x: cx, z: cz, w: INNER, d: INNER });
        continue;
      }
      if (rand() < 0.07) continue; // open plaza / surface parking
      const roll = rand();
      const subs: [number, number, number, number][] =
        roll < 0.28
          ? [[0, 0, 1, 1]]
          : roll < 0.62
            ? rand() < 0.5
              ? [
                  [-0.25, 0, 0.5, 1],
                  [0.25, 0, 0.5, 1],
                ]
              : [
                  [0, -0.25, 1, 0.5],
                  [0, 0.25, 1, 0.5],
                ]
            : [
                [-0.25, -0.25, 0.5, 0.5],
                [0.25, -0.25, 0.5, 0.5],
                [-0.25, 0.25, 0.5, 0.5],
                [0.25, 0.25, 0.5, 0.5],
              ];
      for (const [ox, oz, fw, fd] of subs) {
        let w = INNER * fw - 0.55 - rand() * 0.35;
        let d = INNER * fd - 0.55 - rand() * 0.35;
        // keep the neighbourhood low so Alora reads as the landmark
        let h = dist < 12 ? 0.6 + rand() * 0.9 : dist < 26 ? 0.6 + rand() * 1.8 : 0.9 + rand() * 2.7;
        let style: Lot["style"] = rand() < 0.25 ? 2 : 0;
        if (dist > 15 && rand() < 0.09) {
          h = 3.6 + rand() * 4;
          w *= 0.7;
          d *= 0.7;
          style = rand() < 0.7 ? 1 : 2;
        }
        lots.push({
          x: cx + ox * INNER,
          z: cz + oz * INNER,
          w,
          d,
          h: snap(h),
          style,
          tint: style === 0 ? pick(TINTS, rand) : pick(GLASSY, rand),
        });
      }
    }

  // far skyline: hazy silhouettes, with a denser downtown cluster toward the sunset
  const far: Lot[] = [];
  // only the downtown cluster: lone boxes scattered in open desert read as fake
  for (let i = 0; i < 34; i++) {
    const downtown = true;
    const ang = downtown ? 0.55 + (rand() - 0.5) * 0.5 : rand() * Math.PI * 2;
    const dist = downtown ? 95 + rand() * 30 : 68 + rand() * 70;
    const tall = downtown ? rand() < 0.55 : rand() < 0.08;
    const h = tall ? 8 + rand() * (downtown ? 18 : 8) : 1.2 + rand() * 4;
    far.push({
      x: Math.cos(ang) * dist,
      z: Math.sin(ang) * dist,
      w: tall ? 1.6 + rand() * 1.6 : 2 + rand() * 4,
      d: tall ? 1.6 + rand() * 1.6 : 2 + rand() * 4,
      h: snap(h),
      style: tall ? 1 : 0,
      tint: tall ? pick(GLASSY, rand) : pick(TINTS, rand),
    });
  }
  return { lots, parks, blocks, far };
}

/** A building box whose side UVs tile the window texture at true scale; roofs read flat. */
function building(l: Lot, style: ContextStyle, rand: () => number) {
  const g = new THREE.BoxGeometry(l.w, l.h, l.d);
  g.translate(l.x, l.h / 2, l.z);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const offU = Math.floor(rand() * style.cols) / style.cols;
  const spanU = style.cols * style.cellW;
  const spanV = style.rows * style.cellH;
  for (let f = 0; f < 6; f++)
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      if (f === 2 || f === 3) {
        uv.setXY(i, 0.002, 0.002); // a plain wall texel
        continue;
      }
      const len = f < 2 ? l.d : l.w;
      uv.setXY(i, (uv.getX(i) * len) / spanU + offU, (uv.getY(i) * l.h) / spanV);
    }
  return paint(g, l.tint);
}

function roofBox(x: number, y: number, z: number, w: number, h: number, d: number, tint: string) {
  const g = box(w, h, d, x, y + h / 2, z, tint);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.002, 0.002);
  return g;
}

function groundTexture(layout: ReturnType<typeof cityLayout>) {
  const S = 2048;
  const k = S / (2 * EXTENT);
  const X = (x: number) => (x + EXTENT) * k;
  const Z = (z: number) => (z + EXTENT) * k;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  const rand = rng(99);

  // desert
  g.fillStyle = "#dcc6a0";
  g.fillRect(0, 0, S, S);
  for (let i = 0; i < 26000; i++) {
    const v = rand() < 0.5 ? "rgba(160,130,90,0.08)" : "rgba(255,250,240,0.10)";
    g.fillStyle = v;
    g.fillRect(rand() * S, rand() * S, 1 + rand() * 3, 1 + rand() * 3);
  }

  // city carpet = asphalt; blocks are painted on top so roads remain between them
  const city = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, 58 * k);
  city.addColorStop(0, "#5f5e5c");
  city.addColorStop(0.86, "#666462");
  city.addColorStop(1, "rgba(102,100,98,0)");
  g.fillStyle = city;
  g.fillRect(0, 0, S, S);

  // lane markings
  g.strokeStyle = "rgba(236,232,224,0.6)";
  g.lineWidth = 1.2;
  g.setLineDash([6, 8]);
  for (let i = -11; i <= 10; i++) {
    const p = (i + 0.5) * PITCH;
    g.beginPath();
    g.moveTo(X(p), Z(-56));
    g.lineTo(X(p), Z(56));
    g.stroke();
    g.beginPath();
    g.moveTo(X(-56), Z(p));
    g.lineTo(X(56), Z(p));
    g.stroke();
  }
  g.setLineDash([]);

  // blocks: kerb + sidewalk, then the lot surface
  for (const b of layout.blocks) {
    g.fillStyle = "#c9c0b1";
    g.fillRect(X(b.x - b.w / 2 - 0.12), Z(b.z - b.d / 2 - 0.12), (b.w + 0.24) * k, (b.d + 0.24) * k);
    g.fillStyle = "#b9ab95";
    g.fillRect(X(b.x - b.w / 2 + 0.18), Z(b.z - b.d / 2 + 0.18), (b.w - 0.36) * k, (b.d - 0.36) * k);
  }
  // parks with tree canopies
  for (const p of layout.parks) {
    g.fillStyle = "#7f9858";
    g.fillRect(X(p.x - p.w / 2 + 0.18), Z(p.z - p.d / 2 + 0.18), (p.w - 0.36) * k, (p.d - 0.36) * k);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = rand() < 0.5 ? "#566f3a" : "#4a6232";
      g.beginPath();
      g.arc(X(p.x + (rand() - 0.5) * (p.w - 0.6)), Z(p.z + (rand() - 0.5) * (p.d - 0.6)), 2 + rand() * 3.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  // soft contact shadow under every building
  g.filter = "blur(3px)";
  g.fillStyle = "rgba(40,32,24,0.4)";
  for (const l of layout.lots) g.fillRect(X(l.x - l.w / 2 - 0.08), Z(l.z - l.d / 2 - 0.08), (l.w + 0.16) * k, (l.d + 0.16) * k);
  g.filter = "none";

  // Alora's plot: plaza paving, lawns and a drop-off loop
  const P = INNER / 2;
  g.fillStyle = "#d9cdb9";
  g.fillRect(X(-P), Z(-P), INNER * k, INNER * k);
  g.strokeStyle = "rgba(170,150,120,0.18)";
  g.lineWidth = 1;
  for (let x = -P; x <= P; x += 0.3) {
    g.beginPath();
    g.moveTo(X(x), Z(-P));
    g.lineTo(X(x), Z(P));
    g.stroke();
  }
  g.fillStyle = "#7f9858";
  for (const [x, z, r] of [
    [-1.5, -1.6, 0.45],
    [1.6, -1.65, 0.4],
    [-1.75, 1.65, 0.32],
  ])
    {
      g.beginPath();
      g.arc(X(x), Z(z), r * k, 0, Math.PI * 2);
      g.fill();
    }
  g.strokeStyle = "#c9c1b3";
  g.lineWidth = 0.35 * k;
  g.beginPath();
  g.ellipse(X(0), Z(1.72), 0.9 * k, 0.32 * k, 0, 0, Math.PI * 2);
  g.stroke();

  // creek, with a paved promenade along both banks
  g.fillStyle = "#d3c6b1";
  g.fillRect(0, Z(CREEK.z0 - 1.2), S, (CREEK.z1 - CREEK.z0 + 2.4) * k);
  g.fillStyle = "#6f989b";
  g.fillRect(0, Z(CREEK.z0), S, (CREEK.z1 - CREEK.z0) * k);

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Night only: sodium street lights along every road and lamps on the Creek promenade. */
function streetLightTexture() {
  const S = 1024;
  const k = S / (2 * EXTENT);
  const X = (x: number) => (x + EXTENT) * k;
  const Z = (z: number) => (z + EXTENT) * k;
  const c = document.createElement("canvas");
  c.width = c.height = S;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, S, S);
  const R = 56;
  // a soft glow down each road
  g.strokeStyle = "rgba(255,170,80,0.45)";
  g.lineWidth = 0.9 * k;
  for (let i = -11; i <= 10; i++) {
    const p = (i + 0.5) * PITCH;
    if (Math.abs(p) > R) continue;
    g.beginPath();
    g.moveTo(X(p), Z(-R));
    g.lineTo(X(p), Z(R));
    g.moveTo(X(-R), Z(p));
    g.lineTo(X(R), Z(p));
    g.stroke();
  }
  // brighter pools under each lamp
  g.fillStyle = "rgba(255,196,120,0.95)";
  for (let i = -11; i <= 10; i++) {
    const p = (i + 0.5) * PITCH;
    for (let s = -R; s <= R; s += 1.3) {
      for (const off of [-0.55, 0.55]) {
        g.beginPath();
        g.arc(X(p + off), Z(s), 0.16 * k, 0, Math.PI * 2);
        g.arc(X(s), Z(p + off), 0.16 * k, 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  // promenade lamps on both banks of the Creek
  g.fillStyle = "rgba(255,220,170,1)";
  for (let s = -R; s <= R; s += 0.9) {
    for (const z of [CREEK.z0 - 0.6, CREEK.z1 + 0.6]) {
      g.beginPath();
      g.arc(X(s), Z(z), 0.13 * k, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function wakeTexture() {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 64;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, "rgba(255,255,255,0)");
  grad.addColorStop(1, "rgba(255,255,255,0.85)");
  g.strokeStyle = grad;
  g.lineWidth = 3;
  for (const dy of [-1, 1]) {
    g.beginPath();
    g.moveTo(256, 32);
    g.quadraticCurveTo(140, 32 + dy * 10, 0, 32 + dy * 30);
    g.stroke();
  }
  g.fillStyle = grad;
  g.globalAlpha = 0.35;
  g.fillRect(120, 29, 136, 6);
  const t = new THREE.CanvasTexture(c);
  return t;
}

type Mover = { axis: "x" | "z"; lane: number; dir: number; speed: number; phase: number; min: number; max: number };

export default function Surroundings({
  getState,
  quality,
}: {
  getState: () => SceneState;
  quality: Quality;
}) {
  const r = useMemo(() => {
    const layout = cityLayout();
    const rand = rng(3);
    const styles = createContextStyles();
    // near blocks cast shadows; the hazy far skyline never reaches the shadow camera, so it doesn't
    const parts: THREE.BufferGeometry[][] = [[], [], [], [], [], []];
    const farSet = new Set(layout.far);
    for (const l of [...layout.lots, ...layout.far]) {
      const bucket = l.style + (farSet.has(l) ? 3 : 0);
      parts[bucket].push(building(l, styles[l.style], rand));
      if (l.w > 1 && rand() < 0.7) {
        const n = 1 + Math.floor(rand() * 2);
        for (let i = 0; i < n; i++)
          parts[bucket].push(
            roofBox(
              l.x + (rand() - 0.5) * l.w * 0.5,
              l.h,
              l.z + (rand() - 0.5) * l.d * 0.5,
              0.2 + rand() * 0.4,
              0.06 + rand() * 0.14,
              0.2 + rand() * 0.4,
              "#9f998e"
            )
          );
      }
    }
    const buildings = parts.map((p) => (p.length ? merge(p) : new THREE.BufferGeometry()));
    const buildingMats = styles.map(
      (st, i) =>
        new THREE.MeshStandardMaterial({
          map: st.map,
          emissiveMap: st.emissive,
          emissive: "#ffffff",
          emissiveIntensity: 0,
          vertexColors: true,
          roughness: i === 1 ? 0.22 : 0.85,
          metalness: i === 1 ? 0.45 : 0.04,
        })
    );

    // ground: a big plane, city texture in the middle, desert clamped beyond it
    const ground = new THREE.PlaneGeometry(2 * EXTENT, 2 * EXTENT);
    const pos = ground.attributes.position as THREE.BufferAttribute;
    const guv = ground.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = -pos.getY(i);
      guv.setXY(i, (x + EXTENT) / (2 * EXTENT), 1 - (z + EXTENT) / (2 * EXTENT));
    }
    ground.rotateX(-Math.PI / 2);
    const groundTex = groundTexture(layout);
    groundTex.wrapS = groundTex.wrapT = THREE.ClampToEdgeWrapping;
    const lightsTex = streetLightTexture();
    lightsTex.wrapS = lightsTex.wrapT = THREE.ClampToEdgeWrapping;
    const groundMat = new THREE.MeshStandardMaterial({
      map: groundTex,
      roughness: 0.95,
      emissiveMap: lightsTex,
      emissive: "#ffffff",
      emissiveIntensity: 0,
    });

    // creek: runs out to the horizon through a channel carved in the dunes. It reflects the
    // captured sky (Fresnel makes it mirror-like at grazing angles) and wind wavelets break the
    // reflection up. No second scene render, unlike a mirror reflector.
    const WATER_LEN = 1500;
    const water = new THREE.PlaneGeometry(WATER_LEN, CREEK.z1 - CREEK.z0 + 2);
    const wuv = water.attributes.uv as THREE.BufferAttribute;
    const wpos = water.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < wuv.count; i++) wuv.setXY(i, wpos.getX(i) * 0.35, wpos.getY(i) * 0.35);
    const waterNormal = createWaterNormalTexture();
    const waterMat = new THREE.MeshStandardMaterial({
      color: "#173f43",
      roughness: 0.07,
      metalness: 0.0,
      normalMap: waterNormal,
      normalScale: new THREE.Vector2(0.22, 0.22),
    });
    waterMat.userData.envBoost = 1.3;

    // desert all around, swelling into dunes on the horizon
    const desert = createDesert(CREEK);
    const sandNormal = createSandNormalTexture();
    const desertMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.97,
      normalMap: sandNormal,
      normalScale: new THREE.Vector2(0.14, 0.14),
    });
    const quay = merge([
      box(2 * EXTENT, 0.05, 0.1, 0, 0.025, CREEK.z0, "#b9ae9c"),
      box(2 * EXTENT, 0.05, 0.1, 0, 0.025, CREEK.z1, "#b9ae9c"),
    ]);
    const quayMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });

    // palms along both banks and around the plaza
    const palmTrunk = palmTrunkGeometry();
    const palmCrown = palmCrownGeometry();
    const frondTex = createFrondTexture();
    const trunkMat = withWindSway(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), "palm-trunk");
    const crownMat = withWindSway(
      new THREE.MeshStandardMaterial({ map: frondTex, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.75 }),
      "palm-crown"
    );
    const palms: THREE.Matrix4[] = [];
    const prand = rng(17);
    const addPalm = (x: number, z: number) => {
      const s = 0.8 + prand() * 0.45;
      palms.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(x, 0, z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, prand() * Math.PI * 2, (prand() - 0.5) * 0.08)),
          new THREE.Vector3(s, s, s)
        )
      );
    };
    for (let x = -45; x <= 45; x += 0.95) {
      addPalm(x + (prand() - 0.5) * 0.2, CREEK.z0 - 0.45);
      addPalm(x + (prand() - 0.5) * 0.2, CREEK.z1 + 0.45);
    }
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 9) {
      const x = Math.cos(a) * 2.25;
      const z = Math.sin(a) * 1.85;
      if (Math.abs(x) < 2.4 && Math.abs(z) < 1.5) continue;
      addPalm(x, z);
    }

    // boats
    const hull = merge([
      box(0.56, 0.06, 0.17, 0, 0.03, 0, "#f6f3ee"),
      box(0.22, 0.07, 0.12, -0.04, 0.095, 0, "#ece8e1"),
      box(0.18, 0.025, 0.125, -0.03, 0.1, 0, "#33393c"),
    ]);
    const boatMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.35 });
    const wake = new THREE.PlaneGeometry(1.6, 0.36);
    wake.rotateX(-Math.PI / 2);
    wake.translate(-1.05, 0.004, 0);
    const wakeMap = wakeTexture();
    const wakeMat = new THREE.MeshBasicMaterial({ map: wakeMap, transparent: true, depthWrite: false, opacity: 0.7 });

    // traffic on the grid roads (never across the creek: there is no bridge here)
    const car = merge([box(0.12, 0.035, 0.058, 0, 0.0225, 0), box(0.065, 0.026, 0.05, -0.01, 0.052, 0)]);
    const carMat = new THREE.MeshStandardMaterial({ roughness: 0.3, metalness: 0.55, emissive: "#ffcf8a", emissiveIntensity: 0 });
    const crand = rng(41);
    const movers: Mover[] = [];
    for (let i = 0; i < 90; i++) {
      const axis = crand() < 0.5 ? "x" : "z";
      const road = (Math.floor(crand() * 12) - 6 + 0.5) * PITCH;
      const dir = crand() < 0.5 ? 1 : -1;
      const lane = road + dir * 0.24;
      if (axis === "x" && road > CREEK.z0 - 1.5 && road < CREEK.z1 + 1.5) continue; // promenade
      const [min, max] = axis === "z" ? (crand() < 0.6 ? [-34, CREEK.z0 - 1.4] : [CREEK.z1 + 1.4, 34]) : [-34, 34];
      movers.push({ axis, lane, dir, speed: 0.6 + crand() * 0.7, phase: crand() * 100, min, max });
    }
    const carColors = ["#e9e9e6", "#c9cacb", "#1e2023", "#6f7276", "#e9e9e6", "#6e1c1c", "#1b2e46", "#2a2c2f"];

    return {
      layout,
      buildings,
      buildingMats,
      styles,
      ground,
      groundTex,
      lightsTex,
      groundMat,
      water,
      waterNormal,
      waterMat,
      desert,
      sandNormal,
      desertMat,
      quay,
      quayMat,
      palmTrunk,
      palmCrown,
      frondTex,
      trunkMat,
      crownMat,
      palms,
      hull,
      boatMat,
      wake,
      wakeMap,
      wakeMat,
      car,
      carMat,
      movers,
      carColors,
    };
  }, []);

  useEffect(
    () => () => {
      [...r.buildings, r.ground, r.water, r.desert, r.quay, r.palmTrunk, r.palmCrown, r.hull, r.wake, r.car].forEach((g) => g.dispose());
      [...r.buildingMats, r.waterMat, r.desertMat, r.groundMat, r.quayMat, r.trunkMat, r.crownMat, r.boatMat, r.wakeMat, r.carMat].forEach((m) => m.dispose());
      r.styles.forEach((st) => {
        st.map.dispose();
        st.emissive.dispose();
      });
      [r.groundTex, r.lightsTex, r.waterNormal, r.sandNormal, r.frondTex, r.wakeMap].forEach((t) => t.dispose());
    },
    [r]
  );

  const palmEvery = QUALITY[quality].palmsEvery;
  const palmCount = Math.ceil(r.palms.length / palmEvery);
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const crownRef = useRef<THREE.InstancedMesh>(null);
  const carRef = useRef<THREE.InstancedMesh>(null);
  const boats = useRef<(THREE.Group | null)[]>([]);
  const dusk = useRef(getState().dusk);
  const tmp = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const yAxis = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const p = useMemo(() => new THREE.Vector3(), []);
  const one = useMemo(() => new THREE.Vector3(1, 1, 1), []);

  useEffect(() => {
    for (const palms of [trunkRef.current, crownRef.current]) {
      if (!palms) continue;
      r.palms.filter((_, i) => i % palmEvery === 0).forEach((m, i) => palms.setMatrixAt(i, m));
      palms.instanceMatrix.needsUpdate = true;
      palms.computeBoundingSphere();
    }
    const cars = carRef.current;
    if (cars) {
      const c = new THREE.Color();
      r.movers.forEach((_, i) => cars.setColorAt(i, c.set(r.carColors[i % r.carColors.length])));
      if (cars.instanceColor) cars.instanceColor.needsUpdate = true;
    }
  }, [r, palmEvery]);

  const boatSpecs = useMemo(
    () => [
      { z: CREEK.z0 + 2.6, speed: 0.9, phase: 10, dir: 1 },
      { z: CREEK.z1 - 2.4, speed: 0.6, phase: 70, dir: -1 },
      { z: (CREEK.z0 + CREEK.z1) / 2, speed: 1.3, phase: 40, dir: 1 },
    ],
    []
  );

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    wind.uTime.value = t;
    r.waterNormal.offset.set(t * 0.03, t * 0.017);
    dusk.current = damp(dusk.current, getState().dusk, 3, dt);
    const d = dusk.current;
    const n = theme.night;
    // windows come on at sunset, and fully at night
    for (const m of r.buildingMats) m.emissiveIntensity = Math.max(d * d * 1.25, n * 0.95);
    r.groundMat.emissiveIntensity = n * 1.1;
    r.carMat.emissiveIntensity = n * 0.9; // headlights and tail lights read as glowing cars from above
    r.waterMat.envMapIntensity = (r.waterMat.userData.envBoost as number) * (1 - n * 0.35);

    const cars = carRef.current;
    if (cars) {
      r.movers.forEach((m, i) => {
        const span = m.max - m.min;
        const s = (((t * m.speed * m.dir + m.phase) % span) + span) % span;
        const along = m.min + s;
        if (m.axis === "x") p.set(along, 0, m.lane);
        else p.set(m.lane, 0, along);
        q.setFromAxisAngle(yAxis, m.axis === "x" ? (m.dir > 0 ? 0 : Math.PI) : m.dir > 0 ? -Math.PI / 2 : Math.PI / 2);
        tmp.compose(p, q, one);
        cars.setMatrixAt(i, tmp);
      });
      cars.instanceMatrix.needsUpdate = true;
    }

    boatSpecs.forEach((b, i) => {
      const g = boats.current[i];
      if (!g) return;
      const x = ((((t * b.speed * b.dir + b.phase) % 120) + 120) % 120) - 60;
      g.position.set(x, 0.012 + Math.sin(t * 1.7 + i) * 0.004, b.z);
      g.rotation.set(Math.sin(t * 1.3 + i) * 0.015, b.dir > 0 ? 0 : Math.PI, Math.sin(t * 1.1 + i * 2) * 0.02);
    });
  });

  return (
    <group>
      <mesh geometry={r.ground} material={r.groundMat} receiveShadow />
      <mesh geometry={r.desert} material={r.desertMat} receiveShadow />
      {r.buildings.map((g, i) => (
        <mesh key={i} geometry={g} material={r.buildingMats[i % 3]} castShadow={i < 3} receiveShadow={i < 3} />
      ))}
      <mesh geometry={r.quay} material={r.quayMat} receiveShadow />
      <mesh
        geometry={r.water}
        material={r.waterMat}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.012, (CREEK.z0 + CREEK.z1) / 2]}
        receiveShadow
      />

      <instancedMesh key={`t${palmCount}`} ref={trunkRef} args={[r.palmTrunk, r.trunkMat, palmCount]} castShadow receiveShadow />
      <instancedMesh key={`c${palmCount}`} ref={crownRef} args={[r.palmCrown, r.crownMat, palmCount]} castShadow receiveShadow />
      <instancedMesh ref={carRef} args={[r.car, r.carMat, r.movers.length]} frustumCulled={false} />

      {boatSpecs.map((_, i) => (
        <group
          key={i}
          ref={(el) => {
            boats.current[i] = el;
          }}
        >
          <mesh geometry={r.hull} material={r.boatMat} castShadow />
          <mesh geometry={r.wake} material={r.wakeMat} />
        </group>
      ))}
    </group>
  );
}
