export type Quality = "high" | "medium" | "low";
export const TIERS: Quality[] = ["high", "medium", "low"];

/**
 * What each tier pays for. "high" is the full look; "medium" drops the most expensive
 * passes; "low" (phones, integrated GPUs that keep missing frames) trades the mirror-like
 * creek for an environment-reflective one and renders below native resolution.
 */
export const QUALITY: Record<
  Quality,
  { dpr: number; shadowMap: number; softShadows: boolean; ao: boolean; msaa: number; reflector: number; bloomLevels: number }
> = {
  high: { dpr: 1.5, shadowMap: 2048, softShadows: true, ao: true, msaa: 4, reflector: 1024, bloomLevels: 8 },
  medium: { dpr: 1, shadowMap: 1024, softShadows: false, ao: false, msaa: 0, reflector: 256, bloomLevels: 6 },
  low: { dpr: 0.75, shadowMap: 1024, softShadows: false, ao: false, msaa: 0, reflector: 0, bloomLevels: 5 },
};

export function initialQuality(): Quality {
  if (typeof window === "undefined") return "medium";
  if (window.matchMedia("(max-width: 767px)").matches) return "low";
  return (navigator.hardwareConcurrency ?? 4) >= 8 ? "high" : "medium";
}
