import * as THREE from "three";
import type { FacadeTextures } from "./textures";

export type GlassUniforms = {
  uLit: { value: number };
  uGlow: { value: number };
  uGlowColor: { value: THREE.Color };
};

/**
 * Curtain-wall glass. The emissive stage is rewritten so one data texture drives both
 * effects: random apartments lighting up at dusk (R channel, warmth in B) and a whole floor
 * glowing gold when the story highlights it (G channel = vision-glass mask).
 * Every floor gets its own material (own uniforms) but they all share one shader program.
 */
export function createGlassMaterial(facade: FacadeTextures, tint: THREE.ColorRepresentation) {
  const uniforms: GlassUniforms = {
    uLit: { value: 0 },
    uGlow: { value: 0 },
    uGlowColor: { value: new THREE.Color("#ffb45e") },
  };
  const m = new THREE.MeshStandardMaterial({
    color: tint,
    map: facade.map,
    emissiveMap: facade.data,
    emissive: "#ffffff",
    metalness: 0.55,
    roughness: 0.06,
    transparent: true,
  });
  m.userData.uniforms = uniforms;
  // Atmosphere hands this material the captured sky directly, so it can reflect more
  // strongly than the scene-wide environment light allows.
  m.userData.envBoost = 1.7;
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uLit;
uniform float uGlow;
uniform vec3 uGlowColor;`
      )
      .replace(
        "#include <emissivemap_fragment>",
        `#ifdef USE_EMISSIVEMAP
  vec4 facade = texture2D( emissiveMap, vEmissiveMapUv );
  vec3 lamp = mix( vec3( 1.0, 0.56, 0.26 ), vec3( 1.0, 0.8, 0.55 ), facade.b );
  totalEmissiveRadiance = lamp * facade.r * uLit
    + uGlowColor * facade.g * ( 0.45 + 0.55 * facade.r ) * uGlow;
#endif`
      );
  };
  m.customProgramCacheKey = () => "alora-glass-v1";
  return m;
}

/** A self-lit material that stays bright enough to bloom (aviation lights, LEDs). */
export function glowMaterial(color: THREE.ColorRepresentation, strength: number) {
  return new THREE.MeshBasicMaterial({
    color: new THREE.Color(color).multiplyScalar(strength),
    toneMapped: false,
  });
}
