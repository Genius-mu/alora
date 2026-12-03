"use client";

import { Bloom, EffectComposer, N8AO, SMAA, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";

/**
 * Filmic finish: ambient occlusion grounds the buildings, bloom lets lit windows, beacons
 * and sun glints glow, ACES tone mapping rolls off the highlights, vignette frames the shot.
 */
export default function Effects({ quality }: { quality: "high" | "low" }) {
  const high = quality === "high";
  return (
    <EffectComposer multisampling={high ? 4 : 0} enableNormalPass={false}>
      {high ? (
        <N8AO halfRes quality="performance" aoRadius={0.9} distanceFalloff={0.6} intensity={2.2} color="#2e261c" />
      ) : (
        <SMAA />
      )}
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.3} intensity={0.75} radius={0.72} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.32} darkness={0.42} />
    </EffectComposer>
  );
}
