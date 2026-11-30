# 🦭 Seal Mail — Harbor Town & Seal Simulator

A cozy 3D isometric mail-delivery, village-building, and seal-simulation adventure built with Three.js and Vite — inspired by *Untitled Goose Game* and the **Seal Mail / Harbor Freight** town design.

## Playable Vertical Slice

- **📮 Harbor Town & Harbor Freight**:
  - **Post Office Central & Rotating Mail Board**: Accept mail runs, Harbor Freight boat contracts, sushi shifts, and farm produce orders; collect Harbor Letters and earn Shells (`🐚`) with persistent `localStorage` saving.
  - **Driveable 3-Slot Cargo Boat (*Puddle Post*)**: Hop aboard (`F`) with your calico cat companion to steer across the harbor bay between **Clock Square Pier**, **Farm Gate Dock**, **Bath Lane Dock**, and **Button Island** (complete with cherry blossoms, stone lantern, and Gray Seal Keeper).
  - **Flipper Sushi Counter**: Balance fresh sushi plates on your seal's nose and bark (`E`) at the hungry diner to serve and earn shells.
  - **Button & Flipper Tailor**: Spend shells on 14 wearable 3D catalog items across **Eyewear**, **Hats**, and **Neckwear** (Honey Round Sunglasses, Strawberry Heart Glasses, Starfish Sunglasses, Tin-Bell Sailor Cap, Blueberry Beret, Lemon Sun Hat, Fish-Dry Bow Tie, Hot Cocoa Scarf, and more!).
  - **Cottage Lane Farm & Village Projects**: Plant, flipper-water, and harvest 6 farm beds, advance days (`🌅 Next Day`), and construct lasting landmarks (**Glass Greenhouse**, **Harbor Market Stall**, **Lantern Pier Archway**).
  - **Calico Cat Companion (*Button*)**: Bespectacled 3D cat companion who follows you through town, boards the boat with you, and responds when called (`G`).
- **Additional Playable Scenes**: Switch anytime to **🛏️ Cozy Bedroom**, **🏖️ Sunny Beach**, or **🎪 Aquarium Show**.
- **Seamless Sculpted 3D Seal**: Continuous `SkinnedMesh` teardrop body with 5-bone skeletal spine, painterly fur coats, glossy boba eyes, curved whiskers, nose-balancing cargo socket, and 13+ animations.

## Controls

| Key | Action |
| --- | --- |
| `WASD` / Arrows | Gallumph / Swim / Steer Boat |
| `Shift` | Belly Slide (Zoomies) |
| `Space` | Jump / Bed Bounce / Leap off Boat |
| `E` / `H` / Click | Arf! / Bark / Serve Sushi / Boat Bell |
| `F` / Right Click | Interact / Board Boat / Load Cargo / Grab |
| `G` | Call Button the Calico Cat |
| `J` | Open Mail & Freight Board |
| `1`–`6` | Belly Slap, Clap, Barrel Roll, Banana, Spin, Blorb Nap |
| `M` / `L` | Cycle Fur Coat / Toggle Day & Evening Lantern Lighting |
| Scroll Wheel | Zoom Camera |

## Run Locally

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:5173` in your browser!
