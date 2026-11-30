import * as THREE from 'three';
import { PALETTE, makeClay, makeGlass, makeGlossy, makeRoundedBox } from '../materials.js';
import {
  getCobbleTexture,
  getGrassTexture,
  getSoilTexture,
  getStoneWallTexture,
  getWaterCausticsTexture,
  getWoodPlankTexture,
} from '../textures.js';
import {
  makeCoastalRocks,
  makeFloweringBush,
  makeHarborBunting,
  makePuddlePostBoat,
  makeRedPostbox,
  makeSculptedTree,
  makeTexturedPBR,
  makeTimberBuilding,
  makeVintageLampPost,
} from '../assets.js';
import { createCat } from '../cat.js';
import { createSeal } from '../seal.js';
import { CROP_TYPES, SUSHI_MENU } from '../economy.js';

/**
 * SEAL MAIL — HIGH-CRAFT HARBOR TOWN & HARBOR FREIGHT WORLD!
 * Every building, roof, cobblestone street, pier, tree, boat, and cat/seal NPC
 * uses painterly procedural PBR textures, timber-framed architecture, and real
 * sculpted character rigs.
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

  const LANDMARKS = {
    post_office: new THREE.Vector3(0, 0.48, -5.4),
    sushi_counter: new THREE.Vector3(8.2, 0.48, -4.3),
    tailor_shop: new THREE.Vector3(8.5, 0.48, 0.2),
    farm_beds: new THREE.Vector3(-8.4, 0.48, -1.2),
    farm_gate: new THREE.Vector3(-8.2, 0.35, 3.6),
    clock_pier: new THREE.Vector3(0.0, 0.35, 4.1),
    bath_lane: new THREE.Vector3(8.6, 0.35, 3.6),
    button_island: new THREE.Vector3(6.8, 0.35, 9.5),
  };

  // =========================================================
  // 1. PAINTERLY HARBOR TERRAIN, COASTAL OCEAN HORIZON & SNOW PEAK!
  // =========================================================
  // Wide shimmering outer ocean stretching seamlessly to the horizon (for free 3D camera!)
  const outerOcean = new THREE.Mesh(
    new THREE.CircleGeometry(140, 48),
    new THREE.MeshStandardMaterial({ color: 0x43a8c2, roughness: 0.35, metalness: 0.08 })
  );
  outerOcean.rotation.x = -Math.PI / 2;
  outerOcean.position.set(0, -0.08, 4);
  outerOcean.receiveShadow = true;
  roomGroup.add(outerOcean);

  // Scenic Snow Peak mountain range & lush coastal hills behind Harbor Town (Page 1 Concept Art!)
  const hillsGroup = new THREE.Group();
  roomGroup.add(hillsGroup);

  const hillSpecs = [
    [-22, -26, 13, 8.5, 0x7ea878, false],
    [-8, -28, 12, 7.5, 0x89b37d, false],
    [10, -29, 15, 11.5, 0x7a9688, true], // Snow Peak!
    [25, -24, 14, 13.5, 0x748f8a, true], // Tall Snow Peak summit!
    [30, -8, 10, 6.5, 0x82ab7a, false],
    [-28, -10, 11, 6.0, 0x80a876, false],
  ];
  hillSpecs.forEach(([hx, hz, rad, ht, col, snowy]) => {
    const hill = new THREE.Mesh(new THREE.ConeGeometry(rad, ht, 10), makeClay(col, { roughness: 0.94 }));
    hill.position.set(hx, ht * 0.42 - 0.5, hz);
    hillsGroup.add(hill);
    if (snowy) {
      const cap = new THREE.Mesh(
        new THREE.ConeGeometry(rad * 0.42, ht * 0.42, 10),
        makeClay(0xf7f9fc, { roughness: 0.85 })
      );
      cap.position.set(hx, ht * 0.72 - 0.45, hz);
      hillsGroup.add(cap);
    }
  });

  // Iconic Headland Cliff & Harbor Lighthouse (Lights up after your first delivery — Page 2!)
  const lhGroup = new THREE.Group();
  lhGroup.position.set(-12, 0, -16.5);
  roomGroup.add(lhGroup);

  const lhCliff = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 5.2, 4.2, 10), makeClay(0x8a9c78));
  lhCliff.position.y = 1.9;
  const lhTower = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 1.35, 5.6, 14), makeClay(0xfff8ee));
  lhTower.position.y = 6.2;
  lhTower.castShadow = true;
  const lhStripe = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.18, 1.4, 14), makeClay(0xd65b52));
  lhStripe.position.y = 6.4;
  const lhRoof = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1.1, 14), makeClay(0xd65b52));
  lhRoof.position.y = 9.95;
  const lhGlassMat = new THREE.MeshStandardMaterial({
    color: 0xffe69c,
    emissive: 0xffb845,
    emissiveIntensity: 0.15,
    roughness: 0.15,
  });
  const lhLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.9, 12), lhGlassMat);
  lhLantern.position.y = 9.2;

  // Rotating golden lighthouse beam cone!
  const lhBeamPivot = new THREE.Group();
  lhBeamPivot.position.set(0, 9.2, 0);
  const lhBeam = new THREE.Mesh(
    new THREE.ConeGeometry(3.2, 18, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xffe894,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  lhBeam.rotation.z = -Math.PI / 2;
  lhBeam.position.x = 9;
  lhBeamPivot.add(lhBeam);
  lhBeamPivot.visible = economy.state.deliveriesCount > 0;
  lhGroup.add(lhCliff, lhTower, lhStripe, lhLantern, lhRoof, lhBeamPivot);

  // Fluffy Drifting 3D Pastel Clouds in the Sky!
  const skyClouds = [];
  for (let i = 0; i < 7; i++) {
    const cl = new THREE.Group();
    const cMat = new THREE.MeshBasicMaterial({ color: 0xfffcf7, transparent: true, opacity: 0.92 });
    for (const [cx, cy, cz, cr] of [
      [0, 0, 0, 1.8],
      [1.4, -0.25, 0.2, 1.3],
      [-1.4, -0.3, -0.1, 1.35],
    ]) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(cr, 10, 8), cMat);
      puff.scale.set(1.2, 0.65, 0.9);
      puff.position.set(cx, cy, cz);
      cl.add(puff);
    }
    cl.position.set(-34 + i * 11.5, 16.5 + (i % 3) * 2.4, -22 - (i % 2) * 10);
    roomGroup.add(cl);
    skyClouds.push({ mesh: cl, speed: 0.45 + (i % 3) * 0.18 });
  }

  const deepSlab = new THREE.Mesh(
    new THREE.BoxGeometry(28.0, 0.6, 28.0),
    makeClay(0x9a8977)
  );
  deepSlab.position.set(0, -1.45, 0);
  deepSlab.receiveShadow = true;
  roomGroup.add(deepSlab);

  const seabed = new THREE.Mesh(
    new THREE.BoxGeometry(27.6, 0.14, 12.2),
    makeClay(PALETTE.sandWet)
  );
  seabed.position.set(0, -1.14, 7.7);
  seabed.receiveShadow = true;
  roomGroup.add(seabed);

  // Elevated Harbor Town meadow terrace with painterly grass texture!
  const grassMat = makeTexturedPBR(getGrassTexture(7, 4), { roughness: 0.94 });
  const townLand = new THREE.Mesh(makeRoundedBox(27.6, 1.62, 16.0, 0.14), grassMat);
  townLand.position.set(0, -0.36, -5.65);
  townLand.receiveShadow = true;
  roomGroup.add(townLand);

  // Coastal stone masonry seawall quay along z = 2.25
  const stoneWallMat = makeTexturedPBR(getStoneWallTexture(10, 1), { roughness: 0.92 });
  const seawall = new THREE.Mesh(makeRoundedBox(27.6, 1.56, 0.48, 0.06), stoneWallMat);
  seawall.position.set(0, -0.34, 2.25);
  seawall.castShadow = true;
  seawall.receiveShadow = true;
  roomGroup.add(seawall);

  // Crisp stone coping ledge along the top of the seawall
  const quayCap = new THREE.Mesh(makeRoundedBox(27.7, 0.14, 0.58, 0.04), makeClay(0xe2d8c8));
  quayCap.position.set(0, 0.43, 2.25);
  quayCap.receiveShadow = true;
  roomGroup.add(quayCap);

  // Hand-laid cobblestone Clock Square & Market Street!
  const cobblePlazaMat = makeTexturedPBR(getCobbleTexture(4, 4), { roughness: 0.9 });
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(4.85, 4.95, 0.05, 36), cobblePlazaMat);
  plaza.position.set(0, 0.46, -2.1);
  plaza.receiveShadow = true;
  roomGroup.add(plaza);

  const cobbleRoadMat = makeTexturedPBR(getCobbleTexture(8, 1), { roughness: 0.9 });
  const mainRoad = new THREE.Mesh(new THREE.BoxGeometry(22.0, 0.045, 2.55), cobbleRoadMat);
  mainRoad.position.set(0, 0.458, -2.0);
  mainRoad.receiveShadow = true;
  roomGroup.add(mainRoad);

  // Weathered timber waterfront promenade boardwalk!
  const boardwalkMat = makeTexturedPBR(getWoodPlankTexture('#cf9f6e', 9, 1), { roughness: 0.88 });
  const waterfrontWalk = new THREE.Mesh(new THREE.BoxGeometry(25.2, 0.05, 2.15), boardwalkMat);
  waterfrontWalk.position.set(0, 0.46, 1.15);
  waterfrontWalk.receiveShadow = true;
  roomGroup.add(waterfrontWalk);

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

  // Animated Sparkling Caustics Harbor Bay Water!
  const waterTex = getWaterCausticsTexture(6, 3);
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.84,
    roughness: 0.22,
    metalness: 0.06,
  });
  const waterSurface = new THREE.Mesh(new THREE.PlaneGeometry(27.6, 11.4), waterMat);
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.set(0, 0.02, 7.95);
  waterSurface.receiveShadow = true;
  roomGroup.add(waterSurface);

  // Gently lapping shoreline foam along the seawall!
  const shoreFoam = new THREE.Mesh(
    new THREE.PlaneGeometry(27.4, 0.45),
    new THREE.MeshBasicMaterial({ color: 0xf6feff, transparent: true, opacity: 0.55, depthWrite: false })
  );
  shoreFoam.rotation.x = -Math.PI / 2;
  shoreFoam.position.set(0, 0.035, 2.65);
  roomGroup.add(shoreFoam);

  // =========================================================
  // 2. THREE DETAILED TIMBER PIERS WITH BOLLARDS & BUNTING!
  // =========================================================
  const pierWoodMat = makeTexturedPBR(getWoodPlankTexture('#c99765', 2, 2));
  const pilingMat = makeClay(0x6e4e35, { roughness: 0.92 });
  const ropeMat = makeClay(0xd9c29c);

  function buildDock(id, x, z, width, length, label) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);

    const deck = new THREE.Mesh(makeRoundedBox(width, 0.16, length, 0.04), pierWoodMat);
    deck.position.y = 0.36;
    deck.castShadow = true;
    deck.receiveShadow = true;
    g.add(deck);

    // Timber pilings with coiled rope bollards!
    for (const px of [-width / 2 + 0.24, width / 2 - 0.24]) {
      for (const pz of [-length / 2 + 0.32, 0, length / 2 - 0.32]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.95, 10), pilingMat);
        post.position.set(px, -0.05, pz);
        post.castShadow = true;
        g.add(post);

        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.06, 10), makeClay(0x8e6949));
        cap.position.set(px, 0.93, pz);
        g.add(cap);

        if (pz > 0) {
          const coil = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.032, 6, 14), ropeMat);
          coil.rotation.x = Math.PI / 2;
          coil.position.set(px, 0.64, pz);
          g.add(coil);
        }
      }
    }
    roomGroup.add(g);

    surfaces.push({
      id,
      minX: x - width / 2,
      maxX: x + width / 2,
      minZ: z - length / 2,
      maxZ: z + length / 2,
      height: 0.44,
      walkable: true,
      bouncy: false,
      label,
    });
    return g;
  }

  buildDock('farmGateDock', -8.2, 3.55, 2.9, 2.8, 'Farm Gate Dock');
  buildDock('clockSquarePier', 0.0, 3.85, 3.6, 3.4, 'Clock Square Pier');
  buildDock('bathLaneDock', 8.6, 3.55, 2.9, 2.8, 'Bath Lane Dock');

  // Festive Harbor Bunting across Clock Square Pier!
  roomGroup.add(
    makeHarborBunting(new THREE.Vector3(-1.55, 2.5, 2.3), new THREE.Vector3(1.55, 2.5, 2.3), 10)
  );

  // Stacked timber cargo crates & barrel on Farm Gate Dock
  const dockCrateMat = makeTexturedPBR(getWoodPlankTexture('#d9a868', 1, 1));
  const fCrate1 = new THREE.Mesh(makeRoundedBox(0.62, 0.52, 0.62, 0.03), dockCrateMat);
  fCrate1.position.set(-9.15, 0.7, 2.85);
  fCrate1.castShadow = true;
  const fBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.62, 12), makeClay(0x9a6b44));
  fBarrel.position.set(-9.2, 0.75, 3.6);
  fBarrel.castShadow = true;
  roomGroup.add(fCrate1, fBarrel);

  // =========================================================
  // 3. POST OFFICE CENTRAL (Storybook Timber Hall + Envelope + Clock!)
  // =========================================================
  const poGroup = makeTimberBuilding({
    width: 5.8,
    height: 2.55,
    depth: 3.7,
    ridgeHeight: 1.85,
    wallHex: '#fff5e4',
    shingleColors: ['#c85a50', '#a34038', '#df766c'],
    shutterHex: 0x56878c,
    awningHex: 0xc85a50,
    hasChimney: true,
    hasAwning: true,
    windowCountFront: 2,
  });
  poGroup.position.set(0, 0.46, -8.7);
  roomGroup.add(poGroup);

  // Iconic sculpted folded cream envelope crest mounted above the Post Office roof!
  const envCrest = new THREE.Group();
  envCrest.position.set(0, 3.85, 1.48);
  const envBack = new THREE.Mesh(makeRoundedBox(2.2, 1.32, 0.22, 0.05), makeClay(0xfffaf0));
  envBack.castShadow = true;
  envCrest.add(envBack);

  // Folded triangular flap groove lines
  const flapMat = makeClay(0xd8c8b0);
  for (const side of [-1, 1]) {
    const crease = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.055, 0.05), flapMat);
    crease.position.set(side * 0.52, 0.28, 0.12);
    crease.rotation.z = side * 0.54;
    envCrest.add(crease);
  }
  const envSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.1, 16), makeGlossy(0xd94842));
  envSeal.rotation.x = Math.PI / 2;
  envSeal.position.set(0, -0.02, 0.14);
  envCrest.add(envSeal);
  poGroup.add(envCrest);

  // Golden Ticking Clock Medallion!
  const clockRim = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 22), makeGlossy(PALETTE.brass));
  clockRim.rotation.x = Math.PI / 2;
  clockRim.position.set(0, 2.52, 1.9);
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.38, 20), new THREE.MeshBasicMaterial({ color: 0xfffdf5 }));
  clockFace.position.set(0, 2.52, 1.98);
  const clockHandH = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.02), makeClay(0x3b3532));
  clockHandH.position.set(0, 2.6, 2.0);
  const clockHandM = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.3, 0.02), makeClay(0x3b3532));
  clockHandM.position.set(0.08, 2.52, 2.01);
  clockHandM.rotation.z = -1.2;
  poGroup.add(clockRim, clockFace, clockHandH, clockHandM);

  // Vintage Red Harbor Postbox beside the Post Office door!
  const postbox = makeRedPostbox();
  postbox.position.set(-2.35, 0.46, -6.25);
  roomGroup.add(postbox);

  // Roofed Wooden Mail & Freight Noticeboard!
  const boardGroup = new THREE.Group();
  boardGroup.position.set(0, 0.46, -5.65);
  roomGroup.add(boardGroup);

  for (const bx of [-0.75, 0.75]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 1.65, 8), pilingMat);
    leg.position.set(bx, 0.82, 0);
    leg.castShadow = true;
    boardGroup.add(leg);
  }
  const boardBack = new THREE.Mesh(makeRoundedBox(1.85, 1.05, 0.14, 0.04), makeClay(0x8c5e3c));
  boardBack.position.set(0, 1.05, 0);
  boardBack.castShadow = true;
  const boardCork = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.84, 0.06), makeClay(0xd8ae7e));
  boardCork.position.set(0, 1.05, 0.06);
  const boardRoof = new THREE.Mesh(makeRoundedBox(2.05, 0.14, 0.56, 0.04), makeClay(0xc85a50));
  boardRoof.position.set(0, 1.66, 0.04);
  boardRoof.rotation.x = 0.2;
  boardRoof.castShadow = true;
  boardGroup.add(boardBack, boardCork, boardRoof);

  const cardCols = [0xfff8e6, 0xe4f5f0, 0xffece6];
  cardCols.forEach((col, i) => {
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.52, 0.03), makeClay(col));
    card.position.set((i - 1) * 0.52, 1.05, 0.1);
    card.rotation.z = (i - 1) * 0.07;
    const pin = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), makeGlossy(0xd94842));
    pin.position.set(card.position.x, 1.26, 0.125);
    boardGroup.add(card, pin);
  });

  surfaces.push({
    id: 'postOffice',
    minX: -3.05,
    maxX: 3.05,
    minZ: -10.7,
    maxZ: -6.5,
    height: 4.8,
    walkable: false,
    bouncy: false,
  });

  // Detailed Multi-Tier Clock Square Seal Fountain!
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(0, 0.46, -1.75);
  roomGroup.add(fountainGroup);

  const stoneMat = makeClay(0xd9d0c3, { roughness: 0.9 });
  const rimOuter = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.18, 10, 28), stoneMat);
  rimOuter.rotation.x = Math.PI / 2;
  rimOuter.position.y = 0.34;
  rimOuter.castShadow = true;
  const basinBase = new THREE.Mesh(new THREE.CylinderGeometry(1.22, 1.32, 0.38, 24), stoneMat);
  basinBase.position.y = 0.19;
  basinBase.castShadow = true;
  const fWater = new THREE.Mesh(
    new THREE.CylinderGeometry(1.06, 1.06, 0.34, 24),
    new THREE.MeshStandardMaterial({ color: 0x62cfe0, transparent: true, opacity: 0.82, roughness: 0.15 })
  );
  fWater.position.y = 0.22;
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.85, 14), stoneMat);
  pedestal.position.y = 0.56;
  const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.26, 0.22, 18), stoneMat);
  upperBowl.position.y = 1.02;
  const fSpout = new THREE.Mesh(
    new THREE.SphereGeometry(0.16, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0xdffbff, transparent: true, opacity: 0.85 })
  );
  fSpout.position.y = 1.24;
  fountainGroup.add(rimOuter, basinBase, fWater, pedestal, upperBowl, fSpout);

  surfaces.push({
    id: 'fountain',
    minX: -1.32,
    maxX: 1.32,
    minZ: -3.05,
    maxZ: -0.45,
    height: 1.4,
    walkable: false,
    bouncy: false,
  });

  // =========================================================
  // 4. FLIPPER SUSHI COUNTER (Real Sculpted Spotted Seal Chef!)
  // =========================================================
  const sushiBuilding = makeTimberBuilding({
    width: 4.9,
    height: 2.35,
    depth: 3.3,
    ridgeHeight: 1.45,
    wallHex: '#fff4e0',
    shingleColors: ['#4a7e86', '#356068', '#629aa2'],
    shutterHex: 0xd87a62,
    awningHex: 0x4a7e86,
    hasChimney: false,
    hasAwning: false,
    windowCountFront: 0,
  });
  sushiBuilding.position.set(8.2, 0.46, -7.6);
  roomGroup.add(sushiBuilding);

  // Giant Sculpted Salmon Blanket Nigiri Sign atop Flipper Sushi!
  const nigiriSign = new THREE.Group();
  nigiriSign.position.set(0, 3.65, 1.0);
  const nRice = new THREE.Mesh(makeRoundedBox(1.55, 0.58, 0.82, 0.22), makeClay(0xfffdf8));
  const nSalmon = new THREE.Mesh(makeRoundedBox(1.72, 0.26, 0.9, 0.1), makeClay(0xf28260));
  nSalmon.position.y = 0.32;
  const nNori = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.88, 0.95), makeClay(0x28332b));
  nNori.position.y = 0.08;
  nigiriSign.add(nRice, nSalmon, nNori);
  sushiBuilding.add(nigiriSign);

  // Warm cedar counter bar + hanging cloth noren curtains + glowing red chochin lanterns!
  const counterBar = new THREE.Mesh(
    makeRoundedBox(4.4, 0.78, 0.85, 0.05),
    makeTexturedPBR(getWoodPlankTexture('#cf9c68', 2, 1))
  );
  counterBar.position.set(0, 0.39, 2.35);
  counterBar.castShadow = true;
  counterBar.receiveShadow = true;
  sushiBuilding.add(counterBar);

  // 5 swaying pastel noren cloth curtains!
  const norenPanels = [];
  for (let i = 0; i < 5; i++) {
    const noren = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.62, 0.04),
      makeClay(i % 2 === 0 ? 0x4a7e86 : 0x5c949c)
    );
    noren.position.set(-1.64 + i * 0.82, 1.98, 2.28);
    sushiBuilding.add(noren);
    norenPanels.push({ mesh: noren, phase: i * 0.7 });
  }

  // Twin glowing Japanese red paper lanterns flanking the sushi bar!
  for (const lx of [-2.25, 2.25]) {
    const ch = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xff8c72, emissive: 0xff5a3d, emissiveIntensity: 0.95 })
    );
    ch.scale.set(0.95, 1.28, 0.95);
    ch.position.set(lx, 1.72, 2.38);
    sushiBuilding.add(ch);
  }

  // REAL SCULPTED SPOTTED HARBOR SEAL CHEF behind the counter!
  const chefNpc = createSeal(roomGroup);
  chefNpc.applyCoat(1); // Spotted Harbor!
  chefNpc.setOutfits({ hat: 'cat_ear_baker', neck: 'fish_bow_tie' });
  chefNpc.resetToSpawn(8.2, 0.46, -5.85, 0);

  // Dining stool & hungry upgraded Tabby Cat ("Miso")!
  const dinerSeatPos = new THREE.Vector3(6.2, 0.46, -3.55);
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.28, 0.44, 16), makeClay(PALETTE.mustard));
  stool.position.set(dinerSeatPos.x, 0.68, dinerSeatPos.z);
  stool.castShadow = true;
  roomGroup.add(stool);

  const dinerCat = createCat('tabby');
  dinerCat.root.position.set(dinerSeatPos.x, 0.74, dinerSeatPos.z);
  dinerCat.root.rotation.y = Math.PI;
  roomGroup.add(dinerCat.root);

  surfaces.push({
    id: 'sushiShop',
    minX: 5.65,
    maxX: 10.75,
    minZ: -9.35,
    maxZ: -4.85,
    height: 3.8,
    walkable: false,
    bouncy: false,
  });

  // =========================================================
  // 5. BUTTON & FLIPPER TAILOR SHOP (Half-Timbered Boutique!)
  // =========================================================
  const tailorBuilding = makeTimberBuilding({
    width: 3.9,
    height: 2.35,
    depth: 2.9,
    ridgeHeight: 1.45,
    wallHex: '#fef2e8',
    shingleColors: ['#779e82', '#5b7f66', '#91b89c'],
    shutterHex: 0xe88b73,
    awningHex: 0xe87b64,
    hasChimney: true,
    hasAwning: true,
    windowCountFront: 2,
  });
  tailorBuilding.position.set(10.8, 0.46, -0.35);
  tailorBuilding.rotation.y = -Math.PI / 2;
  roomGroup.add(tailorBuilding);

  // Golden Button Crest Sign on the Tailor Shop!
  const buttonCrest = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 22), makeGlossy(PALETTE.mustard));
  buttonCrest.rotation.x = Math.PI / 2;
  buttonCrest.position.set(0, 3.25, 1.55);
  tailorBuilding.add(buttonCrest);

  const tailorCat = createCat('tuxedo');
  tailorCat.root.position.set(8.65, 0.46, -0.45);
  tailorCat.root.rotation.y = -Math.PI / 2;
  roomGroup.add(tailorCat.root);

  surfaces.push({
    id: 'tailorShop',
    minX: 9.1,
    maxX: 12.5,
    minZ: -2.4,
    maxZ: 1.7,
    height: 3.6,
    walkable: false,
    bouncy: false,
  });

  // =========================================================
  // 6. COTTAGE LANE: STORYBOOK COTTAGE, PICKET FENCE & 6 FARM BEDS!
  // =========================================================
  const cottageBuilding = makeTimberBuilding({
    width: 4.1,
    height: 2.15,
    depth: 3.2,
    ridgeHeight: 1.55,
    wallHex: '#fff7e8',
    shingleColors: ['#7faec9', '#5e8ba6', '#9cc6de'],
    shutterHex: 0xf2c563,
    awningHex: 0x8fb398,
    hasChimney: true,
    hasAwning: true,
    windowCountFront: 2,
  });
  cottageBuilding.position.set(-9.2, 0.46, -7.4);
  roomGroup.add(cottageBuilding);

  // Charming white garden picket fence behind the farm beds!
  const picketMat = makeClay(0xfff9f0);
  for (let i = 0; i < 12; i++) {
    const px = -11.4 + i * 0.52;
    const picket = new THREE.Mesh(makeRoundedBox(0.11, 0.65, 0.06, 0.02), picketMat);
    picket.position.set(px, 0.78, -3.55);
    picket.castShadow = true;
    roomGroup.add(picket);
  }
  const rail = new THREE.Mesh(new THREE.BoxGeometry(5.9, 0.08, 0.05), picketMat);
  rail.position.set(-8.55, 0.86, -3.55);
  roomGroup.add(rail);

  surfaces.push({
    id: 'playerCottage',
    minX: -11.35,
    maxX: -7.05,
    minZ: -9.2,
    maxZ: -5.6,
    height: 3.9,
    walkable: false,
    bouncy: false,
  });

  // 6 Interactive Furrowed-Soil Farm Beds!
  const soilTex = getSoilTexture();
  const bedFrameMat = makeTexturedPBR(getWoodPlankTexture('#b98452', 1, 1));
  const farmBedMeshes = [];
  for (let i = 0; i < 6; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const bx = -10.2 + col * 1.75;
    const bz = -2.45 + row * 1.65;

    const bedGroup = new THREE.Group();
    bedGroup.position.set(bx, 0.46, bz);
    roomGroup.add(bedGroup);

    const frame = new THREE.Mesh(makeRoundedBox(1.42, 0.2, 1.22, 0.04), bedFrameMat);
    frame.position.y = 0.1;
    frame.castShadow = true;
    frame.receiveShadow = true;
    bedGroup.add(frame);

    const soilMat = new THREE.MeshStandardMaterial({ map: soilTex, color: 0xffffff, roughness: 0.95 });
    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.16, 1.02), soilMat);
    soil.position.y = 0.13;
    soil.receiveShadow = true;
    bedGroup.add(soil);

    const plantHolder = new THREE.Group();
    plantHolder.position.y = 0.21;
    bedGroup.add(plantHolder);

    farmBedMeshes.push({ idx: i, x: bx, z: bz, soilMat, plantHolder });
  }

  function refreshFarmVisuals() {
    economy.state.farmBeds.forEach((bed, i) => {
      const m = farmBedMeshes[i];
      if (!m) return;
      m.plantHolder.clear();
      m.soilMat.color.setHex(bed.watered ? 0xa38e7e : 0xffffff);

      if (bed.stage === 1) {
        for (const sx of [-0.3, 0, 0.3]) {
          const leafA = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), makeClay(PALETTE.sage));
          leafA.scale.set(1.2, 0.45, 0.7);
          leafA.position.set(sx - 0.06, 0.12, 0);
          leafA.rotation.z = 0.4;
          const leafB = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), makeClay(PALETTE.sageDark));
          leafB.scale.set(1.2, 0.45, 0.7);
          leafB.position.set(sx + 0.06, 0.14, 0.04);
          leafB.rotation.z = -0.4;
          m.plantHolder.add(leafA, leafB);
        }
      } else if (bed.stage === 2) {
        const crop = CROP_TYPES.find((c) => c.id === bed.cropId) || CROP_TYPES[0];
        for (const sx of [-0.34, 0, 0.34]) {
          const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), makeClay(crop.color));
          fruit.scale.set(0.95, 1.25, 0.95);
          fruit.position.set(sx, 0.22, 0);
          fruit.castShadow = true;
          const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.24, 5), makeClay(PALETTE.sage));
          tuft.position.set(sx, 0.45, 0);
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

  // A) Sunlit Glass Greenhouse
  const greenhouseGroup = new THREE.Group();
  greenhouseGroup.position.set(-11.7, 0.46, -4.4);
  const ghBase = new THREE.Mesh(makeRoundedBox(2.3, 0.45, 2.7, 0.05), stoneWallMat);
  ghBase.position.y = 0.22;
  const ghGlass = new THREE.Mesh(makeRoundedBox(2.15, 1.45, 2.55, 0.08), makeGlass(0xdcf8ff, 0.42));
  ghGlass.position.y = 1.15;
  const ghRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 2.6, 4), makeGlass(0xe8fbff, 0.45));
  ghRoof.rotation.x = Math.PI / 2;
  ghRoof.rotation.y = Math.PI / 4;
  ghRoof.position.y = 2.05;
  const ghLush = makeFloweringBush(0xffd66b, 1.4);
  ghLush.position.y = 0.4;
  greenhouseGroup.add(ghBase, ghGlass, ghRoof, ghLush);
  roomGroup.add(greenhouseGroup);
  projectMeshes.greenhouse = greenhouseGroup;

  // B) Festive Harbor Market Stall
  const stallGroup = new THREE.Group();
  stallGroup.position.set(3.9, 0.46, -5.2);
  const stallDesk = new THREE.Mesh(makeRoundedBox(2.1, 0.78, 1.15, 0.05), dockCrateMat);
  stallDesk.position.y = 0.39;
  stallDesk.castShadow = true;
  for (let i = 0; i < 6; i++) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.1, 1.45),
      makeClay(i % 2 === 0 ? PALETTE.coral : PALETTE.cream)
    );
    strip.position.set(-0.95 + i * 0.38, 1.88, 0);
    strip.rotation.x = 0.18;
    strip.castShadow = true;
    stallGroup.add(strip);
  }
  for (const sx of [-0.95, 0.95]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 1.85, 8), pilingMat);
    p.position.set(sx, 0.92, -0.42);
    stallGroup.add(p);
  }
  stallGroup.add(stallDesk);
  roomGroup.add(stallGroup);
  projectMeshes.market_stall = stallGroup;

  // C) Lantern Pier Archway
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0.44, 2.55);
  for (const ax of [-1.62, 1.62]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 2.35, 8), pilingMat);
    post.position.set(ax, 1.17, 0);
    archGroup.add(post);
  }
  const crossBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 3.55, 8), pilingMat);
  crossBeam.rotation.z = Math.PI / 2;
  crossBeam.position.y = 2.25;
  archGroup.add(crossBeam);
  for (let i = -2; i <= 2; i++) {
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 12, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd578, emissive: 0xffa842, emissiveIntensity: 0.9 })
    );
    lantern.position.set(i * 0.65, 2.0 - Math.abs(i) * 0.05, 0);
    archGroup.add(lantern);
  }
  const archLight = new THREE.PointLight(0xffbe6b, 5.0, 10, 1.5);
  archLight.position.set(0, 1.9, 0);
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
  // 8. BUTTON ISLAND SANCTUARY (Sakura Tree, Tea Hut & Real Seal Keeper!)
  // =========================================================
  const islandGroup = new THREE.Group();
  islandGroup.position.set(7.4, 0, 10.2);
  roomGroup.add(islandGroup);

  const islandSand = new THREE.Mesh(new THREE.CylinderGeometry(3.45, 4.2, 1.45, 26), makeClay(PALETTE.sandLight));
  islandSand.position.y = -0.45;
  islandSand.receiveShadow = true;
  islandGroup.add(islandSand);

  const islandGrass = new THREE.Mesh(new THREE.CylinderGeometry(2.65, 2.95, 0.25, 22), grassMat);
  islandGrass.position.y = 0.24;
  islandGrass.receiveShadow = true;
  islandGroup.add(islandGrass);

  // Coastal granite rocks ringing Button Island's beach!
  const rockA = makeCoastalRocks(0.95);
  rockA.position.set(-2.6, 0.02, 1.4);
  const rockB = makeCoastalRocks(0.8);
  rockB.position.set(2.5, 0.02, -1.6);
  islandGroup.add(rockA, rockB);

  // Cozy Timber Island Post Hut & Tea Room!
  const islandHut = makeTimberBuilding({
    width: 2.35,
    height: 1.45,
    depth: 1.9,
    ridgeHeight: 1.05,
    wallHex: '#f5e6cf',
    shingleColors: ['#b55e50', '#91463a', '#cf7869'],
    shutterHex: 0x6f9e88,
    awningHex: 0x52888c,
    hasChimney: true,
    hasAwning: false,
    windowCountFront: 0,
  });
  islandHut.position.set(-0.75, 0.34, -0.4);
  islandGroup.add(islandHut);

  // Sculpted Blooming Pink Cherry Blossom Tree!
  const sakuraTree = makeSculptedTree('sakura', 1.15);
  sakuraTree.position.set(1.45, 0.34, -0.35);
  islandGroup.add(sakuraTree);

  // Japanese Carved Stone Toro Lantern glowing warmly!
  const toroBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 0.95, 6), stoneMat);
  toroBase.position.set(2.35, 0.72, 1.05);
  const toroGlow = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 0.34, 6),
    new THREE.MeshStandardMaterial({ color: 0xffe48f, emissive: 0xffb340, emissiveIntensity: 1.15 })
  );
  toroGlow.position.set(2.35, 1.32, 1.05);
  const toroRoof = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.32, 6), stoneMat);
  toroRoof.position.set(2.35, 1.62, 1.05);
  const islandLight = new THREE.PointLight(0xffbd59, 5.5, 9.5, 1.4);
  islandLight.position.set(2.35, 1.5, 1.05);
  islandGroup.add(toroBase, toroGlow, toroRoof, islandLight);

  // REAL SCULPTED GRAY SEAL KEEPER waving on Button Island!
  const keeperNpc = createSeal(roomGroup);
  keeperNpc.applyCoat(1); // Harbor coat
  keeperNpc.setOutfits({ hat: 'tin_bell_sailor', neck: 'hot_cocoa_scarf' });
  keeperNpc.resetToSpawn(8.1, 0.36, 11.45, -2.5);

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
  // 9. LUSH SCULPTED TREES, FLOWERING BUSHES & VINTAGE LAMPS!
  // =========================================================
  const treeLayout = [
    [-12.2, -10.8, 'oak', 1.18],
    [-5.8, -11.2, 'sakura', 1.02],
    [4.7, -11.1, 'oak', 1.12],
    [12.0, -10.6, 'pine', 1.15],
    [-12.3, 0.25, 'oak', 0.96],
    [-4.6, -5.8, 'sakura', 0.86],
    [12.2, -4.4, 'oak', 0.92],
  ];
  treeLayout.forEach(([tx, tz, kind, sc]) => {
    const tree = makeSculptedTree(kind, sc);
    tree.position.set(tx, 0.46, tz);
    roomGroup.add(tree);
  });

  // Flowering shrubs tucked warmly beside buildings & plaza edges!
  const bushLayout = [
    [-3.3, -6.5, 0xf7b2be],
    [3.3, -6.5, 0xffd76b],
    [-6.6, -6.2, 0xf7b2be],
    [5.3, -5.6, 0xfff5d6],
    [9.2, 1.65, 0xf7b2be],
    [-5.4, 1.55, 0xffd76b],
  ];
  bushLayout.forEach(([bx, bz, col]) => {
    const bush = makeFloweringBush(col, 0.95);
    bush.position.set(bx, 0.46, bz);
    roomGroup.add(bush);
  });

  // Vintage coastal harbor lamp posts along the promenade & square!
  const lampLights = [];
  for (const [lx, lz] of [
    [-4.2, 1.65],
    [4.2, 1.65],
    [-3.6, -3.5],
    [3.6, -3.5],
  ]) {
    const lp = makeVintageLampPost();
    lp.position.set(lx, 0.46, lz);
    const pt = new THREE.PointLight(0xffbe66, 0.0, 8.5, 1.5);
    pt.position.set(lx, 3.2, lz);
    roomGroup.add(lp, pt);
    lampLights.push(pt);
  }

  // =========================================================
  // 10. CURVED-HULL 3-SLOT CARGO BOAT ("PUDDLE POST")!
  // =========================================================
  const { group: boatGroup, cargoMeshes: boatCargoMeshes } = makePuddlePostBoat();
  boatGroup.position.set(2.5, 0.06, 5.2);
  roomGroup.add(boatGroup);

  const boat = {
    group: boatGroup,
    x: 2.5,
    z: 5.2,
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
  // 11. ENTERABLE BUILDING DOORWAY PORTALS (All 5 Open Doors!)
  // =========================================================
  const DOORWAYS = [
    { id: 'cottage', name: 'Your Cozy Cottage', x: -9.2, z: -5.15, exitYaw: 0 },
    { id: 'post_office', name: 'Post Office Central', x: 0.0, z: -6.3, exitYaw: 0 },
    { id: 'sushi', name: 'Flipper Sushi Counter', x: 8.2, z: -4.45, exitYaw: 0 },
    { id: 'tailor', name: 'Button & Flipper Tailor', x: 8.55, z: -0.35, exitYaw: -Math.PI / 2 },
    { id: 'island_hut', name: 'Button Island Tea Room', x: 6.65, z: 11.05, exitYaw: 0 },
  ];

  const doorRings = [];
  DOORWAYS.forEach((d) => {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.6, 22),
      new THREE.MeshBasicMaterial({ color: 0xffdf78, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(d.x, d.id === 'island_hut' ? 0.39 : 0.49, d.z);
    roomGroup.add(ring);
    doorRings.push(ring);
  });

  // =========================================================
  // 12. BESPECTACLED CALICO CAT COMPANION ("BUTTON")!
  // =========================================================
  const companion = createCat('calico');
  companion.root.position.set(-1.35, 0.46, -0.6);
  roomGroup.add(companion.root);

  const companionState = { x: -1.35, y: 0.46, z: -0.6, yaw: 0.3 };

  // Floating Golden 3D Waypoint Beacon
  const beaconGroup = new THREE.Group();
  const beaconGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({
      color: 0xffd95c,
      emissive: 0xffa834,
      emissiveIntensity: 0.75,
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

  let carriedSushi = null;

  // =========================================================
  // LIGHTING & INTERACTIONS
  // =========================================================
  function getLighting(isAlt) {
    lampLights.forEach((l) => {
      l.intensity = isAlt ? 5.5 : 0.0;
    });
    if (isAlt) {
      return {
        bg: 0x2c3c57,
        sunColor: 0xffad73,
        sunIntensity: 0.62,
        hemiSky: 0x738bc2,
        hemiGround: 0x453d4f,
        hemiIntensity: 0.58,
        modeLabel: 'Lantern Eve',
      };
    }
    return {
      bg: 0xd9eef5,
      sunColor: 0xfff6df,
      sunIntensity: 1.65,
      hemiSky: 0xf4fbff,
      hemiGround: 0xdccbb2,
      hemiIntensity: 0.92,
      modeLabel: 'Harbor Day',
    };
  }

  function findCustomInteractable(sealState) {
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

    if (Math.hypot(sealState.x - boat.x, sealState.z - boat.z) < 2.5) {
      return { type: 'board_boat', label: 'Press F to board & steer Puddle Post cargo boat ⛵' };
    }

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

    if (Math.hypot(sealState.x - LANDMARKS.post_office.x, sealState.z - LANDMARKS.post_office.z) < 1.65) {
      return { type: 'open_board', label: 'Press F to check outdoor Mail Board 📮' };
    }

    // Walk-in open doors for ALL 5 Harbor Town buildings!
    for (const door of DOORWAYS) {
      if (Math.hypot(sealState.x - door.x, sealState.z - door.z) < 1.55) {
        return {
          type: 'enter_interior',
          door,
          label: `Press F to enter ${door.name} 🚪`,
        };
      }
    }

    if (carriedSushi) {
      if (Math.hypot(sealState.x - dinerSeatPos.x, sealState.z - dinerSeatPos.z) < 2.2) {
        return { type: 'serve_sushi', label: `Press F or Bark (E) to serve ${carriedSushi.name}!` };
      }
    }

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
                : 'growing — click Next Day to ripen!';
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
    chefNpc.startAction('clap');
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
      const docks = [LANDMARKS.clock_pier, LANDMARKS.farm_gate, LANDMARKS.bath_lane, LANDMARKS.button_island];
      let nearest = null;
      let bestD = 3.8;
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
          keeperNpc.startAction('clap');
          ctx.audio.playAudienceCheer();
          ctx.particles.spawnConfetti(ctx.seal.state.x, ctx.seal.state.y + 1.2, ctx.seal.state.z, 22);
          ctx.showSpeechBubble(`MAIL DELIVERED! +${res.pay} 🐚`);
          ctx.completeTodo('harbor_mail');
        }
      }
      ctx.refreshHud?.();
      return;
    }

    if (target.type === 'enter_interior') {
      ctx.enterInterior?.(target.door);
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
      chefNpc.startAction('clap');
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
    if (Math.hypot(sealState.x - 8.1, sealState.z - 11.45) < 4.0) {
      keeperNpc.startAction('clap');
    }
  }

  function callCompanion(sealState, ctx) {
    companion.triggerCelebrate();
    ctx.audio.playSqueak();
    ctx.particles.spawnHearts(companionState.x, companionState.y + 0.85, companionState.z, 4);
    ctx.showSpeechBubble('MEOW! (On it!)', companion.root.position);
  }

  const idleNpcInput = { moveX: 0, moveZ: 0, slide: false };

  function update(dt, time, sealState, ctx, moveInput = { moveX: 0, moveZ: 0 }) {
    // Scroll shimmering harbor water caustics + gently lap shoreline foam!
    waterTex.offset.x = (time * 0.025) % 1;
    waterTex.offset.y = Math.sin(time * 0.35) * 0.04;
    waterSurface.position.y = 0.02 + Math.sin(time * 1.9) * 0.02;
    shoreFoam.position.z = 2.6 + Math.sin(time * 2.1) * 0.1;

    // Drifting sky clouds, glowing doorway rings, and rotating Harbor Lighthouse beacon!
    skyClouds.forEach((c) => {
      c.mesh.position.x += c.speed * dt;
      if (c.mesh.position.x > 46) c.mesh.position.x = -46;
    });
    doorRings.forEach((r, idx) => {
      r.scale.setScalar(0.94 + Math.sin(time * 3.5 + idx) * 0.08);
    });
    const lhLit = economy.state.deliveriesCount > 0;
    lhBeamPivot.visible = lhLit;
    lhGlassMat.emissiveIntensity = lhLit ? 1.4 : 0.12;
    if (lhLit) lhBeamPivot.rotation.y = time * 0.65;

    // Subtle fountain spout pulse & Post Office clock minute hand rotation!
    fSpout.scale.setScalar(0.88 + Math.sin(time * 7) * 0.16);
    clockHandM.rotation.z = -time * 0.15;

    // Gentle harbor breeze on sushi noren curtains!
    norenPanels.forEach((n) => {
      n.mesh.rotation.x = Math.sin(time * 2.2 + n.phase) * 0.12;
    });

    // Update REAL sculpted Seal & Cat NPCs!
    chefNpc.state.lookTarget = sealState;
    chefNpc.updateAnimation(dt, time, idleNpcInput);
    keeperNpc.state.lookTarget = sealState;
    keeperNpc.updateAnimation(dt, time, idleNpcInput);
    dinerCat.update(dt, time, 0);
    tailorCat.update(dt, time, 0);

    // Puddle Post Cargo Boat piloting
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
      let nz = THREE.MathUtils.clamp(boat.z + boat.vz * dt, 3.7, 12.2);
      const dIsl = Math.hypot(nx - 7.4, nz - 10.2);
      if (dIsl < 4.1) {
        const push = 4.1 - dIsl;
        nx += ((nx - 7.4) / Math.max(0.01, dIsl)) * push;
        nz += ((nz - 10.2) / Math.max(0.01, dIsl)) * push;
      }
      boat.x = nx;
      boat.z = nz;

      sealState.x = boat.x + Math.sin(boat.yaw) * 0.15;
      sealState.z = boat.z + Math.cos(boat.yaw) * 0.15;
      sealState.y = 0.44 + Math.sin(time * 2.6) * 0.03;
      sealState.yaw = boat.yaw;
      sealState.grounded = true;
      sealState.inWater = false;

      if (Math.hypot(boat.vx, boat.vz) > 1.2 && Math.random() < dt * 9) {
        ctx.particles.spawnRipple(
          boat.x - Math.sin(boat.yaw) * 1.55,
          0.05,
          boat.z - Math.cos(boat.yaw) * 1.55,
          1.15
        );
      }
    } else {
      boat.vx *= Math.exp(-4 * dt);
      boat.vz *= Math.exp(-4 * dt);
    }

    boatGroup.position.set(boat.x, 0.06 + Math.sin(time * 2.4) * 0.035, boat.z);
    boatGroup.rotation.y = boat.yaw;
    boatGroup.rotation.z = Math.sin(time * 1.9) * 0.028;

    // Button the Calico Cat follows smoothly or rides the bow!
    let catSpeed = 0;
    if (boat.piloted) {
      companionState.x = boat.x + Math.sin(boat.yaw) * 1.15;
      companionState.z = boat.z + Math.cos(boat.yaw) * 1.15;
      companionState.y = 0.44 + Math.sin(time * 2.6) * 0.03;
      companionState.yaw = boat.yaw;
    } else if (!sealState.inWater) {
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

    if (Math.hypot(sealState.x - 7.4, sealState.z - 10.2) < 4.2) {
      ctx.completeTodo('harbor_island');
    }

    // Floating Waypoint Beacon
    const job = economy.state.activeJob;
    if (job) {
      const targetKey = job.phase === 'pickup' ? job.pickup : job.dropoff;
      const pos = LANDMARKS[targetKey];
      if (pos) {
        beaconGroup.visible = true;
        beaconGroup.position.set(pos.x, pos.y + 2.2 + Math.sin(time * 3.5) * 0.25, pos.z);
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
