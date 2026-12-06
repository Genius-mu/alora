"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import * as THREE from "three";
import type { SceneState } from "@/lib/story";
import { QUALITY, type Quality } from "./quality";

const { lerp, damp, degToRad } = THREE.MathUtils;

// Look-development values for the two ends of the day; everything blends between them.
const DAY = {
  sun: new THREE.Color("#fff0da"),
  sky: new THREE.Color("#cddcea"),
  ground: new THREE.Color("#d8c19c"),
  fog: new THREE.Color("#e3d7c3"),
  envGround: new THREE.Color("#8f7f69"),
};
const DUSK = {
  sun: new THREE.Color("#ff8a3d"),
  sky: new THREE.Color("#8f97c4"),
  ground: new THREE.Color("#8a6247"),
  fog: new THREE.Color("#d9ab8f"),
  envGround: new THREE.Color("#5e4537"),
};

function setSky(sky: Sky, dir: THREE.Vector3, k: number) {
  const u = sky.material.uniforms;
  u.sunPosition.value.copy(dir);
  u.turbidity.value = lerp(5, 9.5, k);
  u.rayleigh.value = lerp(1.05, 2.8, k);
  u.mieCoefficient.value = lerp(0.0035, 0.009, k);
  u.mieDirectionalG.value = lerp(0.8, 0.9, k);
}

/** Vertical alpha ramp for the haze ring: solid below the horizon, clear above it. */
function hazeTexture() {
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 256;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, "#fff");
  grad.addColorStop(0.41, "#fff");
  grad.addColorStop(0.5, "#888");
  grad.addColorStop(0.66, "#000");
  grad.addColorStop(1, "#000");
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  return new THREE.CanvasTexture(c);
}

