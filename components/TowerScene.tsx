"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer, Sky } from "@react-three/drei";
import * as THREE from "three";
import { TOTAL_FLOORS } from "@/lib/data";
import { story, storyState } from "@/lib/story";

const FLOOR_H = 0.32;
const TOWER_H = TOTAL_FLOORS * FLOOR_H;
const PODIUM_FLOORS = 3;
const damp = THREE.MathUtils.damp;

type FloorSpec = { y: number; width: number; depth: number; rot: number };

function useFloors(): FloorSpec[] {
  return useMemo(
    () =>
      Array.from({ length: TOTAL_FLOORS }, (_, i) => {
        if (i < PODIUM_FLOORS) {
          return { y: i * FLOOR_H, width: 3.6, depth: 2.8, rot: 0 };
        }
        const t = (i - PODIUM_FLOORS) / (TOTAL_FLOORS - PODIUM_FLOORS - 1);
        return {
          y: i * FLOOR_H,
          width: 2.3 - t * 0.6, // gentle taper
          depth: 1.55 - t * 0.4,
          rot: t * Math.PI * 0.32, // the twist
        };
      }),
    []
  );
}

function Tower() {
  const floors = useFloors();
  const groupRefs = useRef<(THREE.Group | null)[]>([]);
  const crownRef = useRef<THREE.Group>(null);
  const rise = useRef(new Float32Array(TOTAL_FLOORS));
  const glow = useRef(new Float32Array(TOTAL_FLOORS));
  const focus = useRef(0); // 1 when some floors are highlighted (others dim)
  const crownGlow = useRef(0);

  const glassMats = useMemo(
    () =>
      floors.map(
        (_, i) =>
          new THREE.MeshPhysicalMaterial({
            color: i < PODIUM_FLOORS ? "#d9d2c4" : "#bcd6da",
            metalness: 0.25,
            roughness: 0.06,
            clearcoat: 1,
            clearcoatRoughness: 0.05,
            transparent: true,
            opacity: 1,
            emissive: new THREE.Color("#d9a35a"),
            emissiveIntensity: 0,
          })
      ),
    [floors]
  );
  const slabMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#f5f0e7", roughness: 0.6 }),
    []
  );
  const crownMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#efe7da",
        roughness: 0.4,
        emissive: new THREE.Color("#d9a35a"),
        emissiveIntensity: 0,
      }),
    []
  );

  useFrame((_, delta) => {
    const { build, floors: range, crown } = storyState(story.progress);
    const builtCount = build * TOTAL_FLOORS;
    focus.current = damp(focus.current, range ? 1 : 0, 5, delta);

    for (let i = 0; i < TOTAL_FLOORS; i++) {
      const g = groupRefs.current[i];
      if (!g) continue;

      rise.current[i] = damp(rise.current[i], builtCount > i ? 1 : 0, 9, delta);
      const r = rise.current[i];
      g.visible = r > 0.01;
      g.position.y = floors[i].y + (1 - r) * 1.4; // floors settle into place from above
      g.scale.setScalar(0.85 + r * 0.15);

      const floorNo = i + 1;
      const inRange = range && floorNo >= range[0] && floorNo <= range[1] ? 1 : 0;
      glow.current[i] = damp(glow.current[i], inRange, 6, delta);

      const m = glassMats[i];
      m.emissiveIntensity = glow.current[i] * 0.85;
      m.opacity = r * (1 - focus.current * 0.45 * (1 - glow.current[i]));
    }

    crownGlow.current = damp(crownGlow.current, crown ? 1 : 0, 6, delta);
    crownMat.emissiveIntensity = crownGlow.current * 0.8;
    if (crownRef.current) {
      const top = rise.current[TOTAL_FLOORS - 1];
      crownRef.current.visible = top > 0.5;
      crownRef.current.scale.setScalar(Math.max(0.001, top));
    }
  });

  const last = floors[TOTAL_FLOORS - 1];

  return (
    <group>
      {floors.map((f, i) => (
        <group
          key={i}
          ref={(el) => {
            groupRefs.current[i] = el;
          }}
          position={[0, f.y, 0]}
          rotation={[0, f.rot, 0]}
          visible={false}
        >
          {/* floor slab */}
          <mesh position={[0, 0.02, 0]} material={slabMat} castShadow receiveShadow>
            <boxGeometry args={[f.width + 0.1, 0.04, f.depth + 0.1]} />
          </mesh>
          {/* glass band */}
          <mesh position={[0, FLOOR_H / 2 + 0.02, 0]} material={glassMats[i]} castShadow>
            <boxGeometry args={[f.width, FLOOR_H - 0.04, f.depth]} />
          </mesh>
        </group>
      ))}

      {/* crown: sky deck frame + spire */}
      <group ref={crownRef} position={[0, TOWER_H, 0]} rotation={[0, last.rot, 0]} visible={false}>
        <mesh material={crownMat} position={[0, 0.03, 0]} castShadow>
          <boxGeometry args={[last.width + 0.3, 0.06, last.depth + 0.3]} />
        </mesh>
        {[
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1],
        ].map(([sx, sz], k) => (
          <mesh
            key={k}
            material={crownMat}
            position={[(sx * (last.width + 0.2)) / 2, 0.45, (sz * (last.depth + 0.2)) / 2]}
            castShadow
          >
            <boxGeometry args={[0.06, 0.9, 0.06]} />
          </mesh>
        ))}
        <mesh material={crownMat} position={[0, 0.9, 0]}>
          <boxGeometry args={[last.width + 0.3, 0.05, last.depth + 0.3]} />
        </mesh>
        <mesh material={crownMat} position={[0, 2, 0]} castShadow>
          <cylinderGeometry args={[0.015, 0.06, 2.2, 8]} />
        </mesh>
      </group>
    </group>
  );
}

