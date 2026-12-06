# Alora Tower: Concept 1 (Dubai, off-plan luxury tower)

A muphastudio concept launch site for a **fictional** 48-storey off-plan tower in Dubai Creek Harbour.
Theme: light, desert daylight. Stack: Next.js (App Router), Tailwind v4, React Three Fiber, GSAP ScrollTrigger, Lenis.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000

## What's on the page

1. **3D hero.** The camera starts low over the Creek looking up the water at the finished tower, then rises along the facade as you scroll.
2. **Overview.** Key facts: location, developer, storeys, residences, handover, starting price.
3. **3D tower story** (the main feature). A code-built twisting tower that:
   - rises floor by floor as you scroll ("The rise")
   - lights up and zooms in on each unit type's floors: 1 BR (4–18), 2 BR (19–32), 3 BR (33–44), Penthouses (45–48)
   - highlights the podium and the sky-deck crown for amenities
4. **Residences table.** Sizes, floors, number of homes, views, prices in AED with ≈ USD.
5. **Floor plans.** Tabs per unit type with architectural SVG plans.
6. **Amenities grid.**
7. **Location.** Stylised Creek map and drive times.
8. **Payment plan 20/50/30.** Switch unit type to see the AED amount at each stage, plus "Why invest".
9. **Register interest form.** Front-end only for now.
10. **Footer** with the concept disclaimer.

All content lives in `lib/data.ts`. Edit it there to change names, prices, floors or rooms.

## How the 3D works

There is **one** WebGL canvas for the whole page (`components/SceneLayer.tsx`). It sits fixed behind the content; the hero and the tower story are transparent windows onto it. The shot switches from hero to story while the Overview section covers it, and rendering stops whenever neither window is on screen.

What makes it look real:
- a physical sky with a real sun disc (Preetham model), also captured as the reflection on the glass and water
- desert that swells into wind-shaped dunes out to the horizon, with the Creek carved through it (`components/scene/nature.ts`)
- water with moving wind wavelets and Fresnel sky reflection
- date palms with cut-out fronds that sway in the wind, each on its own rhythm
- a flock of birds circling over the Creek (`components/scene/Birds.tsx`)

What keeps it light:
- no post-processing: tone mapping and antialiasing come from the renderer (no AO, bloom or vignette passes)
- no mirror reflector (that re-rendered the whole scene every frame)
- the sky reflection is re-captured about 20 times over the scroll, not every few pixels
- the far skyline and cars don't cast shadows; shadows are plain soft shadow maps
- resolution capped at 1.25× on desktop; a performance monitor drops quality on slow devices
- story cards use a solid background instead of backdrop blur over the live canvas

## Tuning the 3D

- Camera paths: `heroPose()` and `storyPose()` in `components/scene/CameraRig.tsx`
- Light, sky and haze: `components/scene/Atmosphere.tsx`
- Dune height and shape: `desertHeight()` in `components/scene/nature.ts`
- Quality tiers (resolution, shadows, bird and palm counts): `components/scene/quality.ts`

## Notes

- Everything here is fictional and marked as a concept in the nav and footer. Keep it that way in the portfolio.
- To deploy: push to GitHub and import into Vercel.
