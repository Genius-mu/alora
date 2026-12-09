"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { Sky } from "three/examples/jsm/objects/Sky.js";
import * as THREE from "three";
import type { SceneState } from "@/lib/story";
import { theme } from "@/lib/theme";
import { QUALITY, type Quality } from "./quality";

const { lerp, damp, degToRad } = THREE.MathUtils;

// Look-development values for the two ends of the day; everything blends between them.
const DAY = {
  sun: new THREE.Color("#ffe7c7"),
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

// Blue hour: the sun just below the horizon, the city lit, a cool moon overhead
const NIGHT = {
  moon: new THREE.Color("#9db2df"),
  sky: new THREE.Color("#2b3858"),
  ground: new THREE.Color("#17140f"),
  fog: new THREE.Color("#141a2b"),
  envGround: new THREE.Color("#120f0c"),
};

function setSky(sky: Sky, dir: THREE.Vector3, k: number, n: number) {
  const u = sky.material.uniforms;
  u.sunPosition.value.copy(dir);
  u.turbidity.value = lerp(lerp(3.6, 9.5, k), 2.2, n);
  u.rayleigh.value = lerp(lerp(1.15, 2.8, k), 3.2, n);
  u.mieCoefficient.value = lerp(lerp(0.003, 0.009, k), 0.004, n);
  u.mieDirectionalG.value = lerp(0.8, 0.9, k);
}

/** Night sky laid over the physical sky: deep navy overhead, a faint warm city glow on the horizon. */
function nightDome() {
  const geo = new THREE.SphereGeometry(1100, 32, 16);
  const mat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 } },
    vertexShader: `varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float uOpacity; varying vec3 vDir;
      void main(){
        float h = vDir.y;
        vec3 zenith = vec3(0.016, 0.027, 0.07);
        vec3 mid = vec3(0.05, 0.075, 0.17);
        vec3 horizon = vec3(0.2, 0.17, 0.22);
        vec3 c = mix(horizon, mid, smoothstep(-0.02, 0.12, h));
        c = mix(c, zenith, smoothstep(0.12, 0.65, h));
        gl_FragColor = vec4(c, uOpacity);
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    fog: false,
  });
  return { geo, mat };
}

/** A sparse star field on the upper sky, only visible at night. */
function starField() {
  const n = 900;
  const p = new Float32Array(n * 3);
  const rand = (s: number) => {
    const x = Math.sin(s * 91.7) * 43758.5453;
    return x - Math.floor(x);
  };
  for (let i = 0; i < n; i++) {
    const az = rand(i + 1) * Math.PI * 2;
    const el = Math.asin(0.08 + rand(i + 77) * 0.92);
    p.set([Math.cos(el) * Math.cos(az) * 1000, Math.sin(el) * 1000, Math.cos(el) * Math.sin(az) * 1000], i * 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(p, 3));
  const mat = new THREE.PointsMaterial({ color: "#dfe6ff", size: 1.4, sizeAttenuation: false, transparent: true, opacity: 0, fog: false, depthWrite: false });
  return { geo, mat };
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
    const dome = nightDome();
    const stars = starField();
    return { fog, target, envScene, envSky, envGround, envGroundMat, hazeMap, hazeGeo, hazeMat, sky, dome, stars };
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
      r.dome.geo.dispose();
      r.dome.mat.dispose();
      r.stars.geo.dispose();
      r.stars.mat.dispose();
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
  const skyDir = useMemo(() => new THREE.Vector3(), []);
  const moonDir = useMemo(() => new THREE.Vector3(-0.35, 0.82, 0.45).normalize(), []);
  const lightDir = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    dusk.current = damp(dusk.current, getState().dusk, 3, dt);
    theme.night = damp(theme.night, theme.target, 1.8, dt);
    const k = dusk.current;
    const n = theme.night;

    // late-afternoon sun (long shadows) sinking to sunset as the story plays
    const el = degToRad(lerp(30, 3.2, k));
    const az = degToRad(lerp(24, 34, k)); // from +x toward +z, behind the tower at sunset
    sunDir.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
    // at night the sky's sun drops just below the horizon (blue hour) while the light comes from the moon
    const nel = degToRad(lerp(lerp(30, 3.2, k), -4.5, n));
    skyDir.set(Math.cos(nel) * Math.cos(az), Math.sin(nel), Math.cos(nel) * Math.sin(az));
    lightDir.copy(sunDir).lerp(moonDir, n).normalize();

    const sun = sunRef.current;
    if (sun) {
      sun.position.copy(lightDir).multiplyScalar(70).add(r.target.position);
      sun.color.copy(DAY.sun).lerp(DUSK.sun, k).lerp(NIGHT.moon, n);
      sun.intensity = lerp(lerp(3.2, 1.7, k), 0.65, n);
    }
    const hemi = hemiRef.current;
    if (hemi) {
      hemi.color.copy(DAY.sky).lerp(DUSK.sky, k).lerp(NIGHT.sky, n);
      hemi.groundColor.copy(DAY.ground).lerp(DUSK.ground, k).lerp(NIGHT.ground, n);
      hemi.intensity = lerp(lerp(0.26, 0.16, k), 0.6, n);
    }
    r.fog.color.copy(DAY.fog).lerp(DUSK.fog, k).lerp(NIGHT.fog, n);
    r.hazeMat.color.copy(r.fog.color);
    scene.environmentIntensity = lerp(lerp(0.72, 0.42, k), 0.3, n);
    gl.toneMappingExposure = lerp(0.86, 1.0, n);
    r.dome.mat.uniforms.uOpacity.value = Math.min(1, n * 1.15);
    r.stars.mat.opacity = Math.max(0, n - 0.4) * 1.4;
    setSky(r.sky, skyDir, k, n);

    // the haze ring follows the camera so it always sits on the horizon
    const haze = hazeRef.current;
    if (haze) haze.position.set(camera.position.x, camera.position.y + 10, camera.position.z);

    // re-capture the reflected sky only when the light has visibly changed
    const key = k + n * 3;
    if (Math.abs(key - env.current.last) > 0.05) {
      setSky(r.envSky, skyDir, k, n);
      r.envGroundMat.color.copy(DAY.envGround).lerp(DUSK.envGround, k).lerp(NIGHT.envGround, n);
      const rt = pmrem.fromScene(r.envScene, 0, 0.1, 200);
      env.current.rt?.dispose();
      env.current.rt = rt;
      env.current.last = key;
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
      <mesh geometry={r.dome.geo} material={r.dome.mat} renderOrder={-1.5} frustumCulled={false} />
      <points geometry={r.stars.geo} material={r.stars.mat} renderOrder={-1.4} frustumCulled={false} />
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
