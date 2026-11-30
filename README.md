# 🦭 Seal Mail — Babylon.js + Havok Physics + TypeScript

A spacious 3D mail-delivery, skiing, village-building, and split-screen co-op adventure rebuilt on **Babylon.js 7**, **Havok WASM Physics**, and **strict TypeScript** — faithfully following the **Seal Mail / Harbor Freight** design proposal.

## What's Built

- **🏔️ Massive `220 × 220` Heightmap Terrain & Skiable Snow Peak Mountain** ([terrain.ts](src/world/terrain.ts)):
  - Winding cobblestone, dirt, and groomed snow footpaths baked onto the terrain splat map connecting every district with generous breathing room.
  - Towering **+30m Snow Peak Ski Mountain** with a Summit Warm Hut, Hot Spring Inn + steaming outdoor cedar bath, **6 ringing downhill bell gates**, frozen Ice-Gliding Pond, ski-lift teleporter post, and real downhill gravity/carving ski physics (short skis buckle on automatically when sliding on snow!).
  - Full interconnected districts: **Clock Square** (Post Office Central, Town Hall, Seal Fountain), **Cottage Lane** (Your Cottage, 6 Farm Beds, Glass Greenhouse), **Market Street & Bath Lane** (Flipper Sushi Counter, Button & Flipper Tailor, Whisker Noodle House), **Headland Lighthouse (+15m)**, **Seabreeze Park** (Fish Tin Carousel + Postbox Ferris Wheel), **Crescent Seawater Pool & Floating Cinema**, **Kelp Bay**, and **Button Island**.
- **👥 Real 2-Player Split-Screen Co-Op (`P`)** ([main.ts](src/main.ts), [cat.ts](src/entities/cat.ts)):
  - Native Babylon.js dual-viewport split-screen (`P1 Seal` on left, `P2 Button the Calico Cat` on right) or instant toggle back to solo AI companion mode.
- **☀️ Automatic Continuous Day/Night Cycle & Weather** ([timeOfDay.ts](src/systems/timeOfDay.ts)):
  - Smooth sun arc from dawn → morning → afternoon → golden sunset → starry night, automatically lighting streetlamps, windows, Button Island lantern, and the Harbor Lighthouse beam.
  - Town Hall controls for **Seasons**, **Weather (`Clear / Rain / Snow` with 3D particles)**, **Village Building Projects**, and **Advertising Poster Leases**.
- **🚪 6 Densely Furnished Walk-In 3D Interiors** ([interiors.ts](src/world/interiors.ts)):
  - **Your Cozy Cottage**, **Post Office Central** (32-slot mahogany mail cubbies & parcel scale), **Flipper Sushi Counter** (refrigerated fish display case, Spotted Seal Chef, nose-balanced plate serving), **The Button & Flipper Tailor** (20 catalog items with exact proposal prices, garment racks, try-on mirror), **Whisker Noodle House** (copper broth cauldron & real menu), and **Button Island Tea Room** (Gray Seal Keeper, tatami cushions, tea & mochi).
- **🚂 Rideable Bell Loop Local Train & ⛵ Driveable 3-Slot *Puddle Post* Cargo Boat** ([harborWorld.ts](src/world/harborWorld.ts)):
  - Board the 3-car train looping the elevated viaduct OR captain the 3-slot cargo boat across Harbor Bay for Harbor Freight courier & barter jobs.
- **✉️ All 10 Rescued Story Letters & Minimal Non-Blocking UI** ([catalog.ts](src/data/catalog.ts), [ui.ts](src/ui/ui.ts)):
  - Deliver the 9 letters in any order to unlock Letter #10, guided by a floating beacon and toggleable circular minimap.

## Controls

| Input | Action |
| --- | --- |
| `WASD` | P1 Seal: Gallumph / Swim / Ski / Steer Boat |
| `Shift` | P1 Belly Slide / Downhill Ski Carve |
| `Space` | P1 Jump / Leap off Boat or Train |
| Mouse Drag / `Q`, `R` | Free 360° 3D Orbit Camera (Scroll Zoom) |
| `E` / `F` | P1 Bark (Boat/Train Bell) / Interact & Enter Doors |
| `1`–`6` | Belly Slap, Clap, Barrel Roll, Banana, Spin, Blorb |
| `P` | Toggle 2-Player Split-Screen (P1 Seal + P2 Calico Cat) |
| `Arrows` / `RShift` / `Enter` / `.` / `[` `]` | P2 Cat: Move / Sprint / Jump / Meow / Orbit Camera |

## Run Locally

```bash
npm install
npm run dev
```
