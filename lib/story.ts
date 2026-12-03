import { storyPanels } from "./data";

// Shared, mutable scroll state. Written by ScrollTrigger, read every frame by the 3D scene.
// A plain object (not React state) so the canvas never re-renders on scroll.
export const story = { progress: 0 };

export const PANEL_COUNT = storyPanels.length;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

export function storyState(progress: number) {
  const s = progress * (PANEL_COUNT - 1); // 0 → last panel
  const active = Math.min(PANEL_COUNT - 1, Math.max(0, Math.round(s)));
  const build = clamp01(s / 0.85); // tower finishes rising just before panel 2
  const panel = storyPanels[active];
  return { s, active, build, floors: panel.floors ?? null, crown: !!panel.crown };
}