export default function Atmosphere({
  getState,
  quality,
}: {
  getState: () => SceneState;
  quality: Quality;
}) {
  const { scene, gl, camera } = useThree();
  const sunRef = useRef<THREE.DirectionalLight>(null);
  const hemiRef = useRef<THREE.HemisphereLight>(null);
  const hazeRef = useRef<THREE.Mesh>(null);

  const r = useMemo(() => {
    const fog = new THREE.Fog(DAY.fog.clone(), 70, 340);
    const target = new THREE.Object3D();
    target.position.set(0, 5, 0);

    // A tiny scene (sky + warm ground) captured into a PMREM. It is both what the glass
    // reflects and the visible background, so the sky shader never runs per screen pixel.
    const envScene = new THREE.Scene();
    const envSky = new Sky();
    envSky.scale.setScalar(80);
    envScene.add(envSky);
    const envGroundMat = new THREE.MeshBasicMaterial({ color: DAY.envGround.clone() });
    const envGround = new THREE.Mesh(new THREE.CircleGeometry(70, 32), envGroundMat);
    envGround.rotation.x = -Math.PI / 2;
    envGround.position.y = -1.2;
    envScene.add(envGround);

    const hazeMap = hazeTexture();
    const hazeGeo = new THREE.CylinderGeometry(420, 420, 120, 64, 1, true);
    const hazeMat = new THREE.MeshBasicMaterial({
      color: DAY.fog.clone(),
      alphaMap: hazeMap,
      transparent: true,
      depthWrite: false,
      side: THREE.BackSide,
      fog: false,
    });
    // the visible sky: the same physical model at full resolution, with a real sun disc
    const sky = new Sky();
    sky.scale.setScalar(1200);
    sky.material.depthWrite = false;
    sky.renderOrder = -2;
    sky.frustumCulled = false;
    return { fog, target, envScene, envSky, envGround, envGroundMat, hazeMap, hazeGeo, hazeMat, sky };
  }, []);

  const pmrem = useMemo(() => new THREE.PMREMGenerator(gl), [gl]);
  const env = useRef<{ rt: THREE.WebGLRenderTarget | null; last: number }>({ rt: null, last: -1 });

  useEffect(() => {
    scene.fog = r.fog;
    scene.add(r.target);
    const envState = env.current;
    return () => {
      scene.fog = null;
      scene.environment = null;
      scene.background = null;
      scene.remove(r.target);
      envState.rt?.dispose();
      envState.rt = null;
      envState.last = -1;
      r.sky.geometry.dispose();
      r.sky.material.dispose();
      r.envSky.geometry.dispose();
      r.envSky.material.dispose();
      r.envGround.geometry.dispose();
      r.envGroundMat.dispose();
      r.hazeMap.dispose();
      r.hazeGeo.dispose();
      r.hazeMat.dispose();
    };
  }, [scene, r]);

  useEffect(() => () => pmrem.dispose(), [pmrem]);

  // Rebuild the shadow map when its resolution changes with the quality tier.
  const shadowSize = QUALITY[quality].shadowMap;
  useEffect(() => {
    const light = sunRef.current;
    if (!light) return;
    light.shadow.mapSize.set(shadowSize, shadowSize);
    light.shadow.map?.dispose();
    light.shadow.map = null;
  }, [shadowSize]);

  const dusk = useRef(getState().dusk);
  const sunDir = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    dusk.current = damp(dusk.current, getState().dusk, 3, dt);
    const k = dusk.current;

    const el = degToRad(lerp(40, 3.2, k));
    const az = degToRad(lerp(24, 34, k)); // from +x toward +z, behind the tower at sunset
    sunDir.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));

    const sun = sunRef.current;
    if (sun) {
      sun.position.copy(sunDir).multiplyScalar(70).add(r.target.position);
      sun.color.copy(DAY.sun).lerp(DUSK.sun, k);
      sun.intensity = lerp(3.1, 1.7, k);
    }
    const hemi = hemiRef.current;
    if (hemi) {
      hemi.color.copy(DAY.sky).lerp(DUSK.sky, k);
      hemi.groundColor.copy(DAY.ground).lerp(DUSK.ground, k);
      hemi.intensity = lerp(0.26, 0.16, k);
    }
    r.fog.color.copy(DAY.fog).lerp(DUSK.fog, k);
    r.hazeMat.color.copy(r.fog.color);
    scene.environmentIntensity = lerp(0.72, 0.42, k);
    setSky(r.sky, sunDir, k);

    // the haze ring follows the camera so it always sits on the horizon
    const haze = hazeRef.current;
    if (haze) haze.position.set(camera.position.x, camera.position.y + 10, camera.position.z);

    // re-capture the reflected sky only when the light has visibly changed
    if (Math.abs(k - env.current.last) > 0.05) {
      setSky(r.envSky, sunDir, k);
      r.envGroundMat.color.copy(DAY.envGround).lerp(DUSK.envGround, k);
      const rt = pmrem.fromScene(r.envScene, 0, 0.1, 200);
      env.current.rt?.dispose();
      env.current.rt = rt;
      env.current.last = k;
      scene.environment = rt.texture;
      // reflective materials take the map directly so their own intensity applies
      scene.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
        if (m && !Array.isArray(m) && m.userData?.envBoost) {
          m.envMap = rt.texture;
          m.envMapIntensity = m.userData.envBoost;
        }
      });
    }
  });

  return (
    <>
      <primitive object={r.sky} />
      <mesh ref={hazeRef} geometry={r.hazeGeo} material={r.hazeMat} renderOrder={-1} />
      <hemisphereLight ref={hemiRef} intensity={0.7} />
      <directionalLight
        ref={sunRef}
        target={r.target}
        castShadow
        intensity={3}
        shadow-mapSize={[shadowSize, shadowSize]}
        shadow-camera-left={-24}
        shadow-camera-right={24}
        shadow-camera-top={24}
        shadow-camera-bottom={-24}
        shadow-camera-near={1}
        shadow-camera-far={160}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />
    </>
  );
}