// Low-rise context buildings + the Creek, so the tower doesn't float in a void.
function Surroundings() {
  const blocks = useMemo(() => {
    const out: { x: number; z: number; w: number; d: number; h: number }[] = [];
    let seed = 7;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 26; i++) {
      const angle = rand() * Math.PI * 2;
      const dist = 6 + rand() * 14;
      const x = Math.cos(angle) * dist;
      const z = Math.sin(angle) * dist;
      if (z > 4 && Math.abs(x) < 30) continue; // keep the creek clear
      out.push({ x, z, w: 0.8 + rand() * 1.6, d: 0.8 + rand() * 1.6, h: 0.4 + rand() * 2.6 });
    }
    return out;
  }, []);

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[60, 64]} />
        <meshStandardMaterial color="#e9dcc4" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 9]} receiveShadow>
        <planeGeometry args={[120, 6]} />
        <meshStandardMaterial color="#8fb8bb" roughness={0.15} metalness={0.2} />
      </mesh>
      {blocks.map((b, i) => (
        <mesh key={i} position={[b.x, b.h / 2, b.z]} castShadow receiveShadow>
          <boxGeometry args={[b.w, b.h, b.d]} />
          <meshStandardMaterial color="#efe6d6" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function CameraRig() {
  const { camera, size } = useThree();
  const pos = useRef(new THREE.Vector3(14, 6, 18));
  const look = useRef(new THREE.Vector3(0, 3, 0));
  const tmpPos = useMemo(() => new THREE.Vector3(), []);
  const tmpLook = useMemo(() => new THREE.Vector3(), []);
  const right = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, delta) => {
    const p = story.progress;
    const { s, floors: range, crown } = storyState(p);

    let focusY: number;
    let radius: number;
    if (s < 1) {
      // follow the construction upward
      focusY = THREE.MathUtils.lerp(1.5, TOWER_H * 0.5, Math.min(1, s));
      radius = 19;
    } else if (crown) {
      focusY = TOWER_H * 0.5;
      radius = 22;
    } else if (range) {
      focusY = ((range[0] + range[1]) / 2) * FLOOR_H;
      radius = 8.5 + (range[1] - range[0]) * FLOOR_H * 0.7;
    } else {
      focusY = TOWER_H * 0.5;
      radius = 18;
    }

    const angle = 0.7 + p * Math.PI * 1.15;
    // On wide screens the text sits on the left, so frame the tower right of centre.
    const offset = size.width >= 1024 ? radius * 0.2 : 0;
    right.set(Math.cos(angle), 0, -Math.sin(angle));

    tmpPos.set(Math.sin(angle) * radius, focusY + radius * 0.22, Math.cos(angle) * radius);
    tmpLook.set(0, focusY, 0).addScaledVector(right, -offset);

    const k = 1 - Math.exp(-3 * delta);
    pos.current.lerp(tmpPos, k);
    look.current.lerp(tmpLook, k);
    camera.position.copy(pos.current);
    camera.lookAt(look.current);
  });

  return null;
}

export default function TowerScene() {
  return (
    <Canvas
      shadows
      dpr={[1, 1.75]}
      camera={{ fov: 35, position: [14, 6, 18], near: 0.1, far: 1000 }}
      gl={{ antialias: true }}
    >
      <Sky distance={450} sunPosition={[60, 25, 20]} turbidity={7} rayleigh={1.2} mieCoefficient={0.004} />
      <fog attach="fog" args={["#efe4d2", 35, 95]} />
      <ambientLight intensity={0.55} />
      <directionalLight
        position={[14, 22, 10]}
        intensity={2.4}
        color="#fff4e2"
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
      />
      {/* Procedural reflections for the glass — no HDR download needed */}
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={2.5} color="#fff6e8" position={[0, 6, -12]} scale={[24, 8, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#cfe4ea" position={[-12, 4, 0]} rotation-y={Math.PI / 2} scale={[20, 6, 1]} />
        <Lightformer form="rect" intensity={1} color="#f1dcc0" position={[12, 2, 4]} rotation-y={-Math.PI / 2} scale={[20, 4, 1]} />
        <Lightformer form="circle" intensity={3} color="#ffffff" position={[0, 14, 0]} rotation-x={Math.PI / 2} scale={6} />
      </Environment>

      <Tower />
      <Surroundings />
      <CameraRig />
    </Canvas>
  );
}
