import * as THREE from 'three';
import { PALETTE, makeClay, makeGlass, makeGlossy, makeMatte, makeRoundedBox, makeWater } from '../materials.js';
import { createCat } from '../cat.js';
import { CROP_TYPES, SUSHI_MENU } from '../economy.js';

/**
 * SEAL MAIL — HARBOR TOWN & HARBOR FREIGHT WORLD!
 * Walkable isometric coastal village with:
 * - Clock Square, Post Office (folded-envelope roof), Seal Fountain & Rotating Mail Board
 * - Flipper Sushi Counter (Spotted Seal Chef + nose-balanced plate serving shift!)
 * - Button & Flipper Tailor (Tuxedo Cat + live 3D wardrobe shop!)
 * - Cottage Lane + 6 Interactive Farm Beds + Buildable Greenhouse & Market Stall
 * - Driveable 3-Slot Puddle Post Cargo Boat connecting Farm Gate, Clock Pier, Bath Lane & Button Island
 * - Bespectacled Calico Cat Companion ("Button") who follows you, boards the boat, and celebrates!
 */
export function createHarborScene(economy) {
  const roomGroup = new THREE.Group();
  const ROOM_HALF = 13.5;

  const surfaces = [];
  const props = [];
  const waterZones = [
    {
      minX: -13.6,
      maxX: 13.6,
      minZ: 2.25,
      maxZ: 13.6,
      surfaceY: 0.02,
      floorY: -1.1,
    },
  ];

  const todos = [
    { id: 'harbor_mail', text: 'Complete a Mail or Freight job from the Post Office' },
    { id: 'harbor_boat', text: 'Captain the Puddle Post cargo boat across the bay' },
    { id: 'harbor_sushi', text: 'Serve a nose-balanced plate at Flipper Sushi' },
    { id: 'harbor_farm', text: 'Water & harvest a crop on Cottage Lane' },
    { id: 'harbor_tailor', text: 'Try on & buy an outfit at Button & Flipper Tailor' },
    { id: 'harbor_island', text: 'Visit the Gray Seal Keeper on Button Island' },
  ];

  // Key landmark coordinates for beacons, jobs & interactions
  const LANDMARKS = {
    post_office: new THREE.Vector3(0, 0.48, -5.6),
    sushi_counter: new THREE.Vector3(8.2, 0.48, -4.3),
    tailor_shop: new THREE.Vector3(8.5, 0.48, 0.2),
    farm_beds: new THREE.Vector3(-8.4, 0.48, -1.2),
    farm_gate: new THREE.Vector3(-8.2, 0.35, 3.6),
    clock_pier: new THREE.Vector3(0.0, 0.35, 4.1),
    bath_lane: new THREE.Vector3(8.6, 0.35, 3.6),
    button_island: new THREE.Vector3(6.8, 0.35, 9.5),
  };

  // =========================================================
  // 1. HARBOR TERRAIN, COBBLESTONE TOWN, WATERFRONT & SEABED
  // =========================================================
  const deepSlab = new THREE.Mesh(
    new THREE.BoxGeometry(28.0, 0.6, 28.0),
    makeClay(0xc7b194)
  );
  deepSlab.position.set(0, -1.45, 0);
  deepSlab.receiveShadow = true;
  roomGroup.add(deepSlab);

  // Sandy harbor seabed
  const seabed = new THREE.Mesh(
    new THREE.BoxGeometry(27.6, 0.14, 12.2),
    makeClay(PALETTE.sandWet)
  );
  seabed.position.set(0, -1.14, 7.7);
  seabed.receiveShadow = true;
  roomGroup.add(seabed);

  // Elevated Harbor Town land terrace (z in [-13.6, 2.3], top y = 0.45)
  const townLand = new THREE.Mesh(
    makeRoundedBox(27.6, 1.62, 16.0, 0.14),
    makeClay(0xa7c796) // soft storybook sage grass
  );
  townLand.position.set(0, -0.36, -5.65);
  townLand.receiveShadow = true;
  roomGroup.add(townLand);

  // Warm stone seawall quay along z = 2.3
  const seawall = new THREE.Mesh(
    makeRoundedBox(27.6, 1.56, 0.42, 0.06),
    makeClay(0xd5c9b8)
  );
  seawall.position.set(0, -0.34, 2.25);
  seawall.receiveShadow = true;
  roomGroup.add(seawall);

  // Cobblestone Clock Square Plaza + Market Street + Cottage Lane Paths
  const plazaMat = makeClay(0xefe2cc);
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.7, 0.04, 32), plazaMat);
  plaza.position.set(0, 0.46, -2.1);
  plaza.receiveShadow = true;
  roomGroup.add(plaza);

  const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(21.5, 0.035, 2.4), plazaMat);
  mainRoad.position.set(0, 0.458, -2.0);
  mainRoad.receiveShadow = true;
  roomGroup.add(mainRoad);

  const waterfrontWalk = new THREE.Mesh(new THREE.BoxGeometry(24.0, 0.04, 2.2), makeClay(0xd8bd98));
  waterfrontWalk.position.set(0, 0.46, 1.15);
  waterfrontWalk.receiveShadow = true;
  roomGroup.add(waterfrontWalk);

  // Walkable main town deck surface!
  surfaces.push({
    id: 'harborTownLand',
    minX: -13.6,
    maxX: 13.6,
    minZ: -13.6,
    maxZ: 2.35,
    height: 0.46,
    walkable: true,
    bouncy: false,
    label: 'Harbor Town',
  });

  // Sparkling translucent turquoise Harbor Bay water!
  const waterMat = makeWater(PALETTE.seaShallow, 0.72);
  const waterSurface = new THREE.Mesh(new THREE.PlaneGeometry(27.6, 11.4), waterMat);
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.set(0, 0.02, 7.95);
  waterSurface.receiveShadow = true;
  roomGroup.add(waterSurface);

  // =========================================================
  // 2. THREE WATERFRONT PIERS (Farm Gate, Clock Square Pier, Bath Lane)
  // =========================================================
  function buildDock(id, x, z, width, length, label) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const deck = new THREE.Mesh(makeRoundedBox(width, 0.14, length, 0.04), makeMatte(PALETTE.pierWood));
    deck.position.y = 0.36;
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);

    for (const px of [-width / 2 + 0.25, width / 2 - 0.25]) {
      for (const pz of [-length / 2 + 0.3, length / 2 - 0.3]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.7, 10), makeMatte(PALETTE.woodDark));
        post.position.set(px, -0.15, pz);
        post.castShadow = true;
        g.add(post);
      }
    }
    roomGroup.add(g);

    surfaces.push({
      id,
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: z - length / 2,
      maxZ: z + length / 2,
      height: 0.43,
      walkable: true,
      bouncy: false,
      label,
    });
    return g;
  }

  buildDock('farmGateDock', -8.2, 3.55, 2.8, 2.7, 'Farm Gate Dock');
  const clockPierGroup = buildDock('clockSquarePier', 0.0, 3.85, 3.4, 3.3, 'Clock Square Pier');
  buildDock('bathLaneDock', 8.6, 3.55, 2.8, 2.7, 'Bath Lane Dock');

  // Dock signposts / cargo crates for visual storytelling
  const farmCrate = new THREE.Mesh(makeRoundedBox(0.65, 0.55, 0.65, 0.04), makeMatte(PALETTE.woodWarm));
  farmCrate.position.set(-9.1, 0.72, 2.95);
  farmCrate.castShadow = true;
  roomGroup.add(farmCrate);

  // =========================================================
  // 3. POST OFFICE CENTRAL (Envelope Roof + Clock + Mail Board!)
  // =========================================================
  const poGroup = new THREE.Group();
  poGroup.position.set(0, 0.46, -8.5);
  roomGroup.add(poGroup);

  const poBody = new THREE.Mesh(makeRoundedBox(5.6, 2.6, 3.6, 0.08), makeMatte(0xfff5e4));
  poBody.position.y = 1.3;
  poBody.castShadow = true;
  poBody.receiveShadow = true;
  poGroup.add(poBody);

  const poRoof = new THREE.Mesh(new THREE.ConeGeometry(4.45, 1.9, 4), makeMatte(0xc95f56));
  poRoof.rotation.y = Math.PI / 4;
  poRoof.scale.set(1.05, 1.0, 0.78);
  poRoof.position.y = 3.5;
  poRoof.castShadow = true;
  poGroup.add(poRoof);

  // Iconic giant folded cream envelope sign with red wax seal on roof!
  const envSign = new THREE.Mesh(makeRoundedBox(2.05, 1.25, 0.22, 0.04), makeMatte(0xfffaf0));
  envSign.position.set(0, 3.35, 1.45);
  envSign.castShadow = true;
  poGroup.add(envSign);
  const envSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.1, 14), makeGlossy(0xd94c48));
  envSeal.rotation.x = Math.PI / 2;
  envSeal.position.set(0, 3.35, 1.56);
  poGroup.add(envSeal);

  // Golden Clock Face on front gable
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.12, 20), makeGlossy(PALETTE.brass));
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.set(0, 2.05, 1.82);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.38, 18), new THREE.MeshBasicMaterial({ color: 0xfffcf4 }));
  clockFace.position.set(0, 2.05, 1.89);
  poGroup.add(clockRim, clockFace);

  // Warm double wooden doors
  const poDoor = new THREE.Mesh(makeRoundedBox(1.15, 1.35, 0.12, 0.04), makeMatte(PALETTE.woodDark));
  poDoor.position.set(0, 0.68, 1.82);
  poGroup.add(poDoor);

  // Interactive Mail & Freight Board out front!
  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 0.46, -5.85);
  roomGroup.add(boardGroup);

  for (const bx of [-0.65, 0.65]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.35, 8), makeMatte(PALETTE.woodDark));
    leg.position.set(bx, 0.67, 0);
    leg.castShadow = true;
    boardGroup.add(leg);
  }
  const boardPanel = new THREE.Mesh(makeRoundedBox(1.75, 1.05, 0.12, 0.04), makeMatte(0xc48f5a));
  boardPanel.position.set(0, 1.1, 0);
  boardPanel.castShadow = true;
  boardGroup.add(boardPanel);

  // 3 pinned paper job cards on the physical board!
  const cardCols = [0xfff8e6, 0xe4f5f0, 0xffece6];
  cardCols.forEach((col, i) => {
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.04), makeMatte(col));
    card.position.set((i - 1) * 0.5, 1.1, 0.07);
    card.rotation.z = (i - 1) * 0.06;
    boardGroup.add(card);
  });

  surfaces.push({
    id: 'postOffice',
    minX: -2.9,
    maxX: 2.9,
    minZ: -10.4,
    maxZ: -6.5,
    height: 4.5,
    walkable: false,
    bouncy: false,
  });

  // Central Seal Fountain in Clock Square!
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0.46, -1.75);
  roomGroup.add(fountainGroup);

  const basinOuter = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.42, 20), makeMatte(0xdcd3c6));
  basinOuter.position.y = 0.21;
  basinOuter.castShadow = true;
  basinOuter.receiveShadow = true;
  const basinWater = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.36, 18), makeWater(PALETTE.poolWater, 0.8));
  basinWater.position.y = 0.23;
  const statuePedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.72, 12), makeMatte(0xd0c6b8));
  statuePedestal.position.y = 0.45;
  const statueSeal = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), makeMatte(0xc9c2b8));
  statueSeal.scale.set(0.9, 1.25, 1.1);
  statueSeal.position.y = 0.98;
  fountainGroup.add(basinOuter, basinWater, statuePedestal, statueSeal);

  surfaces.push({
    id: 'fountain',
    minX: -1.2,
    maxX: 1.2,
    minZ: -2.95,
    maxZ: -0.55,
    height: 1.4,
    walkable: false,
    bouncy: false,
  });

  // =========================================================
  // 4. FLIPPER SUSHI COUNTER (Spotted Seal Chef + Serving Seats!)
  // =========================================================
  const sushiGroup = new THREE.Group();
  sushiGroup.position.set(8.2, 0.46, -7.2);
  roomGroup.add(sushiGroup);

  const sushiShop = new THREE.Mesh(makeRoundedBox(4.8, 2.25, 3.2, 0.08), makeMatte(0xfff4e0));
  sushiShop.position.y = 1.12;
  sushiShop.castShadow = true;
  sushiShop.receiveShadow = true;
  sushiGroup.add(sushiShop);

  const sushiRoof = new THREE.Mesh(makeRoundedBox(5.3, 0.45, 3.8, 0.1), makeMatte(0x52888c));
  sushiRoof.position.y = 2.4;
  sushiRoof.castShadow = true;
  sushiGroup.add(sushiRoof);

  // Giant Salmon Nigiri Roof Sign!
  const nigiriRice = new THREE.Mesh(makeRoundedBox(1.5, 0.55, 0.75, 0.18), makeMatte(0xffffff));
  nigiriRice.position.set(0, 2.88, 0.85);
  const nigiriSalmon = new THREE.Mesh(makeRoundedBox(1.65, 0.25, 0.85, 0.09), makeMatte(0xf28463));
  nigiriSalmon.position.set(0, 3.2, 0.85);
  const nigiriNori = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.85, 0.9), makeMatte(0x2a332d));
  nigiriNori.position.set(0, 2.95, 0.85);
  sushiGroup.add(nigiriRice, nigiriSalmon, nigiriNori);

  // Outdoor serving counter & spotted seal chef!
  const counterBar = new THREE.Mesh(makeRoundedBox(4.2, 0.78, 0.85, 0.05), makeMatte(PALETTE.woodWarm));
  counterBar.position.set(0, 0.39, 2.05);
  counterBar.castShadow = true;
  counterBar.receiveShadow = true;
  sushiGroup.add(counterBar);

  // Spotted Seal Chef behind the counter (pats rice adorably!)
  const chefGroup = new THREE.Group();
  chefGroup.position.set(0, 0.65, 1.35);
  const chefBody = new THREE.Mesh(new THREE.SphereGeometry(0.38, 16, 14), makeMatte(0xe5e3e0));
  chefBody.scale.set(1.05, 1.15, 0.95);
  chefBody.castShadow = true;
  const chefHat = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.28, 14), makeMatte(0xffffff));
  chefHat.position.y = 0.52;
  const chefBand = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.07, 14), makeMatte(PALETTE.coral));
  chefBand.position.y = 0.38;
  chefGroup.add(chefBody, chefHat, chefBand);
  for (const side of [-1, 1]) {
    const ce = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), makeGlossy(0x161416));
    ce.position.set(side * 0.14, 0.18, 0.32);
    chefGroup.add(ce);
  }
  sushiGroup.add(chefGroup);

  // Dining stools & hungry Tabby Diner ("Miso") waiting for sushi!
  const dinerSeatPos = new THREE.Vector3(6.2, 0.46, -3.55);
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.44, 14), makeMatte(PALETTE.mustard));
  stool.position.set(dinerSeatPos.x, 0.68, dinerSeatPos.z);
  stool.castShadow = true;
  roomGroup.add(stool);

  const dinerCat = createCat('tabby');
  dinerCat.root.position.set(dinerSeatPos.x, 0.72, dinerSeatPos.z);
  dinerCat.root.rotation.y = Math.PI;
  roomGroup.add(dinerCat.root);

  surfaces.push({
    id: 'sushiShop',
    minX: 5.7,
    maxX: 10.7,
    minZ: -8.9,
    maxZ: -4.75,
    height: 3.5,
    walkable: false,
    bouncy: false,
  });

  // =========================================================
  // 5. BUTTON & FLIPPER TAILOR SHOP (Market Street East!)
  // =========================================================
  const tailorGroup = new THREE.Group();
  tailorGroup.position.set(10.6, 0.46, -0.35);
  tailorGroup.rotation.y = -Math.PI / 2;
  roomGroup.add(tailorGroup);

  const tailorBody = new THREE.Mesh(makeRoundedBox(3.6, 2.3, 2.8, 0.08), makeMatte(0xfef3e8));
  tailorBody.position.y = 1.15;
  tailorBody.castShadow = true;
  tailorBody.receiveShadow = true;
  tailorGroup.add(tailorBody);

  const tailorRoof = new THREE.Mesh(makeRoundedBox(4.0, 0.48, 3.2, 0.1), makeMatte(PALETTE.sage));
  tailorRoof.position.y = 2.48;
  tailorRoof.castShadow = true;
  tailorGroup.add(tailorRoof);

  // Cute striped awning & golden button emblem!
  for (let i = 0; i < 6; i++) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.08, 0.9),
      makeMatte(i % 2 === 0 ? PALETTE.coral : PALETTE.cream)
    );
    strip.position.set(-1.38 + i * 0.55, 1.65, 1.72);
    strip.rotation.x = 0.28;
    tailorGroup.add(strip);
  }
  const bigButton = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 20), makeGlossy(PALETTE.mustard));
  bigButton.rotation.x = Math.PI / 2;
  bigButton.position.set(0, 2.9, 1.25);
  tailorGroup.add(bigButton);

  // Tuxedo Cat Tailor greeting customers!
  const tailorCat = createCat('tuxedo');
  tailorCat.root.position.set(8.65, 0.46, -0.45);
  tailorCat.root.rotation.y = -Math.PI / 2;
  roomGroup.add(tailorCat.root);

  surfaces.push({
    id: 'tailorShop',
    minX: 9.0,
    maxX: 12.2,
    minZ: -2.25,
    maxZ: 1.55,
    height: 3.2,
    walkable: false,
    bouncy: false,
  });

  // =========================================================
  // 6. COTTAGE LANE: PLAYER COTTAGE, 6 FARM BEDS & BUILDABLE PLOTS!
  // =========================================================
  const cottageGroup = new THREE.Group();
  cottageGroup.position.set(-9.2, 0.46, -7.2);
  roomGroup.add(cottageGroup);

  const cotBody = new THREE.Mesh(makeRoundedBox(3.8, 2.15, 3.2, 0.08), makeMatte(0xfff6e5));
  cotBody.position.y = 1.08;
  cotBody.castShadow = true;
  cotBody.receiveShadow = true;
  cottageGroup.add(cotBody);

  const cotRoof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 1.65, 4), makeMatte(PALETTE.skyBlue));
  cotRoof.rotation.y = Math.PI / 4;
  cotRoof.position.y = 2.95;
  cotRoof.castShadow = true;
  cottageGroup.add(cotRoof);

  surfaces.push({
    id: 'playerCottage',
    minX: -11.2,
    maxX: -7.2,
    minZ: -9.0,
    maxZ: -5.4,
    height: 3.6,
    walkable: false,
    bouncy: false,
  });

  // 6 Interactive Farm Soil Beds (3x2 grid on Cottage Lane!)
  const farmBedMeshes = [];
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const bx = -10.2 + col * 1.75;
    const bz = -2.45 + row * 1.65;

    const bedGroup = new THREE.Group();
    bedGroup.position.set(bx, 0.46, bz);
    roomGroup.add(bedGroup);

    const frame = new THREE.Mesh(makeRoundedBox(1.38, 0.16, 1.18, 0.04), makeMatte(PALETTE.woodWarm));
    frame.position.y = 0.08;
    frame.receiveShadow = true;
    bedGroup.add(frame);

    const soilMat = makeClay(0x7a5940);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.98), soilMat);
    soil.position.y = 0.11;
    soil.receiveShadow = true;
    bedGroup.add(soil);

    const plantHolder = new THREE.Group();
    plantHolder.position.y = 0.18;
    bedGroup.add(plantHolder);

    farmBedMeshes.push({
      idx: i,
      x: bx,
      z: bz,
      soilMat,
      plantHolder,
    });
  }

  function refreshFarmVisuals() {
    economy.state.farmBeds.forEach((bed, i) => {
      const m = farmBedMeshes[i];
      if (!m) return;
      m.plantHolder.clear();
      // Darker moist soil when watered!
      m.soilMat.color.setHex(bed.watered ? 0x523927 : 0x7e5c43);

      if (bed.stage === 1) {
        // Cute green sprout shoots!
        for (const sx of [-0.28, 0, 0.28]) {
          const leafA = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), makeMatte(PALETTE.sage));
          leafA.scale.set(1.2, 0.45, 0.7);
          leafA.position.set(sx - 0.06, 0.12, 0);
          leafA.rotation.z = 0.4;
          const leafB = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), makeMatte(PALETTE.sageDark));
          leafB.scale.set(1.2, 0.45, 0.7);
          leafB.position.set(sx + 0.06, 0.14, 0.04);
          leafB.rotation.z = -0.4;
          m.plantHolder.add(leafA, leafB);
        }
      } else if (bed.stage === 2) {
        // Ripe glowing harvestable crops!
        const crop = CROP_TYPES.find((c) => c.id === bed.cropId) || CROP_TYPES[0];
        for (const sx of [-0.32, 0, 0.32]) {
          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), makeMatte(crop.color));
          fruit.scale.set(0.95, 1.25, 0.95);
          fruit.position.set(sx, 0.22, 0);
          fruit.castShadow = true;
          const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 5), makeMatte(PALETTE.sage));
          tuft.position.set(sx, 0.44, 0);
          m.plantHolder.add(fruit, tuft);
        }
      }
    });
  }
  refreshFarmVisuals();

  // =========================================================
  // 7. BUILDABLE VILLAGE PROJECTS (Greenhouse, Market Stall, Lantern Arch!)
  // =========================================================
  const projectMeshes = {};

  // A) Glass Greenhouse (beside Cottage Lane)
  const greenhouseGroup = new THREE.Group();
  greenhouseGroup.position.set(-11.4, 0.46, -4.4);
  const ghGlass = new THREE.Mesh(makeRoundedBox(2.2, 1.8, 2.6, 0.1), makeGlass(0xdcf8ff, 0.45));
  ghGlass.position.y = 0.95;
  const ghFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.22, 2.7), makeMatte(PALETTE.cream));
  ghFrame.position.y = 0.11;
  const ghPlants = new THREE.Mesh(new THREE.SphereGeometry(0.65, 12, 10), makeMatte(PALETTE.sage));
  ghPlants.scale.set(1.1, 0.7, 1.4);
  ghPlants.position.y = 0.52;
  greenhouseGroup.add(ghGlass, ghFrame, ghPlants);
  roomGroup.add(greenhouseGroup);
  projectMeshes.greenhouse = greenhouseGroup;

  // B) Harbor Market Stall (in Clock Square)
  const stallGroup = new THREE.Group();
  stallGroup.position.set(3.9, 0.46, -5.2);
  const stallDesk = new THREE.Mesh(makeRoundedBox(2.1, 0.78, 1.15, 0.05), makeMatte(PALETTE.woodWarm));
  stallDesk.position.y = 0.39;
  stallDesk.castShadow = true;
  const stallCanopy = new THREE.Mesh(makeRoundedBox(2.35, 0.22, 1.4, 0.06), makeMatte(PALETTE.coral));
  stallCanopy.position.y = 1.85;
  stallCanopy.castShadow = true;
  for (const sx of [-0.95, 0.95]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.8, 8), makeMatte(PALETTE.woodDark));
    p.position.set(sx, 0.9, -0.42);
    stallGroup.add(p);
  }
  stallGroup.add(stallDesk, stallCanopy);
  roomGroup.add(stallGroup);
  projectMeshes.market_stall = stallGroup;

  // C) Lantern Pier Archway (over Clock Square Pier!)
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0.43, 2.55);
  for (const ax of [-1.5, 1.5]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.25, 8), makeMatte(PALETTE.woodDark));
    post.position.set(ax, 1.12, 0);
    archGroup.add(post);
  }
  const crossBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 3.25, 8), makeMatte(PALETTE.woodDark));
  crossBeam.rotation.z = Math.PI / 2;
  crossBeam.position.y = 2.15;
  archGroup.add(crossBeam);
  for (let i = -2; i <= 2; i++) {
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 10),
      new THREE.MeshStandardMaterial({
        color: 0xffd578,
        emissive: 0xffa842,
        emissiveIntensity: 0.75,
        roughness: 0.4,
      })
    );
    lantern.position.set(i * 0.62, 1.92 - Math.abs(i) * 0.04, 0);
    archGroup.add(lantern);
  }
  const archLight = new THREE.PointLight(0xffbe6b, 4.5, 9, 1.5);
  archLight.position.set(0, 1.85, 0);
  archGroup.add(archLight);
  roomGroup.add(archGroup);
  projectMeshes.lantern_arch = archGroup;

  function refreshProjectVisuals() {
    for (const [id, mesh] of Object.entries(projectMeshes)) {
      mesh.visible = economy.state.builtProjects.includes(id);
    }
  }
  refreshProjectVisuals();

  // =========================================================
  // 8. BUTTON ISLAND (Offshore Cherry Blossom & Lantern Island!)
  // =========================================================
  const islandGroup = new THREE.Group();
  islandGroup.position.set(7.4, 0, 10.2);
  roomGroup.add(islandGroup);

  const islandSand = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.1, 1.45, 22), makeClay(PALETTE.sandLight));
  islandSand.position.y = -0.45;
  islandSand.receiveShadow = true;
  islandGroup.add(islandSand);

  const islandGrass = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.9, 0.25, 18), makeClay(0xa2c794));
  islandGrass.position.y = 0.24;
  islandGrass.receiveShadow = true;
  islandGroup.add(islandGrass);

  // Shuttered Island Post Hut & Tea Room!
  const hutBody = new THREE.Mesh(makeRoundedBox(2.0, 1.35, 1.65, 0.06), makeMatte(0xc99c6e));
  hutBody.position.set(-0.6, 1.0, -0.35);
  hutBody.castShadow = true;
  const hutRoof = new THREE.Mesh(new THREE.ConeGeometry(1.75, 1.05, 4), makeMatte(0xb85e54));
  hutRoof.rotation.y = Math.PI / 4;
  hutRoof.position.set(-0.6, 2.15, -0.35);
  hutRoof.castShadow = true;
  islandGroup.add(hutBody, hutRoof);

  // Blooming Pink Cherry Blossom Tree!
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.65, 8), makeMatte(0x7c5742));
  trunk.position.set(1.35, 1.05, -0.2);
  trunk.castShadow = true;
  islandGroup.add(trunk);
  for (const [cx, cy, cz, cr] of [
    [1.35, 2.15, -0.2, 0.95],
    [0.75, 1.95, 0.25, 0.68],
    [1.95, 1.9, 0.15, 0.72],
  ]) {
    const blossom = new THREE.Mesh(new THREE.SphereGeometry(cr, 14, 12), makeMatte(0xf9b7c8));
    blossom.position.set(cx, cy, cz);
    blossom.castShadow = true;
    islandGroup.add(blossom);
  }

  // Warm Glowing Island Stone Lantern!
  const stoneLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 1.15, 6), makeMatte(0xbab1a6));
  stoneLantern.position.set(2.35, 0.85, 1.05);
  const lanternGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 10),
    new THREE.MeshStandardMaterial({ color: 0xffe48f, emissive: 0xffb340, emissiveIntensity: 1.0 })
  );
  lanternGlow.position.set(2.35, 1.38, 1.05);
  const islandLight = new THREE.PointLight(0xffbd59, 4.5, 8.5, 1.4);
  islandLight.position.set(2.35, 1.5, 1.05);
  islandGroup.add(stoneLantern, lanternGlow, islandLight);

  // Gray Seal Keeper waving on Button Island!
  const keeperGroup = new THREE.Group();
  keeperGroup.position.set(0.6, 0.65, 1.15);
  const keeperBody = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), makeMatte(0xb5b8bd));
  keeperBody.scale.set(1.05, 1.12, 0.95);
  keeperBody.castShadow = true;
  const keeperCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12), makeMatte(0x3a6491));
  keeperCap.position.y = 0.42;
  keeperGroup.add(keeperBody, keeperCap);
  islandGroup.add(keeperGroup);

  surfaces.push({
    id: 'buttonIsland',
    minX: 4.1,
    maxX: 10.7,
    minZ: 7.0,
    maxZ: 13.0,
    height: 0.36,
    walkable: true,
    bouncy: false,
    label: 'Button Island',
  });

  // =========================================================
  // 9. DRIVEABLE 3-SLOT CARGO BOAT ("PUDDLE POST")!
  // =========================================================
  const boatGroup = new THREE.Group();
  boatGroup.position.set(2.4, 0.08, 5.1);
  roomGroup.add(boatGroup);

  // Cream-and-teal hull!
  const hullLower = new THREE.Mesh(makeRoundedBox(1.55, 0.46, 2.85, 0.18), makeMatte(0x529aa0));
  hullLower.position.y = 0.08;
  hullLower.castShadow = true;
  hullLower.receiveShadow = true;
  boatGroup.add(hullLower);

  const deckFloor = new THREE.Mesh(makeRoundedBox(1.38, 0.1, 2.55, 0.1), makeMatte(PALETTE.woodFloorA));
  deckFloor.position.y = 0.31;
  deckFloor.receiveShadow = true;
  boatGroup.add(deckFloor);

  // Envelope-shaped canopy roof over helm!
  for (const px of [-0.62, 0.62]) {
    for (const pz of [-0.6, 0.85]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 1.15, 8), makeMatte(0xfff6e5));
      post.position.set(px, 0.88, pz);
      boatGroup.add(post);
    }
  }
  const boatRoof = new THREE.Mesh(makeRoundedBox(1.52, 0.14, 1.75, 0.06), makeMatte(0xfff8ea));
  boatRoof.position.set(0, 1.48, 0.12);
  boatRoof.castShadow = true;
  boatGroup.add(boatRoof);

  // Red life-ring buoy on hull side!
  for (const side of [-1, 1]) {
    const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.06, 8, 16), makeMatte(PALETTE.coral));
    buoy.rotation.y = Math.PI / 2;
    buoy.position.set(side * 0.8, 0.25, 0.2);
    boatGroup.add(buoy);
  }

  // Helm wheel & brass bell!
  const helmWheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.032, 8, 16), makeMatte(PALETTE.woodDark));
  helmWheel.position.set(0, 0.72, 0.85);
  boatGroup.add(helmWheel);

  // 3 visible Cargo Slots on aft deck!
  const boatCargoMeshes = [];
  for (let i = 0; i < 3; i++) {
    const crate = new THREE.Mesh(makeRoundedBox(0.46, 0.42, 0.46, 0.04), makeMatte(0xdba25e));
    crate.position.set((i - 1) * 0.46, 0.56, -0.82);
    crate.castShadow = true;
    crate.visible = false;
    boatGroup.add(crate);
    boatCargoMeshes.push(crate);
  }

  const boat = {
    group: boatGroup,
    x: 2.4,
    z: 5.1,
    vx: 0,
    vz: 0,
    yaw: 0.4,
    piloted: false,
    cargoCount: 0,
    setCargoCount(n) {
      this.cargoCount = Math.max(0, Math.min(3, n));
      boatCargoMeshes.forEach((m, idx) => {
        m.visible = idx < this.cargoCount;
      });
    },
  };

  // =========================================================
  // 10. BESPECTACLED CALICO CAT COMPANION ("BUTTON")!
  // =========================================================
  const companion = createCat('calico');
  companion.root.position.set(-1.35, 0.46, -0.6);
  roomGroup.add(companion.root);

  const companionState = {
    x: -1.35,
    y: 0.46,
    z: -0.6,
    yaw: 0.3,
  };

  // =========================================================
  // 11. FLOATING GOLDEN 3D WAYPOINT BEACON (Guides Active Jobs!)
  // =========================================================
  const beaconGroup = new THREE.Group();
  const beaconGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffd95c,
      emissive: 0xffa834,
      emissiveIntensity: 0.7,
      roughness: 0.2,
    })
  );
  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(0.55, 0.72, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe478, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = -1.65;
  beaconGroup.add(beaconGem, beaconRing);
  beaconGroup.visible = false;
  roomGroup.add(beaconGroup);

  // Decorative pastel harbor trees & lantern posts around the perimeter
  for (const [tx, tz] of [
    [-12.2, -11.0],
    [-5.8, -11.2],
    [4.8, -11.0],
    [12.0, -10.6],
    [-12.4, 0.2],
  ]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 1.2, 8), makeMatte(PALETTE.woodDark));
    tr.position.set(tx, 1.05, tz);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.85, 12, 10), makeMatte(PALETTE.sage));
    crown.position.set(tx, 2.0, tz);
    crown.castShadow = true;
    roomGroup.add(tr, crown);
  }

  // =========================================================
  // ACTIVE SUSHI CARRY STATE
  // =========================================================
  let carriedSushi = null;

  // =========================================================
  // LIGHTING & INTERACTIONS!
  // =========================================================
  function getLighting(isAlt) {
    if (isAlt) {
      // Magical Spirited Away–inspired Lantern Evening Crossing!
      return {
        bg: 0x354663,
        sunColor: 0xffb380,
        sunIntensity: 0.65,
        hemiSky: 0x7b92c4,
        hemiGround: 0x454052,
        hemiIntensity: 0.62,
        modeLabel: 'Lantern Eve',
      };
    }
    return {
      bg: 0xdff0f5,
      sunColor: 0xfff7e2,
      sunIntensity: 1.62,
      hemiSky: 0xf4fbff,
      hemiGround: 0xdfd0b8,
      hemiIntensity: 0.9,
      modeLabel: 'Harbor Day',
    };
  }

  function findCustomInteractable(sealState) {
    // 0) If currently piloting the Puddle Post boat:
    if (boat.piloted) {
      const job = economy.state.activeJob;
      if (job && job.kind === 'freight') {
        const targetKey = job.phase === 'pickup' ? job.pickup : job.dropoff;
        const tPos = LANDMARKS[targetKey];
        if (tPos && Math.hypot(boat.x - tPos.x, boat.z - tPos.z) < 3.6) {
          return {
            type: 'freight_dock',
            label:
              job.phase === 'pickup'
                ? `Press F to load ${job.cargo} onto boat`
                : `Press F to deliver ${job.cargo} (+${job.reward} 🐚)`,
          };
        }
      }
      if (job && job.kind === 'mail' && job.phase === 'dropoff' && job.dropoff === 'button_island') {
        if (Math.hypot(boat.x - LANDMARKS.button_island.x, boat.z - LANDMARKS.button_island.z) < 4.5) {
          return { type: 'job_step', label: `Press F to deliver ${job.cargo} to Button Island (+${job.reward} 🐚)` };
        }
      }
      return { type: 'disembark_boat', label: 'Steering Puddle Post — WASD drive · E ring bell · F hop off' };
    }

    // 1) Board the Puddle Post Cargo Boat!
    if (Math.hypot(sealState.x - boat.x, sealState.z - boat.z) < 2.4) {
      return { type: 'board_boat', label: 'Press F to board & steer Puddle Post cargo boat ⛵' };
    }

    // 2) Active Mail / Farm / Freight pickup or drop-off on foot!
    const job = economy.state.activeJob;
    if (job && job.kind === 'mail') {
      const targetKey = job.phase === 'pickup' ? job.pickup : job.dropoff;
      const tPos = LANDMARKS[targetKey];
      if (tPos && Math.hypot(sealState.x - tPos.x, sealState.z - tPos.z) < 2.5) {
        return {
          type: 'job_step',
          label:
            job.phase === 'pickup'
              ? `Press F to pick up ${job.cargo}`
              : `Press F to deliver ${job.cargo} (+${job.reward} 🐚)`,
        };
      }
    }
    if (job && job.kind === 'farm' && job.phase === 'dropoff') {
      if (Math.hypot(sealState.x - LANDMARKS.sushi_counter.x, sealState.z - LANDMARKS.sushi_counter.z) < 2.6) {
        return { type: 'job_step', label: `Press F to deliver Fresh Produce (+${job.reward} 🐚)` };
      }
    }

    // 3) Post Office Mail & Freight Board
    if (Math.hypot(sealState.x - LANDMARKS.post_office.x, sealState.z - LANDMARKS.post_office.z) < 2.2) {
      return { type: 'open_board', label: 'Press F to open Mail & Freight Board 📮' };
    }

    // 4) Button & Flipper Tailor Shop
    if (Math.hypot(sealState.x - LANDMARKS.tailor_shop.x, sealState.z - LANDMARKS.tailor_shop.z) < 2.2) {
      return { type: 'open_tailor', label: 'Press F to browse Button & Flipper Tailor 👒' };
    }

    // 5) Flipper Sushi Counter — Balance plate on nose or serve!
    if (carriedSushi) {
      if (Math.hypot(sealState.x - dinerSeatPos.x, sealState.z - dinerSeatPos.z) < 2.2) {
        return { type: 'serve_sushi', label: `Press F or Bark (E) to serve ${carriedSushi.name}!` };
      }
    } else if (Math.hypot(sealState.x - LANDMARKS.sushi_counter.x, sealState.z - LANDMARKS.sushi_counter.z) < 2.2) {
      return { type: 'grab_sushi', label: 'Press F to balance a fresh sushi plate on your nose 🍣' };
    }

    // 6) Cottage Lane 6 Farm Beds
    for (const bedMesh of farmBedMeshes) {
      if (Math.hypot(sealState.x - bedMesh.x, sealState.z - bedMesh.z) < 1.15) {
        const bed = economy.state.farmBeds[bedMesh.idx];
        const verb =
          bed.stage === 0
            ? 'plant seeds'
            : bed.stage === 1 && !bed.watered
              ? 'water sprout with flipper'
              : bed.stage === 2
                ? 'harvest ripe crop (+🐚)'
                : 'growing — click Next Morning to ripen!';
        return { type: 'farm_bed', bedIdx: bedMesh.idx, label: `Press F to ${verb}` };
      }
    }

    return null;
  }

  function deliverSushiPlate(ctx) {
    if (!carriedSushi) return;
    const dish = carriedSushi;
    carriedSushi = null;
    ctx.seal.setNoseCargo(null);
    const pay = dish.price;
    economy.addShells(pay);
    ctx.refreshHud?.();
    dinerCat.triggerCelebrate();
    companion.triggerCelebrate();
    ctx.audio.playTodoChime();
    ctx.particles.spawnHearts(dinerSeatPos.x, 1.4, dinerSeatPos.z, 6);
    ctx.showSpeechBubble(`YUM! +${pay} 🐚`, dinerSeatPos);
    ctx.completeTodo('harbor_sushi');

    const job = economy.state.activeJob;
    if (job && job.kind === 'sushi') {
      job.progress = (job.progress || 0) + 1;
      if (job.progress >= (job.targetCount || 3)) {
        const res = economy.completeActiveJob();
        if (res) {
          ctx.showSpeechBubble(`SHIFT DONE! +${res.pay} 🐚`);
          ctx.particles.spawnConfetti(dinerSeatPos.x, 1.8, dinerSeatPos.z, 20);
          ctx.completeTodo('harbor_mail');
        }
      }
      economy.save();
      ctx.refreshHud?.();
    }
  }

  function onCustomInteract(target, ctx) {
    if (target.type === 'board_boat') {
      boat.piloted = true;
      ctx.audio.playStageBell();
      ctx.showSpeechBubble('ALL ABOARD! ⛵');
      ctx.completeTodo('harbor_boat');
      return;
    }

    if (target.type === 'disembark_boat') {
      boat.piloted = false;
      // Gently hop onto nearest dock if close, else swim!
      const docks = [LANDMARKS.clock_pier, LANDMARKS.farm_gate, LANDMARKS.bath_lane, LANDMARKS.button_island];
      let nearest = null;
      let bestD = 3.6;
      for (const d of docks) {
        const dist = Math.hypot(boat.x - d.x, boat.z - d.z);
        if (dist < bestD) {
          bestD = dist;
          nearest = d;
        }
      }
      if (nearest) {
        ctx.seal.state.x = nearest.x;
        ctx.seal.state.y = nearest.y + 0.15;
        ctx.seal.state.z = nearest.z;
        ctx.seal.state.inWater = false;
      } else {
        ctx.seal.state.x = boat.x - Math.cos(boat.yaw) * 1.4;
        ctx.seal.state.z = boat.z + Math.sin(boat.yaw) * 1.4;
        ctx.seal.state.y = 0.25;
      }
      ctx.audio.playSplash(false);
      return;
    }

    if (target.type === 'freight_dock') {
      const job = economy.state.activeJob;
      if (!job) return;
      if (job.phase === 'pickup') {
        job.phase = 'dropoff';
        boat.setCargoCount(job.slots || 2);
        economy.save();
        ctx.audio.playStageBell();
        ctx.particles.spawnStars(boat.x, 1.2, boat.z, 10);
        ctx.showSpeechBubble(`LOADED ${job.cargo}!`);
      } else {
        const res = economy.completeActiveJob();
        boat.setCargoCount(0);
        if (res) {
          ctx.audio.playAudienceCheer();
          ctx.particles.spawnConfetti(boat.x, 1.5, boat.z, 22);
          ctx.showSpeechBubble(`DELIVERED! +${res.pay} 🐚`);
          ctx.completeTodo('harbor_mail');
        }
      }
      ctx.refreshHud?.();
      return;
    }

    if (target.type === 'job_step') {
      const job = economy.state.activeJob;
      if (!job) return;
      if (job.phase === 'pickup') {
        job.phase = 'dropoff';
        ctx.seal.setNoseCargo({ kind: 'mail' });
        economy.save();
        ctx.audio.playMischiefPlink();
        ctx.particles.spawnStars(ctx.seal.state.x, ctx.seal.state.y + 0.9, ctx.seal.state.z, 8);
        ctx.showSpeechBubble(`GOT ${job.cargo}!`);
      } else {
        const res = economy.completeActiveJob();
        ctx.seal.setNoseCargo(null);
        if (res) {
          companion.triggerCelebrate();
          ctx.audio.playAudienceCheer();
          ctx.particles.spawnConfetti(ctx.seal.state.x, ctx.seal.state.y + 1.2, ctx.seal.state.z, 22);
          ctx.showSpeechBubble(`MAIL DELIVERED! +${res.pay} 🐚`);
          ctx.completeTodo('harbor_mail');
        }
      }
      ctx.refreshHud?.();
      return;
    }

    if (target.type === 'open_board') {
      ctx.openModal?.('board');
      return;
    }

    if (target.type === 'open_tailor') {
      ctx.openModal?.('tailor');
      return;
    }

    if (target.type === 'grab_sushi') {
      const dish = SUSHI_MENU[Math.floor(Math.random() * SUSHI_MENU.length)];
      carriedSushi = dish;
      ctx.seal.setNoseCargo({ kind: 'sushi', color: dish.color });
      ctx.audio.playMischiefPlink();
      ctx.showSpeechBubble(`BALANCING ${dish.name.toUpperCase()}!`);
      return;
    }

    if (target.type === 'serve_sushi') {
      deliverSushiPlate(ctx);
      return;
    }

    if (target.type === 'farm_bed') {
      const res = economy.interactFarmBed(target.bedIdx);
      refreshFarmVisuals();
      const bm = farmBedMeshes[target.bedIdx];
      if (res?.action === 'planted') {
        ctx.audio.playMischiefPlink();
        ctx.particles.spawnPuff(bm.x, 0.6, bm.z, 5);
        ctx.showSpeechBubble(`PLANTED ${res.crop.name}!`);
      } else if (res?.action === 'watered') {
        ctx.audio.playSplash(false);
        ctx.particles.spawnSplash(bm.x, 0.65, bm.z, 8, 0.65);
        ctx.showSpeechBubble(res.instantRipe ? 'INSTANT RIPE! 🌱' : 'WATERED! 💧');
      } else if (res?.action === 'harvested') {
        ctx.audio.playTodoChime();
        ctx.particles.spawnStars(bm.x, 0.85, bm.z, 8);
        ctx.showSpeechBubble(`HARVESTED! +${res.earned} 🐚`);
        ctx.completeTodo('harbor_farm');
        // Advance active farm order if applicable!
        const job = economy.state.activeJob;
        if (job && job.kind === 'farm' && job.phase === 'pickup') {
          job.progress = (job.progress || 0) + 1;
          if (job.progress >= 2) {
            job.phase = 'dropoff';
            ctx.seal.setNoseCargo({ kind: 'mail' });
            ctx.showSpeechBubble('BRING HARVEST TO SUSHI COUNTER!');
          }
          economy.save();
        }
      }
      ctx.refreshHud?.();
    }
  }

  function onBark(sealState, ctx) {
    if (boat.piloted) {
      ctx.audio.playStageBell();
      ctx.showSpeechBubble('CLANG! CLANG! ⛵');
    }
    if (carriedSushi && Math.hypot(sealState.x - dinerSeatPos.x, sealState.z - dinerSeatPos.z) < 2.5) {
      deliverSushiPlate(ctx);
    }
    companion.triggerCelebrate();
  }

  function callCompanion(sealState, ctx) {
    companion.triggerCelebrate();
    ctx.audio.playSqueak();
    ctx.particles.spawnHearts(companionState.x, companionState.y + 0.85, companionState.z, 4);
    ctx.showSpeechBubble('MEOW! (On it!)', companion.root.position);
  }

  function update(dt, time, sealState, ctx, moveInput = { moveX: 0, moveZ: 0 }) {
    waterSurface.position.y = 0.02 + Math.sin(time * 2.0) * 0.02;

    // Chef patting rice & Keeper waving on Button Island
    chefGroup.position.y = 0.68 + Math.abs(Math.sin(time * 5.2)) * 0.06;
    keeperGroup.rotation.y = Math.sin(time * 2.2) * 0.35;
    dinerCat.update(dt, time, 0);
    tailorCat.update(dt, time, 0);

    // Puddle Post Cargo Boat piloting & gentle harbor bob!
    if (boat.piloted) {
      const mx = moveInput.moveX || 0;
      const mz = moveInput.moveZ || 0;
      const mag = Math.hypot(mx, mz);
      const boatSpeed = 5.4;
      boat.vx = THREE.MathUtils.lerp(boat.vx, mx * boatSpeed, 1 - Math.exp(-3.8 * dt));
      boat.vz = THREE.MathUtils.lerp(boat.vz, mz * boatSpeed, 1 - Math.exp(-3.8 * dt));
      if (mag > 0.08) {
        const desiredYaw = Math.atan2(mx, mz);
        let diff = desiredYaw - boat.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        boat.yaw += diff * (1 - Math.exp(-5.5 * dt));
      }

      let nx = THREE.MathUtils.clamp(boat.x + boat.vx * dt, -12.2, 12.2);
      let nz = THREE.MathUtils.clamp(boat.z + boat.vz * dt, 3.6, 12.2);
      // Keep boat gently outside Button Island's rocky center
      const dIsl = Math.hypot(nx - 7.4, nz - 10.2);
      if (dIsl < 4.0) {
        const push = 4.0 - dIsl;
        nx += ((nx - 7.4) / Math.max(0.01, dIsl)) * push;
        nz += ((nz - 10.2) / Math.max(0.01, dIsl)) * push;
      }
      boat.x = nx;
      boat.z = nz;

      // Seat the seal right at the helm!
      sealState.x = boat.x + Math.sin(boat.yaw) * 0.25;
      sealState.z = boat.z + Math.cos(boat.yaw) * 0.25;
      sealState.y = 0.44 + Math.sin(time * 2.6) * 0.03;
      sealState.yaw = boat.yaw;
      sealState.grounded = true;
      sealState.inWater = false;

      if (Math.hypot(boat.vx, boat.vz) > 1.2 && Math.random() < dt * 9) {
        ctx.particles.spawnRipple(
          boat.x - Math.sin(boat.yaw) * 1.4,
          0.05,
          boat.z - Math.cos(boat.yaw) * 1.4,
          1.1
        );
      }
    } else {
      boat.vx *= Math.exp(-4 * dt);
      boat.vz *= Math.exp(-4 * dt);
    }

    boatGroup.position.set(boat.x, 0.06 + Math.sin(time * 2.4) * 0.035, boat.z);
    boatGroup.rotation.y = boat.yaw;
    boatGroup.rotation.z = Math.sin(time * 1.9) * 0.03;

    // Bespectacled Calico Cat Companion ("Button") follows you around town or rides on the bow!
    let catSpeed = 0;
    if (boat.piloted) {
      companionState.x = boat.x + Math.sin(boat.yaw) * 1.05;
      companionState.z = boat.z + Math.cos(boat.yaw) * 1.05;
      companionState.y = 0.44 + Math.sin(time * 2.6) * 0.03;
      companionState.yaw = boat.yaw;
    } else if (!sealState.inWater) {
      // Follow smoothly on land while staying politely 1.5 units behind!
      const dx = sealState.x - companionState.x;
      const dz = sealState.z - companionState.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1.65 && dist < 16) {
        catSpeed = Math.min(3.8, (dist - 1.3) * 2.2);
        companionState.x += (dx / dist) * catSpeed * dt;
        companionState.z += (dz / dist) * catSpeed * dt;
        companionState.yaw = Math.atan2(dx, dz);
      }
      companionState.y = THREE.MathUtils.lerp(companionState.y, sealState.y, 1 - Math.exp(-8 * dt));
    }
    companion.root.position.set(companionState.x, companionState.y, companionState.z);
    companion.root.rotation.y = companionState.yaw;
    companion.update(dt, time, catSpeed);

    // Check visiting Button Island milestone!
    if (Math.hypot(sealState.x - 7.4, sealState.z - 10.2) < 4.2) {
      ctx.completeTodo('harbor_island');
    }

    // Update 3D Waypoint Beacon for active job!
    const job = economy.state.activeJob;
    if (job) {
      const targetKey = job.phase === 'pickup' ? job.pickup : job.dropoff;
      const pos = LANDMARKS[targetKey];
      if (pos) {
        beaconGroup.visible = true;
        beaconGroup.position.set(pos.x, pos.y + 2.1 + Math.sin(time * 3.5) * 0.25, pos.z);
        beaconGem.rotation.y = time * 2.4;
      }
    } else {
      beaconGroup.visible = false;
    }
  }

  return {
    id: 'harbor',
    name: 'Harbor Town',
    subtitle: 'Deliver letters, serve nose-balanced sushi, farm crops & sail the Puddle Post!',
    roomGroup,
    ROOM_HALF,
    spawn: { x: 0, y: 0.46, z: -3.9, yaw: 0.2 },
    surfaces,
    waterZones,
    props,
    todos,
    boat,
    refreshFarmVisuals,
    refreshProjectVisuals,
    callCompanion,
    getLighting,
    findCustomInteractable,
    onCustomInteract,
    onBark,
    update,
  };
}
