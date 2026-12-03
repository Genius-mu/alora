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

1. **Scroll-scrubbed video hero.** Scrolling plays your tower clip forward and back. An illustrated desert-sky fallback shows until you add a video.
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

## Adding the hero video

1. Generate a 6–10 s clip (e.g. Google Flow). Prompt idea:
   > Slow cinematic drone shot rising up the glass facade of a slender twisting luxury skyscraper beside a calm creek in Dubai, bright desert daylight, soft warm haze, pale sand and white tones, no people, no text, photorealistic.
2. Re-encode it so **every frame is a keyframe**. Without this, scrubbing is choppy:

   ```bash
   ffmpeg -i input.mp4 -an -vf "scale=1920:-2" -vcodec libx264 -g 1 -crf 22 -preset veryfast -movflags +faststart public/videos/hero.mp4
   ```

3. Save it as `public/videos/hero.mp4` and refresh.

## Tuning the 3D

In `components/TowerScene.tsx`:
- `useFloors()`: the taper (`width`/`depth`) and twist (`rot`) of the tower
- `CameraRig`: orbit speed (`angle`), zoom per section (`radius`)
- material colours: glass `#bcd6da`, highlight glow `#d9a35a`

## Notes

- Everything here is fictional and marked as a concept in the nav and footer. Keep it that way in the portfolio.
- To deploy: push to GitHub and import into Vercel.
