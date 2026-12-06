export type Quality = "high" | "medium" | "low";
export const TIERS: Quality[] = ["high", "medium", "low"];

/**
 * What each tier pays for. There is no post-processing at any tier: tone mapping and
 * antialiasing come from the renderer itself, which is far cheaper than a composer.
 * PerformanceMonitor steps down a tier when frames keep dropping.
 */
export const QUALITY: Record<Quality, { dpr: number; shadowMap: number; shadows: boolean; birds: number; palmsEvery: number }> = {
  high: { dpr: 1.25, shadowMap: 2048, shadows: true, birds: 14, palmsEvery: 1 },
  medium: { dpr: 1, shadowMap: 1024, shadows: true, birds: 10, palmsEvery: 1 },
  low: { dpr: 0.8, shadowMap: 1024, shadows: false, birds: 6, palmsEvery: 2 },
};

export function initialQuality(): Quality {
  if (typeof window === "undefined") return "medium";
  if (window.matchMedia("(max-width: 767px)").matches) return "low";
  return (navigator.hardwareConcurrency ?? 4) >= 8 ? "high" : "medium";
}
