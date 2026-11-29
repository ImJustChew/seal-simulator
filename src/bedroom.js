import * as THREE from 'three';
import { PALETTE, makeClay, makeGlossy, makeMatte, makeRoundedBox } from './materials.js';

/**
 * Builds the isometric cutaway bedroom diorama, walkable surfaces,
 * furniture colliders, reactive decor (lamp, alarm clock, plants, bed bounce),
 * and pushable/grabbable toys!
 */
export function createBedroom() {
  const roomGroup = new THREE.Group();

  const ROOM_HALF = 4.8; // playable bounds inside walls

  // Static solid colliders: { id, minX, maxX, minZ, maxZ, height, walkable, bouncy, label }
  const surfaces = [];
  // Dynamic toys/props with simple physics & grabbable state
  const props = [];
  // Reactive decor handles
  const decor = {
    lampOn: false,
    lampLight: null,
    lampShadeMat: null,
    lampGroup: null,
    lampWobble: 0,
    alarmGroup: null,
    alarmRingTimer: 0,
    bedBounceGroup: null,
    bedBouncePos: 0,
    bedBounceVel: 0,
    plantLeaves: [],
    plantSway: 0,
    curtainMeshes: [],
    sunbeams: [],
    clouds: [],
    steamPuffs: [],
    mirrorPos: new THREE.Vector3(-1.05, 0, -4.15),
    lampPos: new THREE.Vector3(0.35, 0.9, -4.1),
    alarmPos: new THREE.Vector3(0.68, 0.95, -3.72),
    bedBounds: { minX: 1.15, maxX: 4.55, minZ: -4.55, maxZ: -0.95, y: 0.78 },
  };

  // =========================================================
  // 1. FLOOR SLAB & HARDWOOD PLANKS (Diorama Base)
  // =========================================================
  const baseSlab = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 0.5, 10.5),
    makeClay(PALETTE.wallCutaway)
  );
  baseSlab.position.set(-0.15, -0.26, -0.15);
  baseSlab.receiveShadow = true;
  roomGroup.add(baseSlab);

  // Alternating warm honey-oak floorboards
  const plankCount = 14;
  const plankWidth = 10.0 / plankCount;
  const plankColors = [PALETTE.woodFloorA, PALETTE.woodFloorB, PALETTE.woodFloorC];
  for (let i = 0; i < plankCount; i++) {
    const col = plankColors[i % plankColors.length];
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(plankWidth - 0.025, 0.04, 10.0),
      makeClay(col)
    );
    plank.position.set(-5.0 + plankWidth * (i + 0.5), -0.01, 0);
    plank.receiveShadow = true;
    roomGroup.add(plank);
  }

  // Subtle floor gap background so plank seams look crisp
  const seamBase = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 0.02, 10.0),
    makeClay(PALETTE.woodBase)
  );
  seamBase.position.set(0, -0.025, 0);
  seamBase.receiveShadow = true;
  roomGroup.add(seamBase);

  // =========================================================
  // 2. CUTAWAY BACK WALLS (North z = -5 & West x = -5)
  // =========================================================
  const wallHeight = 4.6;
  const wallThick = 0.36;

  // North Wall (z = -5.18)
  const northWall = new THREE.Mesh(
    new THREE.BoxGeometry(10.36, wallHeight, wallThick),
    makeClay(PALETTE.wallCream)
  );
  northWall.position.set(-0.18, wallHeight / 2 - 0.02, -5.18);
  northWall.receiveShadow = true;
  northWall.castShadow = true;
  roomGroup.add(northWall);

  // North baseboard
  const northBaseboard = new THREE.Mesh(
    new THREE.BoxGeometry(10.0, 0.28, 0.07),
    makeClay(PALETTE.wallTrim)
  );
  northBaseboard.position.set(0, 0.14, -4.97);
  northBaseboard.receiveShadow = true;
  roomGroup.add(northBaseboard);

  // West Wall built around a sunny window opening (z from -3.1 to 0.3, y from 1.25 to 3.75)
  const westWallMat = makeClay(PALETTE.wallCream);
  const addWestWallSeg = (z1, z2, y1, y2) => {
    const seg = new THREE.Mesh(
      new THREE.BoxGeometry(wallThick, y2 - y1, z2 - z1),
      westWallMat
    );
    seg.position.set(-5.18, (y1 + y2) / 2, (z1 + z2) / 2);
    seg.receiveShadow = true;
    seg.castShadow = true;
    roomGroup.add(seg);
  };
  addWestWallSeg(-5.0, -3.1, 0, wallHeight); // back section
  addWestWallSeg(0.3, 5.0, 0, wallHeight); // front section
  addWestWallSeg(-3.1, 0.3, 0, 1.25); // under window
  addWestWallSeg(-3.1, 0.3, 3.75, wallHeight); // above window

  // West baseboard
  const westBaseboard = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.28, 10.0),
    makeClay(PALETTE.wallTrim)
  );
  westBaseboard.position.set(-4.97, 0.14, 0);
  westBaseboard.receiveShadow = true;
  roomGroup.add(westBaseboard);

  // Cutaway top cap trim on both walls (crisp diorama look)
  const capMat = makeClay(PALETTE.wallCutaway);
  const northCap = new THREE.Mesh(new THREE.BoxGeometry(10.38, 0.08, wallThick + 0.02), capMat);
  northCap.position.set(-0.18, wallHeight, -5.18);
  roomGroup.add(northCap);

  const westCap = new THREE.Mesh(new THREE.BoxGeometry(wallThick + 0.02, 0.08, 10.38), capMat);
  westCap.position.set(-5.18, wallHeight, -0.18);
  roomGroup.add(westCap);

  // =========================================================
  // 3. SUNNY BEDROOM WINDOW, SKY BACKDROP, CURTAINS & SUNBEAMS
  // =========================================================
  const winGroup = new THREE.Group();
  winGroup.position.set(-5.02, 2.5, -1.4);
  roomGroup.add(winGroup);

  // Sky backdrop just outside window
  const skyPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 2.55),
    new THREE.MeshBasicMaterial({ color: PALETTE.skyBright })
  );
  skyPlane.rotation.y = Math.PI / 2;
  skyPlane.position.set(-0.34, 0, 0);
  winGroup.add(skyPlane);

  // Cute drifting clouds outside window
  for (let i = 0; i < 2; i++) {
    const cloud = new THREE.Group();
    const cMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const c1 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), cMat);
    const c2 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), cMat);
    const c3 = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), cMat);
    c2.position.set(0, -0.04, 0.2);
    c3.position.set(0, -0.05, -0.19);
    cloud.add(c1, c2, c3);
    cloud.scale.set(0.35, 0.8, 1.0);
    cloud.position.set(-0.27, 0.35 - i * 0.6, -0.5 + i * 1.1);
    winGroup.add(cloud);
    decor.clouds.push({ mesh: cloud, baseZ: cloud.position.z, speed: 0.12 + i * 0.05 });
  }

  // Window frame & mullions
  const frameMat = makeMatte(PALETTE.wallTrim);
  const sill = new THREE.Mesh(makeRoundedBox(0.46, 0.12, 3.65, 0.03), frameMat);
  sill.position.set(0.06, -1.27, 0);
  sill.castShadow = true;
  sill.receiveShadow = true;
  winGroup.add(sill);

  const topFrame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 3.5), frameMat);
  topFrame.position.set(-0.04, 1.25, 0);
  winGroup.add(topFrame);

  for (const zOff of [-1.7, 0, 1.7]) {
    const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.52, 0.1), frameMat);
    vBar.position.set(-0.04, 0, zOff);
    winGroup.add(vBar);
  }
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 3.4), frameMat);
  hBar.position.set(-0.04, 0.05, 0);
  winGroup.add(hBar);

  // Tiny cute cactus on the window sill!
  const cactusGroup = new THREE.Group();
  cactusGroup.position.set(0.12, -1.21, 0.85);
  const cPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.1, 0.18, 12),
    makeMatte(PALETTE.terracotta)
  );
  cPot.position.y = 0.09;
  const cBody = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.08, 0.14, 8, 12),
    makeMatte(PALETTE.sage)
  );
  cBody.position.y = 0.25;
  const cFlower = new THREE.Mesh(
    new THREE.SphereGeometry(0.035, 8, 8),
    makeMatte(PALETTE.coral)
  );
  cFlower.position.y = 0.38;
  cactusGroup.add(cPot, cBody, cFlower);
  winGroup.add(cactusGroup);

  // Curtain rod & fluttering soft butter-yellow curtains
  const rod = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 4.15, 10),
    makeMatte(PALETTE.woodDark)
  );
  rod.rotation.x = Math.PI / 2;
  rod.position.set(0.18, 1.48, 0);
  winGroup.add(rod);

  const curtainMat = makeMatte(PALETTE.bedFold, { side: THREE.DoubleSide });
  for (const side of [-1, 1]) {
    const curtain = new THREE.Mesh(
      makeRoundedBox(0.14, 2.95, 0.62, 0.04),
      curtainMat
    );
    curtain.position.set(0.16, 0.0, side * 1.65);
    curtain.castShadow = true;
    winGroup.add(curtain);
    decor.curtainMeshes.push({ mesh: curtain, side });
  }

  // Diagonal sunlit shafts falling onto the bedroom floor
  const sunbeamMat = new THREE.MeshBasicMaterial({
    color: 0xfff5cf,
    transparent: true,
    opacity: 0.14,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const zOff of [-2.2, -0.6]) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.35), sunbeamMat);
    beam.position.set(-2.5, 1.35, zOff + 0.5);
    beam.rotation.y = Math.PI / 2 - 0.35;
    beam.rotation.z = -0.58;
    roomGroup.add(beam);
    decor.sunbeams.push(beam);
  }

  // Warm sunlit floor glow patches
  const patchMat = new THREE.MeshBasicMaterial({
    color: 0xfff4c4,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  for (const zOff of [-2.1, -0.5]) {
    const patch = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.25), patchMat);
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(-2.2, 0.015, zOff + 0.65);
    roomGroup.add(patch);
    decor.sunbeams.push(patch);
  }

  // =========================================================
  // 4. FLUFFY ROUND WOVEN RUG (Center)
  // =========================================================
  const rugGroup = new THREE.Group();
  rugGroup.position.set(0.15, 0.012, 0.65);
  roomGroup.add(rugGroup);

  const rugLayers = [
    { r: 2.35, h: 0.032, col: PALETTE.rugOuter },
    { r: 1.92, h: 0.038, col: PALETTE.rugMid },
    { r: 1.45, h: 0.044, col: PALETTE.rugInner },
    { r: 0.92, h: 0.049, col: PALETTE.rugAccent },
    { r: 0.52, h: 0.053, col: PALETTE.rugInner },
  ];
  rugLayers.forEach((l) => {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(l.r, l.r + 0.03, l.h, 40),
      makeClay(l.col)
    );
    disc.position.y = l.h / 2;
    disc.receiveShadow = true;
    rugGroup.add(disc);
  });

  // Cute round tassels around rug edge
  const tasselMat = makeMatte(PALETTE.cream);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const tassel = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 6), tasselMat);
    tassel.scale.set(1.2, 0.5, 1.2);
    tassel.position.set(Math.cos(a) * 2.38, 0.025, Math.sin(a) * 2.38);
    rugGroup.add(tassel);
  }

  // =========================================================
  // 5. COZY BOUNCY BED (Back-Right Corner)
  // =========================================================
  const bedGroup = new THREE.Group();
  bedGroup.position.set(2.85, 0, -2.75);
  roomGroup.add(bedGroup);

  // Bed wooden frame & legs
  const bedFrameMat = makeMatte(PALETTE.woodWarm);
  const bedBase = new THREE.Mesh(makeRoundedBox(3.45, 0.34, 3.65, 0.06), bedFrameMat);
  bedBase.position.set(0, 0.34, 0);
  bedBase.castShadow = true;
  bedBase.receiveShadow = true;
  bedGroup.add(bedBase);

  for (const lx of [-1.52, 1.52]) {
    for (const lz of [-1.62, 1.62]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08, 0.06, 0.24, 10),
        makeMatte(PALETTE.woodDark)
      );
      leg.position.set(lx, 0.12, lz);
      leg.castShadow = true;
      bedGroup.add(leg);
    }
  }

  // Slatted wooden headboard
  const headboard = new THREE.Mesh(makeRoundedBox(3.52, 1.45, 0.18, 0.07), bedFrameMat);
  headboard.position.set(0, 1.05, -1.78);
  headboard.castShadow = true;
  headboard.receiveShadow = true;
  bedGroup.add(headboard);

  // Cute recessed accent panel on headboard
  const hbPanel = new THREE.Mesh(
    makeRoundedBox(3.15, 0.95, 0.05, 0.04),
    makeMatte(PALETTE.woodFloorA)
  );
  hbPanel.position.set(0, 1.12, -1.68);
  bedGroup.add(hbPanel);

  // Bouncy top group (mattress + duvet + fixed pillows animate together!)
  const bedBounceGroup = new THREE.Group();
  bedGroup.add(bedBounceGroup);
  decor.bedBounceGroup = bedBounceGroup;

  const mattress = new THREE.Mesh(
    makeRoundedBox(3.26, 0.34, 3.45, 0.12),
    makeMatte(PALETTE.bedMattress)
  );
  mattress.position.set(0, 0.62, 0.02);
  mattress.castShadow = true;
  mattress.receiveShadow = true;
  bedBounceGroup.add(mattress);

  // Coral terracotta plush duvet
  const duvet = new THREE.Mesh(
    makeRoundedBox(3.36, 0.24, 2.38, 0.11),
    makeMatte(PALETTE.bedDuvet)
  );
  duvet.position.set(0, 0.72, 0.56);
  duvet.castShadow = true;
  duvet.receiveShadow = true;
  bedBounceGroup.add(duvet);

  // Folded mustard blanket strip across the middle of the duvet
  const foldStrip = new THREE.Mesh(
    makeRoundedBox(3.4, 0.25, 0.52, 0.09),
    makeMatte(PALETTE.bedFold)
  );
  foldStrip.position.set(0, 0.73, -0.45);
  foldStrip.castShadow = true;
  foldStrip.receiveShadow = true;
  bedBounceGroup.add(foldStrip);

  // Two headboard sleeping pillows
  for (const px of [-0.78, 0.78]) {
    const pMesh = new THREE.Mesh(
      makeRoundedBox(1.25, 0.28, 0.68, 0.12),
      makeMatte(px < 0 ? PALETTE.pillowA : PALETTE.pillowB)
    );
    pMesh.position.set(px, 0.88, -1.2);
    pMesh.rotation.x = 0.22;
    pMesh.rotation.y = px < 0 ? 0.06 : -0.06;
    pMesh.castShadow = true;
    pMesh.receiveShadow = true;
    bedBounceGroup.add(pMesh);
  }

  surfaces.push({
    id: 'bed',
    minX: 1.15,
    maxX: 4.55,
    minZ: -4.55,
    maxZ: -0.95,
    height: 0.82,
    walkable: true,
    bouncy: true,
    label: 'Cozy Bed',
  });

  // =========================================================
  // 6. NIGHTSTAND, INTERACTIVE LAMP, ALARM CLOCK & STEAMING MUG
  // =========================================================
  const nsGroup = new THREE.Group();
  nsGroup.position.set(0.35, 0, -4.1);
  roomGroup.add(nsGroup);

  const nsBody = new THREE.Mesh(
    makeRoundedBox(1.12, 0.72, 1.0, 0.05),
    makeMatte(PALETTE.woodWarm)
  );
  nsBody.position.set(0, 0.52, 0);
  nsBody.castShadow = true;
  nsBody.receiveShadow = true;
  nsGroup.add(nsBody);

  // Drawer front & brass knob
  const drawer = new THREE.Mesh(
    makeRoundedBox(0.92, 0.26, 0.06, 0.02),
    makeMatte(PALETTE.woodFloorA)
  );
  drawer.position.set(0, 0.62, 0.49);
  nsGroup.add(drawer);

  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), makeGlossy(PALETTE.brass));
  knob.position.set(0, 0.62, 0.55);
  nsGroup.add(knob);

  for (const lx of [-0.44, 0.44]) {
    for (const lz of [-0.38, 0.38]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.032, 0.18, 8),
        makeMatte(PALETTE.woodDark)
      );
      leg.position.set(lx, 0.09, lz);
      leg.castShadow = true;
      nsGroup.add(leg);
    }
  }

  // Interactive Bedside Lamp
  const lampGroup = new THREE.Group();
  lampGroup.position.set(-0.18, 0.88, -0.1);
  nsGroup.add(lampGroup);
  decor.lampGroup = lampGroup;

  const lampBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.19, 0.24, 16),
    makeGlossy(PALETTE.sage)
  );
  lampBase.position.y = 0.12;
  lampBase.castShadow = true;
  lampGroup.add(lampBase);

  const lampNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.22, 10),
    makeGlossy(PALETTE.brass)
  );
  lampNeck.position.y = 0.28;
  lampGroup.add(lampNeck);

  const lampShadeMat = new THREE.MeshStandardMaterial({
    color: 0xfff2d6,
    emissive: 0xffb84d,
    emissiveIntensity: 0.08,
    roughness: 0.85,
  });
  decor.lampShadeMat = lampShadeMat;

  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.3, 0.34, 18),
    lampShadeMat
  );
  lampShade.position.y = 0.5;
  lampShade.castShadow = true;
  lampGroup.add(lampShade);

  const lampLight = new THREE.PointLight(0xffb55a, 0.0, 9.5, 1.6);
  lampLight.position.set(0, 0.36, 0);
  lampGroup.add(lampLight);
  decor.lampLight = lampLight;

  // Twin-Bell Alarm Clock (hops & rings!)
  const alarmGroup = new THREE.Group();
  alarmGroup.position.set(0.32, 0.88, 0.22);
  alarmGroup.rotation.y = -0.35;
  nsGroup.add(alarmGroup);
  decor.alarmGroup = alarmGroup;

  const clockBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.09, 18),
    makeMatte(PALETTE.coral)
  );
  clockBody.rotation.x = Math.PI / 2;
  clockBody.position.y = 0.16;
  clockBody.castShadow = true;
  alarmGroup.add(clockBody);

  const clockFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 16),
    new THREE.MeshBasicMaterial({ color: 0xfffcf4 })
  );
  clockFace.position.set(0, 0.16, 0.047);
  alarmGroup.add(clockFace);

  // Clock hands
  const hHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.015, 0.06, 0.01),
    new THREE.MeshBasicMaterial({ color: PALETTE.charcoal })
  );
  hHand.position.set(0, 0.18, 0.052);
  const mHand = new THREE.Mesh(
    new THREE.BoxGeometry(0.07, 0.014, 0.01),
    new THREE.MeshBasicMaterial({ color: PALETTE.charcoal })
  );
  mHand.position.set(0.03, 0.16, 0.052);
  alarmGroup.add(hHand, mHand);

  for (const bx of [-0.1, 0.1]) {
    const bell = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 10, 10),
      makeGlossy(PALETTE.brass)
    );
    bell.position.set(bx, 0.3, 0);
    alarmGroup.add(bell);
  }

  // Little steaming ceramic mug
  const mug = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.072, 0.15, 14),
    makeGlossy(PALETTE.skyBlue)
  );
  mug.position.set(-0.26, 0.955, 0.28);
  mug.castShadow = true;
  nsGroup.add(mug);

  for (let i = 0; i < 3; i++) {
    const steam = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 })
    );
    steam.position.set(0.35 - 0.26, 1.08 + i * 0.12, -4.1 + 0.28);
    roomGroup.add(steam);
    decor.steamPuffs.push({ mesh: steam, phase: i * 2.1, baseX: steam.position.x, baseZ: steam.position.z });
  }

  surfaces.push({
    id: 'nightstand',
    minX: -0.22,
    maxX: 0.92,
    minZ: -4.62,
    maxZ: -3.58,
    height: 0.9,
    walkable: false,
    bouncy: false,
    label: 'Nightstand',
  });

  // =========================================================
  // 7. FULL-LENGTH MIRROR & DRESSER (Back-Left Wall)
  // =========================================================
  // Rounded Full-Length Mirror (stand near & press F or M to change seal coat!)
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(-1.05, 0, -4.25);
  mirrorGroup.rotation.y = 0.22;
  roomGroup.add(mirrorGroup);

  const mirrorFrame = new THREE.Mesh(
    makeRoundedBox(0.92, 2.15, 0.12, 0.14),
    makeMatte(PALETTE.woodWarm)
  );
  mirrorFrame.position.set(0, 1.12, 0);
  mirrorFrame.rotation.x = -0.08;
  mirrorFrame.castShadow = true;
  mirrorGroup.add(mirrorFrame);

  const mirrorGlass = new THREE.Mesh(
    makeRoundedBox(0.76, 1.96, 0.04, 0.11),
    new THREE.MeshStandardMaterial({
      color: 0xdff1f7,
      roughness: 0.08,
      metalness: 0.25,
      emissive: 0xcbe8f5,
      emissiveIntensity: 0.15,
    })
  );
  mirrorGlass.position.set(0, 1.12, 0.055);
  mirrorGlass.rotation.x = -0.08;
  mirrorGroup.add(mirrorGlass);

  // Cute diagonal reflection sheen stripes on mirror
  const sheenMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.45,
  });
  const sheen = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 1.4), sheenMat);
  sheen.position.set(-0.14, 1.22, 0.085);
  sheen.rotation.z = -0.35;
  mirrorGroup.add(sheen);

  surfaces.push({
    id: 'mirror',
    minX: -1.55,
    maxX: -0.58,
    minZ: -4.65,
    maxZ: -3.9,
    height: 2.1,
    walkable: false,
    bouncy: false,
    label: 'Mirror',
  });

  // Pastel Mid-Century Dresser
  const dresserGroup = new THREE.Group();
  dresserGroup.position.set(-3.15, 0, -4.15);
  roomGroup.add(dresserGroup);

  const dresserBody = new THREE.Mesh(
    makeRoundedBox(2.25, 1.18, 1.0, 0.06),
    makeMatte(PALETTE.sageLight)
  );
  dresserBody.position.set(0, 0.78, 0);
  dresserBody.castShadow = true;
  dresserBody.receiveShadow = true;
  dresserGroup.add(dresserBody);

  const dresserTop = new THREE.Mesh(
    makeRoundedBox(2.36, 0.1, 1.08, 0.04),
    makeMatte(PALETTE.woodWarm)
  );
  dresserTop.position.set(0, 1.4, 0);
  dresserTop.castShadow = true;
  dresserGroup.add(dresserTop);

  // 3 wide drawers + wooden knobs
  for (let i = 0; i < 3; i++) {
    const dy = 0.44 + i * 0.34;
    const dr = new THREE.Mesh(
      makeRoundedBox(1.98, 0.27, 0.06, 0.025),
      makeMatte(PALETTE.cream)
    );
    dr.position.set(0, dy, 0.49);
    dresserGroup.add(dr);
    for (const kx of [-0.45, 0.45]) {
      const kn = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), makeMatte(PALETTE.woodDark));
      kn.position.set(kx, dy, 0.54);
      dresserGroup.add(kn);
    }
  }

  for (const lx of [-0.95, 0.95]) {
    for (const lz of [-0.36, 0.36]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.035, 0.22, 8),
        makeMatte(PALETTE.woodDark)
      );
      leg.position.set(lx, 0.11, lz);
      leg.castShadow = true;
      dresserGroup.add(leg);
    }
  }

  // Folded pastel sweater stack on dresser
  const sweaterColors = [PALETTE.coral, PALETTE.mustard, PALETTE.skyBlue];
  sweaterColors.forEach((col, i) => {
    const sw = new THREE.Mesh(makeRoundedBox(0.62, 0.12, 0.5, 0.05), makeMatte(col));
    sw.position.set(-0.55, 1.51 + i * 0.11, 0);
    sw.rotation.y = (i - 1) * 0.09;
    sw.castShadow = true;
    dresserGroup.add(sw);
  });

  // Mini potted succulent on dresser
  const dPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.12, 0.22, 12),
    makeMatte(PALETTE.terracotta)
  );
  dPot.position.set(0.62, 1.56, 0.05);
  dPot.castShadow = true;
  dresserGroup.add(dPot);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 8),
      makeMatte(PALETTE.sage)
    );
    leaf.scale.set(1.2, 0.55, 0.7);
    leaf.position.set(0.62 + Math.cos(ang) * 0.09, 1.72, 0.05 + Math.sin(ang) * 0.09);
    leaf.rotation.y = -ang;
    dresserGroup.add(leaf);
  }

  surfaces.push({
    id: 'dresser',
    minX: -4.35,
    maxX: -1.95,
    minZ: -4.72,
    maxZ: -3.55,
    height: 1.45,
    walkable: false,
    bouncy: false,
    label: 'Dresser',
  });

  // =========================================================
  // 8. FRAMED WALL ART & FLOATING SHELF (North Wall)
  // =========================================================
  // Cute framed seal/ocean print above dresser
  const artGroup = new THREE.Group();
  artGroup.position.set(-3.1, 2.85, -4.96);
  roomGroup.add(artGroup);

  const artFrame = new THREE.Mesh(
    makeRoundedBox(1.45, 1.12, 0.09, 0.03),
    makeMatte(PALETTE.woodWarm)
  );
  artFrame.castShadow = true;
  artGroup.add(artFrame);

  const artCanvas = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 0.9),
    new THREE.MeshBasicMaterial({ color: 0xe3f3fa })
  );
  artCanvas.position.z = 0.05;
  artGroup.add(artCanvas);

  // Cute stylized little blue wave & smiling sun inside the frame
  const artWave = new THREE.Mesh(
    new THREE.PlaneGeometry(1.22, 0.32),
    new THREE.MeshBasicMaterial({ color: PALETTE.fishBlue })
  );
  artWave.position.set(0, -0.29, 0.055);
  artGroup.add(artWave);

  const artSun = new THREE.Mesh(
    new THREE.CircleGeometry(0.15, 16),
    new THREE.MeshBasicMaterial({ color: PALETTE.mustard })
  );
  artSun.position.set(0.32, 0.2, 0.055);
  artGroup.add(artSun);

  const artSealSilhouette = new THREE.Mesh(
    new THREE.CircleGeometry(0.17, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  artSealSilhouette.scale.set(1.4, 0.85, 1);
  artSealSilhouette.position.set(-0.18, -0.1, 0.056);
  artGroup.add(artSealSilhouette);

  // Floating shelf above the bed
  const shelf = new THREE.Mesh(
    makeRoundedBox(2.2, 0.1, 0.36, 0.03),
    makeMatte(PALETTE.woodWarm)
  );
  shelf.position.set(2.85, 2.75, -4.82);
  shelf.castShadow = true;
  roomGroup.add(shelf);

  // Tiny decorative books & plush orb on floating shelf
  const shelfCols = [PALETTE.coral, PALETTE.sage, PALETTE.mustard, PALETTE.skyBlue];
  shelfCols.forEach((col, i) => {
    const bk = new THREE.Mesh(
      makeRoundedBox(0.14, 0.36 + (i % 2) * 0.08, 0.24, 0.02),
      makeMatte(col)
    );
    bk.position.set(2.1 + i * 0.16, 2.98 + (i % 2) * 0.04, -4.82);
    bk.castShadow = true;
    roomGroup.add(bk);
  });

  // =========================================================
  // 9. STUDY DESK, CHAIR & SWAYING MONSTERA PLANT (West Wall)
  // =========================================================
  const deskGroup = new THREE.Group();
  deskGroup.position.set(-3.95, 0, 1.55);
  roomGroup.add(deskGroup);

  const deskTop = new THREE.Mesh(
    makeRoundedBox(1.45, 0.12, 2.35, 0.04),
    makeMatte(PALETTE.woodFloorA)
  );
  deskTop.position.set(0, 1.15, 0);
  deskTop.castShadow = true;
  deskTop.receiveShadow = true;
  deskGroup.add(deskTop);

  for (const lx of [-0.58, 0.58]) {
    for (const lz of [-1.02, 1.02]) {
      const leg = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.035, 1.14, 8),
        makeMatte(PALETTE.woodDark)
      );
      leg.position.set(lx, 0.57, lz);
      leg.castShadow = true;
      deskGroup.add(leg);
    }
  }

  // Open notebook & pencil cup on desk
  const notebook = new THREE.Mesh(
    makeRoundedBox(0.5, 0.05, 0.68, 0.015),
    makeMatte(PALETTE.cream)
  );
  notebook.position.set(0.08, 1.23, 0.1);
  notebook.rotation.y = 0.14;
  deskGroup.add(notebook);

  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.08, 0.07, 0.2, 10),
    makeMatte(PALETTE.mustard)
  );
  cup.position.set(-0.32, 1.31, -0.58);
  cup.castShadow = true;
  deskGroup.add(cup);

  // Cute round wooden chair tucked by desk
  const chairGroup = new THREE.Group();
  chairGroup.position.set(-2.9, 0, 1.55);
  chairGroup.rotation.y = -0.35;
  roomGroup.add(chairGroup);

  const seat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.36, 0.09, 18),
    makeMatte(PALETTE.woodWarm)
  );
  seat.position.y = 0.66;
  seat.castShadow = true;
  chairGroup.add(seat);

  const chairBack = new THREE.Mesh(
    makeRoundedBox(0.1, 0.52, 0.62, 0.04),
    makeMatte(PALETTE.woodWarm)
  );
  chairBack.position.set(0.32, 0.96, 0);
  chairBack.castShadow = true;
  chairGroup.add(chairBack);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const cLeg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.025, 0.66, 8),
      makeMatte(PALETTE.woodDark)
    );
    cLeg.position.set(Math.cos(a) * 0.25, 0.33, Math.sin(a) * 0.25);
    cLeg.castShadow = true;
    chairGroup.add(cLeg);
  }

  surfaces.push({
    id: 'desk',
    minX: -4.75,
    maxX: -3.15,
    minZ: 0.32,
    maxZ: 2.78,
    height: 1.25,
    walkable: false,
    bouncy: false,
    label: 'Desk',
  });
  surfaces.push({
    id: 'chair',
    minX: -3.32,
    maxX: -2.48,
    minZ: 1.12,
    maxZ: 1.98,
    height: 0.72,
    walkable: false,
    bouncy: false,
    label: 'Chair',
  });

  // Big Swaying Potted Monstera Plant (Front-Left Corner)
  const plantGroup = new THREE.Group();
  plantGroup.position.set(-4.05, 0, 3.65);
  roomGroup.add(plantGroup);

  const bigPot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.31, 0.62, 16),
    makeMatte(PALETTE.terracotta)
  );
  bigPot.position.y = 0.31;
  bigPot.castShadow = true;
  bigPot.receiveShadow = true;
  plantGroup.add(bigPot);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.38, 0.06, 14),
    makeMatte(0x6e5340)
  );
  soil.position.y = 0.61;
  plantGroup.add(soil);

  for (let i = 0; i < 7; i++) {
    const pivot = new THREE.Group();
    pivot.position.set(0, 0.6, 0);
    const angle = (i / 7) * Math.PI * 2 + 0.3;
    const tilt = 0.32 + (i % 3) * 0.16;
    const stemLen = 0.55 + (i % 3) * 0.22;

    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.025, 0.032, stemLen, 6),
      makeMatte(PALETTE.sageDark)
    );
    stem.position.y = stemLen / 2;
    pivot.add(stem);

    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 10, 8),
      makeMatte(i % 2 === 0 ? PALETTE.sage : PALETTE.sageDark)
    );
    leaf.scale.set(1.25, 0.16, 0.95);
    leaf.position.set(0, stemLen + 0.05, 0.12);
    leaf.castShadow = true;
    pivot.add(leaf);

    pivot.rotation.y = angle;
    pivot.rotation.x = tilt;
    plantGroup.add(pivot);
    decor.plantLeaves.push({ pivot, baseTilt: tilt, phase: i * 1.1 });
  }

  surfaces.push({
    id: 'plant',
    minX: -4.55,
    maxX: -3.55,
    minZ: 3.15,
    maxZ: 4.15,
    height: 1.4,
    walkable: false,
    bouncy: false,
    label: 'Potted Plant',
  });

  // =========================================================
  // 10. KNITTED FLOOR POUF / OTTOMAN (Walkable / Jump-on-able!)
  // =========================================================
  const poufGroup = new THREE.Group();
  poufGroup.position.set(3.35, 0, 2.35);
  roomGroup.add(poufGroup);

  const poufBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.74, 24, 16),
    makeMatte(PALETTE.sage)
  );
  poufBody.scale.set(1.08, 0.62, 1.08);
  poufBody.position.y = 0.38;
  poufBody.castShadow = true;
  poufBody.receiveShadow = true;
  poufGroup.add(poufBody);

  // Cute knitted stripe band around pouf
  const poufBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.76, 0.06, 10, 28),
    makeMatte(PALETTE.cream)
  );
  poufBand.rotation.x = Math.PI / 2;
  poufBand.position.y = 0.38;
  poufGroup.add(poufBand);

  surfaces.push({
    id: 'pouf',
    minX: 2.55,
    maxX: 4.15,
    minZ: 1.55,
    maxZ: 3.15,
    height: 0.72,
    walkable: true,
    bouncy: true,
    label: 'Knitted Pouf',
  });

  // =========================================================
  // 11. INTERACTIVE PHYSICS TOYS & BEDROOM PROPS!
  // =========================================================
  function registerProp({ id, name, mesh, x, y, z, radius, grabbable = true, wearable = false, rollable = false, squeaky = false }) {
    mesh.position.set(x, y, z);
    roomGroup.add(mesh);
    const prop = {
      id,
      name,
      mesh,
      radius,
      baseY: y,
      vx: 0,
      vy: 0,
      vz: 0,
      angVel: 0,
      grabbable,
      wearable,
      rollable,
      squeaky,
      held: false,
      knocked: false,
      homeX: x,
      homeZ: z,
    };
    props.push(prop);
    return prop;
  }

  // A) PLUSHIE FISH ("Fibsh") — Favorite seal toy!
  const fishGroup = new THREE.Group();
  const fishBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 14),
    makeMatte(PALETTE.fishBlue)
  );
  fishBody.scale.set(1.35, 0.85, 0.72);
  fishBody.castShadow = true;
  fishGroup.add(fishBody);

  const fishBelly = new THREE.Mesh(
    new THREE.SphereGeometry(0.2, 12, 12),
    makeMatte(PALETTE.fishBelly)
  );
  fishBelly.scale.set(1.15, 0.55, 0.65);
  fishBelly.position.set(0.03, -0.08, 0);
  fishGroup.add(fishBelly);

  const fishTail = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.24, 4),
    makeMatte(PALETTE.fishBlue)
  );
  fishTail.rotation.z = -Math.PI / 2;
  fishTail.scale.set(1, 1, 0.35);
  fishTail.position.set(-0.34, 0, 0);
  fishTail.castShadow = true;
  fishGroup.add(fishTail);

  for (const ez of [-0.14, 0.14]) {
    const fEye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), makeGlossy(0x1f1d1d));
    fEye.position.set(0.18, 0.05, ez);
    fishGroup.add(fEye);
  }
  registerProp({
    id: 'fibsh',
    name: 'Plushie Fibsh',
    mesh: fishGroup,
    x: -0.95,
    y: 0.21,
    z: 1.6,
    radius: 0.34,
    grabbable: true,
    squeaky: true,
  });

  // B) FUZZY BUNNY SLIPPERS (Pair!)
  function makeBunnySlipper(rotY) {
    const g = new THREE.Group();
    const sole = new THREE.Mesh(
      makeRoundedBox(0.28, 0.12, 0.5, 0.05),
      makeMatte(PALETTE.slipperCream)
    );
    sole.castShadow = true;
    g.add(sole);

    const toe = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 12, 10),
      makeMatte(PALETTE.slipperCream)
    );
    toe.scale.set(0.95, 0.72, 1.1);
    toe.position.set(0, 0.05, 0.14);
    toe.castShadow = true;
    g.add(toe);

    for (const ex of [-0.06, 0.06]) {
      const ear = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.035, 0.14, 6, 8),
        makeMatte(PALETTE.slipperPink)
      );
      ear.position.set(ex, 0.15, 0.06);
      ear.rotation.x = -0.55;
      ear.rotation.z = ex < 0 ? 0.2 : -0.2;
      g.add(ear);
    }
    g.rotation.y = rotY;
    return g;
  }

  registerProp({
    id: 'slipper1',
    name: 'Bunny Slipper',
    mesh: makeBunnySlipper(0.25),
    x: 0.72,
    y: 0.09,
    z: -1.15,
    radius: 0.28,
    grabbable: true,
  });
  registerProp({
    id: 'slipper2',
    name: 'Bunny Slipper',
    mesh: makeBunnySlipper(-0.12),
    x: 1.28,
    y: 0.09,
    z: -0.55,
    radius: 0.28,
    grabbable: true,
  });

  // C) RUBBER DUCKY (Squeaks!)
  const duckGroup = new THREE.Group();
  const dBody = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 14, 12),
    makeMatte(PALETTE.duckYellow)
  );
  dBody.scale.set(1.18, 0.88, 0.92);
  dBody.castShadow = true;
  duckGroup.add(dBody);

  const dHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 14, 12),
    makeMatte(PALETTE.duckYellow)
  );
  dHead.position.set(0.12, 0.17, 0);
  dHead.castShadow = true;
  duckGroup.add(dHead);

  const dBeak = new THREE.Mesh(
    new THREE.ConeGeometry(0.055, 0.11, 8),
    makeMatte(PALETTE.duckBeak)
  );
  dBeak.rotation.z = -Math.PI / 2;
  dBeak.position.set(0.26, 0.16, 0);
  duckGroup.add(dBeak);

  for (const ez of [-0.08, 0.08]) {
    const dEye = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), makeGlossy(0x1f1d1d));
    dEye.position.set(0.2, 0.2, ez);
    duckGroup.add(dEye);
  }
  registerProp({
    id: 'ducky',
    name: 'Rubber Ducky',
    mesh: duckGroup,
    x: -1.85,
    y: 0.17,
    z: -1.45,
    radius: 0.25,
    grabbable: true,
    squeaky: true,
  });

  // D) PASTEL STRIPED BEACH / YARN BALL (Rolls smoothly!)
  const ballGroup = new THREE.Group();
  const ballMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.32, 20, 16),
    makeMatte(PALETTE.coral)
  );
  ballMesh.castShadow = true;
  ballGroup.add(ballMesh);

  const stripe1 = new THREE.Mesh(
    new THREE.TorusGeometry(0.315, 0.045, 8, 24),
    makeMatte(PALETTE.cream)
  );
  const stripe2 = new THREE.Mesh(
    new THREE.TorusGeometry(0.315, 0.045, 8, 24),
    makeMatte(PALETTE.mustard)
  );
  stripe2.rotation.y = Math.PI / 2;
  ballGroup.add(stripe1, stripe2);

  registerProp({
    id: 'ball',
    name: 'Bouncy Ball',
    mesh: ballGroup,
    x: 1.55,
    y: 0.32,
    z: 2.85,
    radius: 0.34,
    grabbable: false,
    rollable: true,
  });

  // E) TINY GOLDEN PAPER CROWN (Wearable on seal's head!)
  const crownGroup = new THREE.Group();
  const crownRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.16, 0.14, 10, 1, true),
    makeMatte(PALETTE.crownGold, { side: THREE.DoubleSide })
  );
  crownRing.position.y = 0.07;
  crownRing.castShadow = true;
  crownGroup.add(crownRing);

  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(
      new THREE.ConeGeometry(0.065, 0.14, 4),
      makeMatte(PALETTE.crownGold)
    );
    spike.position.set(Math.cos(a) * 0.165, 0.19, Math.sin(a) * 0.165);
    spike.castShadow = true;
    crownGroup.add(spike);

    const gem = new THREE.Mesh(
      new THREE.SphereGeometry(0.028, 8, 8),
      makeGlossy(i % 2 === 0 ? PALETTE.coral : PALETTE.skyBlue)
    );
    gem.position.set(Math.cos(a) * 0.185, 0.09, Math.sin(a) * 0.185);
    crownGroup.add(gem);
  }
  registerProp({
    id: 'crown',
    name: 'Paper Crown',
    mesh: crownGroup,
    x: -2.2,
    y: 0.04,
    z: -2.95,
    radius: 0.25,
    grabbable: true,
    wearable: true,
  });

  // F) SQUISHY FLOOR THROW PILLOW
  const floorPillow = new THREE.Mesh(
    makeRoundedBox(0.72, 0.24, 0.72, 0.1),
    makeMatte(PALETTE.pillowC)
  );
  floorPillow.castShadow = true;
  floorPillow.receiveShadow = true;
  floorPillow.rotation.y = 0.4;
  registerProp({
    id: 'pillow',
    name: 'Throw Pillow',
    mesh: floorPillow,
    x: 1.95,
    y: 0.14,
    z: 1.05,
    radius: 0.42,
    grabbable: false,
  });

  // G) MINI BOOK STACK (Knockable mischief!)
  const bookColors = [PALETTE.sage, PALETTE.mustard, PALETTE.lavender];
  bookColors.forEach((col, i) => {
    const bk = new THREE.Mesh(
      makeRoundedBox(0.52, 0.11, 0.38, 0.02),
      makeMatte(col)
    );
    bk.castShadow = true;
    bk.receiveShadow = true;
    bk.rotation.y = 0.2 + i * 0.18;
    registerProp({
      id: `book_${i}`,
      name: 'Storybook',
      mesh: bk,
      x: -1.75 + i * 0.03,
      y: 0.06 + i * 0.115,
      z: 2.95,
      radius: 0.28,
      grabbable: i === 2,
    });
  });

  // =========================================================
  // HELPERS: Lighting Toggle, Bed Bounce Trigger, Per-Frame Update
  // =========================================================
  function triggerBedBounce(strength = 1.0) {
    decor.bedBounceVel = -0.58 * strength;
  }

  function triggerPlantSway(strength = 1.0) {
    decor.plantSway = Math.min(1.4, decor.plantSway + 0.65 * strength);
  }

  function triggerAlarmRing() {
    decor.alarmRingTimer = 2.2;
  }

  function toggleLamp(sunLight, hemiLight, sceneRef) {
    decor.lampOn = !decor.lampOn;
    decor.lampWobble = 0.45;
    if (decor.lampOn) {
      // Cozy golden-hour bedroom glow!
      decor.lampLight.intensity = 6.5;
      decor.lampShadeMat.emissiveIntensity = 0.95;
      sunLight.intensity = 0.65;
      sunLight.color.setHex(0xffc99e);
      hemiLight.intensity = 0.52;
      hemiLight.color.setHex(0xdcc7e8);
      hemiLight.groundColor.setHex(0x8c6f5a);
      sceneRef.background.setHex(PALETTE.bgCozy);
      decor.sunbeams.forEach((b) => (b.visible = false));
    } else {
      // Bright sunlit Untitled Goose Game morning!
      decor.lampLight.intensity = 0.0;
      decor.lampShadeMat.emissiveIntensity = 0.08;
      sunLight.intensity = 1.55;
      sunLight.color.setHex(0xfff5dc);
      hemiLight.intensity = 0.88;
      hemiLight.color.setHex(0xfffaf0);
      hemiLight.groundColor.setHex(0xd9c2a8);
      sceneRef.background.setHex(PALETTE.bgMorning);
      decor.sunbeams.forEach((b) => (b.visible = true));
    }
    return decor.lampOn;
  }

  function update(dt, time) {
    // Soft breeze on curtains
    decor.curtainMeshes.forEach(({ mesh, side }) => {
      mesh.rotation.z = Math.sin(time * 1.4 + side) * 0.045;
      mesh.position.x = 0.16 + Math.sin(time * 1.4 + side) * 0.03;
    });

    // Drifting clouds outside window
    decor.clouds.forEach((c) => {
      c.mesh.position.z = c.baseZ + Math.sin(time * c.speed) * 0.45;
    });

    // Mug steam curls
    decor.steamPuffs.forEach((s) => {
      const cycle = ((time * 0.55 + s.phase) % 1 + 1) % 1;
      s.mesh.position.y = 1.06 + cycle * 0.42;
      s.mesh.position.x = s.baseX + Math.sin(time * 2.2 + s.phase) * 0.04;
      const sc = 0.6 + Math.sin(cycle * Math.PI) * 0.8;
      s.mesh.scale.setScalar(sc);
      s.mesh.material.opacity = Math.sin(cycle * Math.PI) * 0.42;
    });

    // Springy bed mattress oscillation
    const k = 120;
    const damp = 10;
    decor.bedBounceVel += (-k * decor.bedBouncePos - damp * decor.bedBounceVel) * dt;
    decor.bedBouncePos += decor.bedBounceVel * dt;
    if (decor.bedBounceGroup) {
      decor.bedBounceGroup.position.y = decor.bedBouncePos * 0.25;
      decor.bedBounceGroup.scale.y = 1 + decor.bedBouncePos * 0.16;
    }

    // Lamp wobble
    if (Math.abs(decor.lampWobble) > 0.001) {
      decor.lampWobble *= Math.exp(-6 * dt);
      decor.lampGroup.rotation.z = Math.sin(time * 24) * decor.lampWobble;
    } else if (decor.lampGroup) {
      decor.lampGroup.rotation.z = 0;
    }

    // Alarm clock hopping & ringing
    if (decor.alarmRingTimer > 0) {
      decor.alarmRingTimer = Math.max(0, decor.alarmRingTimer - dt);
      const env = Math.min(1, decor.alarmRingTimer * 2);
      decor.alarmGroup.position.y = 0.88 + Math.abs(Math.sin(time * 28)) * 0.11 * env;
      decor.alarmGroup.rotation.z = Math.sin(time * 42) * 0.22 * env;
    } else if (decor.alarmGroup) {
      decor.alarmGroup.position.y = 0.88;
      decor.alarmGroup.rotation.z = 0;
    }

    // Potted plant gentle sway
    decor.plantSway *= Math.exp(-2.8 * dt);
    decor.plantLeaves.forEach((l) => {
      l.pivot.rotation.x =
        l.baseTilt +
        Math.sin(time * 1.8 + l.phase) * 0.025 +
        Math.sin(time * 9.0 + l.phase) * 0.14 * decor.plantSway;
    });
  }

  const todos = [
    { id: 'bedBounce', text: 'Bounce joyfully on the bed' },
    { id: 'bellySlap', text: 'Slap your chubby belly' },
    { id: 'grabFibsh', text: 'Grab the plushie fibsh' },
    { id: 'slipperChaos', text: 'Knock over a bunny slipper' },
    { id: 'banana', text: 'Become a peaceful banana' },
    { id: 'blorb', text: 'Nap into a round blorb' },
    { id: 'wearCrown', text: 'Wear the golden paper crown' },
    { id: 'lampToggle', text: 'Toggle the cozy bedside lamp' },
  ];

  function getLighting(isAlt) {
    decor.lampOn = isAlt;
    decor.lampWobble = 0.4;
    if (isAlt) {
      decor.lampLight.intensity = 6.5;
      decor.lampShadeMat.emissiveIntensity = 0.95;
      decor.sunbeams.forEach((b) => (b.visible = false));
      return {
        bg: PALETTE.bgCozy,
        sunColor: 0xffc99e,
        sunIntensity: 0.65,
        hemiSky: 0xdcc7e8,
        hemiGround: 0x8c6f5a,
        hemiIntensity: 0.52,
        modeLabel: 'Cozy Glow',
      };
    }
    decor.lampLight.intensity = 0.0;
    decor.lampShadeMat.emissiveIntensity = 0.08;
    decor.sunbeams.forEach((b) => (b.visible = true));
    return {
      bg: PALETTE.bgMorning,
      sunColor: 0xfff5dc,
      sunIntensity: 1.55,
      hemiSky: 0xfffaf0,
      hemiGround: 0xd9c2a8,
      hemiIntensity: 0.88,
      modeLabel: 'Morning',
    };
  }

  function findCustomInteractable(sealState) {
    const dMirror = Math.hypot(sealState.x - decor.mirrorPos.x, sealState.z - decor.mirrorPos.z);
    if (dMirror < 1.55) {
      return { type: 'mirror', label: 'Press F to change fur coat in Mirror' };
    }
    const dLamp = Math.hypot(sealState.x - decor.lampPos.x, sealState.z - decor.lampPos.z);
    if (dLamp < 1.5) {
      return { type: 'lamp', label: 'Press F to toggle Bedside Lamp' };
    }
    return null;
  }

  function onCustomInteract(target, ctx) {
    if (target.type === 'mirror') ctx.cycleSealCoat();
    else if (target.type === 'lamp') ctx.toggleSceneLighting();
  }

  function onBark(sealState, ctx) {
    const distAlarm = Math.hypot(sealState.x - decor.alarmPos.x, sealState.z - decor.alarmPos.z);
    if (distAlarm < 2.2) {
      triggerAlarmRing();
      ctx.audio.playAlarmRing();
    }
    if (Math.hypot(sealState.x - -4.05, sealState.z - 3.65) < 2.5) {
      triggerPlantSway(0.9);
    }
  }

  function onTrickPerformed(trickName, _sealState, ctx) {
    if (trickName === 'bellySlap') ctx.completeTodo('bellySlap');
    else if (trickName === 'banana') ctx.completeTodo('banana');
    else if (trickName === 'blorb') ctx.completeTodo('blorb');
  }

  function onPropBumped(prop, ctx) {
    if (!prop.knocked && (prop.id === 'slipper1' || prop.id === 'slipper2')) {
      prop.knocked = true;
      ctx.completeTodo('slipperChaos');
    }
  }

  function onPropGrabbed(prop, ctx) {
    if (prop.id === 'fibsh') ctx.completeTodo('grabFibsh');
  }

  function onPropWorn(prop, ctx) {
    if (prop.id === 'crown') ctx.completeTodo('wearCrown');
  }

  function onLightingToggled(_isAlt, ctx) {
    ctx.completeTodo('lampToggle');
  }

  return {
    id: 'bedroom',
    name: 'Cozy Bedroom',
    subtitle: 'It is a lovely morning in the bedroom, and you are a very round seal.',
    roomGroup,
    ROOM_HALF,
    spawn: { x: 0.15, y: 0, z: 0.75, yaw: 0.35 },
    surfaces,
    waterZones: [],
    props,
    decor,
    todos,
    triggerBedBounce,
    triggerPlantSway,
    triggerAlarmRing,
    toggleLamp,
    getLighting,
    findCustomInteractable,
    onCustomInteract,
    onBark,
    onTrickPerformed,
    onPropBumped,
    onPropGrabbed,
    onPropWorn,
    onLightingToggled,
    update,
  };
}
