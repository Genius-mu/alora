import { storyPanels, TOTAL_FLOORS } from "./data";

// Shared, mutable scroll state. Written by ScrollTrigger, read every frame by the 3D scenes.
// Plain objects (not React state) so the canvases never re-render on scroll.
export const story = { progress: 0 };
export const hero = { progress: 0 };
/**
 * One canvas renders the whole page. `mode` says which shot it is showing:
 * the finished tower behind the hero, or the build story further down.
 * It flips while the opaque Overview section covers the canvas, so the switch is never seen.
 */
export const stage: { mode: "hero" | "story"; cut: number } = { mode: "hero", cut: 0 };

export const PANEL_COUNT = storyPanels.length;

/** Glazing trails the concrete frame by this many floors, like a real build. */
export const GLAZING_LAG = 6;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

export type SceneState = {
  /** Story position in panels (0 → PANEL_COUNT - 1). */
  s: number;
  /** 0 → 1 over the whole build. */
  build: number;
  /** Concrete frame, in floors (can run ahead of TOTAL_FLOORS while glazing catches up). */
  structure: number;
  /** Glass curtain wall, in floors. */
  cladding: number;
  /** Highlighted floor range, 1-based and inclusive. */
  floors: [number, number] | null;
  crown: boolean;
  /** 0 = bright afternoon, 1 = sunset with the windows lit. */
  dusk: number;
};

function buildFloors(build: number) {
  const structure = build * (TOTAL_FLOORS + GLAZING_LAG);
  return { structure, cladding: structure - GLAZING_LAG };
}

export function storyState(progress: number) {
  const s = progress * (PANEL_COUNT - 1); // 0 → last panel
  const active = Math.min(PANEL_COUNT - 1, Math.max(0, Math.round(s)));
  const build = clamp01(s / 0.9); // tower tops out just before panel 2
  const panel = storyPanels[active];
  return {
    s,
    active,
    build,
    ...buildFloors(build),
    floors: panel.floors ?? null,
    crown: !!panel.crown,
    // afternoon while it rises, drifting to sunset as you move up through the residences
    dusk: smooth(clamp01((s - 0.7) / (PANEL_COUNT - 1.7))),
  } satisfies SceneState & { active: number };
}

/** The hero shows the finished tower in late-afternoon light. */
export function heroState(progress: number): SceneState {
  return {
    s: PANEL_COUNT,
    build: 1,
    ...buildFloors(1),
    floors: null,
    crown: false,
    dusk: 0.18 + progress * 0.22,
  };
}

/** The state for whichever shot the shared canvas is currently showing. */
export function currentState(): SceneState {
  return stage.mode === "hero" ? heroState(hero.progress) : storyState(story.progress);
}
