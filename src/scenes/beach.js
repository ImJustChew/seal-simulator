import * as THREE from 'three';
import { PALETTE, makeClay, makeGlossy, makeMatte, makeRoundedBox, makeWater } from '../materials.js';

/**
 * Sunny Seal Beach Cove — Isometric Untitled Goose Game–aesthetic beach diorama!
 * Features animated turquoise waves & swimming water zone, wooden diving pier,
 * sunbathing rock, striped beach umbrella & towel, scuttling little red crab,
 * sandcastle, cooler, wearable summer sun-hat, and toggleable Golden Sunset mode!
 */
export function createBeachScene() {
  const roomGroup = new THREE.Group();
  const ROOM_HALF = 5.1;

  const surfaces = [];
  const props = [];
  const waterZones = [
    {
      minX: -5.2,
      maxX: 5.2,
      minZ: 1.35,
      maxZ: 5.2,
      surfaceY: 0.08,
      floorY: -0.62,
    },
  ];

  const todos = [
    { id: 'beachSwim', text: 'Splash & swim in the turquoise waves' },
    { id: 'pierDive', text: 'Dive off the wooden pier' },
    { id: 'rockBanana', text: 'Sunbathe as a banana on the rock' },
    { id: 'crabScare', text: 'Bark at the little beach crab' },
    { id: 'beachHat', text: 'Wear the cute straw sun hat' },
    { id: 'beachBall', text: 'Boop the striped beach ball' },
  ];

  // =========================================================
  // 1. DIORAMA SAND & OCEAN SEABED BASE
  // =========================================================
  const baseSlab = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 0.9, 10.8),
    makeClay(PALETTE.sandWet)
  );
  baseSlab.position.set(0, -1.07, 0);
  baseSlab.receiveShadow = true;
  roomGroup.add(baseSlab);

  // Dry warm sunlit sand (back half z in [-5.2, 1.3])
  const drySand = new THREE.Mesh(
    makeRoundedBox(10.6, 0.65, 6.6, 0.14),
    makeClay(PALETTE.sandLight)
  );
  drySand.position.set(0, -0.32, -2.0);
  drySand.receiveShadow = true;
  roomGroup.add(drySand);

  // Sloping wet shoreline strip
  const wetSand = new THREE.Mesh(
    new THREE.BoxGeometry(10.55, 0.45, 1.8),
    makeClay(PALETTE.sandMid)
  );
  wetSand.position.set(0, -0.32, 1.35);
  wetSand.rotation.x = 0.22;
  wetSand.receiveShadow = true;
  roomGroup.add(wetSand);

  // Sandy underwater seabed (front half z in [1.35, 5.2])
  const seabed = new THREE.Mesh(
    new THREE.BoxGeometry(10.55, 0.12, 4.1),
    makeClay(PALETTE.sandWet)
  );
  seabed.position.set(0, -0.66, 3.25);
  seabed.receiveShadow = true;
  roomGroup.add(seabed);

  // Translucent turquoise ocean water surface & front cutaway water walls!
  const waterMat = makeWater(PALETTE.seaShallow, 0.72);
  const waterSurface = new THREE.Mesh(new THREE.PlaneGeometry(10.55, 4.05, 16, 8), waterMat);
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.set(0, 0.08, 3.22);
  waterSurface.receiveShadow = true;
  roomGroup.add(waterSurface);

  // Cutaway translucent ocean sides (diorama aquarium-slice look!)
  const sideWaterMat = makeWater(PALETTE.seaDeep, 0.52);
  const frontWaterSlice = new THREE.Mesh(new THREE.PlaneGeometry(10.55, 0.72), sideWaterMat);
  frontWaterSlice.position.set(0, -0.28, 5.24);
  roomGroup.add(frontWaterSlice);

  const rightWaterSlice = new THREE.Mesh(new THREE.PlaneGeometry(4.05, 0.72), sideWaterMat);
  rightWaterSlice.rotation.y = Math.PI / 2;
  rightWaterSlice.position.set(5.27, -0.28, 3.22);
  roomGroup.add(rightWaterSlice);

  const leftWaterSlice = new THREE.Mesh(new THREE.PlaneGeometry(4.05, 0.72), sideWaterMat);
  leftWaterSlice.rotation.y = -Math.PI / 2;
  leftWaterSlice.position.set(-5.27, -0.28, 3.22);
  roomGroup.add(leftWaterSlice);

  // Animated sea-foam wave ribbons gently lapping on the shoreline!
  const foamStrips = [];
  for (let i = 0; i < 3; i++) {
    const foam = new THREE.Mesh(
      makeRoundedBox(10.2, 0.04, 0.24 - i * 0.04, 0.02),
      new THREE.MeshBasicMaterial({
        color: PALETTE.seaFoam,
        transparent: true,
        opacity: 0.78 - i * 0.16,
      })
    );
    foam.position.set(0, 0.095, 1.38 + i * 0.65);
    roomGroup.add(foam);
    foamStrips.push({ mesh: foam, baseZ: 1.38 + i * 0.65, phase: i * 1.6 });
  }

  // =========================================================
  // 2. SUNBATHING COVE ROCKS (Walkable flat basking ledge!)
  // =========================================================
  const rockGroup = new THREE.Group();
  rockGroup.position.set(-3.35, 0, -2.55);
  roomGroup.add(rockGroup);

  // Flat-topped cozy basking boulder
  const mainRock = new THREE.Mesh(
    new THREE.CylinderGeometry(1.25, 1.55, 0.62, 12),
    makeMatte(PALETTE.rockWarm)
  );
  mainRock.position.y = 0.28;
  mainRock.scale.set(1.1, 1.0, 0.92);
  mainRock.castShadow = true;
  mainRock.receiveShadow = true;
  rockGroup.add(mainRock);

  const sideRock = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.75, 1),
    makeMatte(PALETTE.rockLight)
  );
  sideRock.scale.set(1.15, 0.7, 1.0);
  sideRock.position.set(-0.95, 0.48, -0.95);
  sideRock.castShadow = true;
  sideRock.receiveShadow = true;
  rockGroup.add(sideRock);

  // Cute coral starfish resting on the basking rock
  const starGroup = new THREE.Group();
  starGroup.position.set(0.65, 0.61, 0.48);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 6), makeMatte(PALETTE.coral));
    arm.rotation.z = -Math.PI / 2;
    arm.rotation.y = a;
    arm.position.set(Math.cos(a) * 0.09, 0, -Math.sin(a) * 0.09);
    starGroup.add(arm);
  }
  rockGroup.add(starGroup);

  surfaces.push({
    id: 'baskingRock',
    minX: -4.55,
    maxX: -2.05,
    minZ: -3.55,
    maxZ: -1.45,
    height: 0.6,
    walkable: true,
    bouncy: false,
    label: 'Basking Rock',
  });

  // =========================================================
  // 3. WOODEN DIVING PIER (Walkable out over the waves!)
  // =========================================================
  const pierGroup = new THREE.Group();
  pierGroup.position.set(3.25, 0, 1.55);
  roomGroup.add(pierGroup);

  const plankMatA = makeMatte(PALETTE.pierWood);
  const plankMatB = makeMatte(PALETTE.woodFloorB);
  for (let i = 0; i < 9; i++) {
    const plank = new THREE.Mesh(
      makeRoundedBox(1.9, 0.1, 0.34, 0.02),
      i % 2 === 0 ? plankMatA : plankMatB
    );
    plank.position.set(0, 0.56, -1.55 + i * 0.4);
    plank.castShadow = true;
    plank.receiveShadow = true;
    pierGroup.add(plank);
  }

  // Pier support pilings & little rope mooring posts
  for (const px of [-0.82, 0.82]) {
    for (const pz of [-1.4, 0.0, 1.5]) {
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.11, 1.65, 10),
        makeMatte(PALETTE.woodDark)
      );
      post.position.set(px, 0.08, pz);
      post.castShadow = true;
      pierGroup.add(post);
    }
  }

  // Cute wooden ramp onto the pier from the sand!
  const ramp = new THREE.Mesh(
    makeRoundedBox(1.55, 0.1, 1.1, 0.02),
    plankMatA
  );
  ramp.position.set(0, 0.28, -2.18);
  ramp.rotation.x = 0.46;
  ramp.receiveShadow = true;
  pierGroup.add(ramp);

  surfaces.push({
    id: 'pier',
    minX: 2.28,
    maxX: 4.22,
    minZ: -0.25,
    maxZ: 3.35,
    height: 0.62,
    walkable: true,
    bouncy: true, // springy diving board bounce off the end!
    label: 'Wooden Pier',
  });

  // =========================================================
  // 4. STRIPED PASTEL BEACH UMBRELLA, TOWEL & COOLER
  // =========================================================
  const towel = new THREE.Mesh(
    makeRoundedBox(2.2, 0.05, 1.35, 0.02),
    makeMatte(PALETTE.skyBlue)
  );
  towel.position.set(0.35, 0.025, -2.25);
  towel.rotation.y = 0.16;
  towel.receiveShadow = true;
  roomGroup.add(towel);

  // Cute stripes across the beach towel
  for (const sx of [-0.65, 0, 0.65]) {
    const st = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.055, 1.34),
      makeMatte(PALETTE.cream)
    );
    st.position.set(0.35 + sx * Math.cos(0.16), 0.028, -2.25 - sx * Math.sin(0.16));
    st.rotation.y = 0.16;
    roomGroup.add(st);
  }

  // Striped Beach Umbrella
  const umbGroup = new THREE.Group();
  umbGroup.position.set(1.35, 0, -3.35);
  umbGroup.rotation.z = 0.12;
  roomGroup.add(umbGroup);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.045, 2.35, 10),
    makeMatte(PALETTE.woodWarm)
  );
  pole.position.y = 1.15;
  pole.castShadow = true;
  umbGroup.add(pole);

  // Alternating coral & cream umbrella wedges
  const canopyGroup = new THREE.Group();
  canopyGroup.position.y = 2.25;
  for (let i = 0; i < 8; i++) {
    const wedge = new THREE.Mesh(
      new THREE.ConeGeometry(1.45, 0.55, 8, 1, false, (i / 8) * Math.PI * 2, Math.PI / 4),
      makeMatte(i % 2 === 0 ? PALETTE.coral : PALETTE.cream)
    );
    wedge.castShadow = true;
    canopyGroup.add(wedge);
  }
  const umbTop = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), makeMatte(PALETTE.mustard));
  umbTop.position.y = 0.28;
  canopyGroup.add(umbTop);
  umbGroup.add(canopyGroup);

  surfaces.push({
    id: 'umbrellaPole',
    minX: 1.15,
    maxX: 1.55,
    minZ: -3.55,
    maxZ: -3.15,
    height: 2.3,
    walkable: false,
    bouncy: false,
  });

  // Cute Beach Cooler (Interactive: boop to pop out a fresh fish!)
  const coolerGroup = new THREE.Group();
  coolerGroup.position.set(2.95, 0, -3.35);
  coolerGroup.rotation.y = -0.25;
  roomGroup.add(coolerGroup);

  const coolerBody = new THREE.Mesh(
    makeRoundedBox(0.95, 0.58, 0.62, 0.06),
    makeMatte(PALETTE.skyBlue)
  );
  coolerBody.position.y = 0.29;
  coolerBody.castShadow = true;
  coolerGroup.add(coolerBody);

  const coolerLid = new THREE.Mesh(
    makeRoundedBox(1.0, 0.14, 0.66, 0.05),
    makeMatte(PALETTE.cream)
  );
  coolerLid.position.y = 0.62;
  coolerLid.castShadow = true;
  coolerGroup.add(coolerLid);

  surfaces.push({
    id: 'cooler',
    minX: 2.35,
    maxX: 3.55,
    minZ: -3.75,
    maxZ: -2.95,
    height: 0.72,
    walkable: false,
    bouncy: false,
  });

  // =========================================================
  // 5. MINI PASTEL SANDCASTLE (Back-Center!)
  // =========================================================
  const castleGroup = new THREE.Group();
  castleGroup.position.set(-1.35, 0, -3.75);
  roomGroup.add(castleGroup);

  const castleMat = makeMatte(PALETTE.sandMid);
  const castleMain = new THREE.Mesh(makeRoundedBox(0.95, 0.52, 0.95, 0.06), castleMat);
  castleMain.position.y = 0.26;
  castleMain.castShadow = true;
  castleGroup.add(castleMain);

  for (const cx of [-0.42, 0.42]) {
    for (const cz of [-0.42, 0.42]) {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.72, 10), castleMat);
      tower.position.set(cx, 0.36, cz);
      tower.castShadow = true;
      castleGroup.add(tower);
    }
  }
  // Tiny red castle flag
  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 6), makeMatte(PALETTE.woodDark));
  flagPole.position.set(0, 0.72, 0);
  const flagTri = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.22, 3), makeMatte(PALETTE.coral));
  flagTri.rotation.z = -Math.PI / 2;
  flagTri.position.set(0.11, 0.88, 0);
  castleGroup.add(flagPole, flagTri);

  surfaces.push({
    id: 'sandcastle',
    minX: -1.95,
    maxX: -0.75,
    minZ: -4.35,
    maxZ: -3.15,
    height: 0.8,
    walkable: false,
    bouncy: false,
  });

  // =========================================================
  // 6. SCUTTLING LITTLE RED BEACH CRAB!
  // =========================================================
  const crabGroup = new THREE.Group();
  crabGroup.position.set(-0.5, 0.14, 0.55);
  roomGroup.add(crabGroup);

  const crabBody = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), makeMatte(PALETTE.crabRed));
  crabBody.scale.set(1.25, 0.65, 0.95);
  crabBody.castShadow = true;
  crabGroup.add(crabBody);

  const crabClaws = [];
  for (const side of [-1, 1]) {
    // Eye stalks
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.12, 6), makeMatte(PALETTE.crabRed));
    stalk.position.set(side * 0.08, 0.12, 0.1);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), makeGlossy(0x1b1919));
    eye.position.set(side * 0.08, 0.19, 0.11);
    crabGroup.add(stalk, eye);

    // Waving pincer claw!
    const clawPivot = new THREE.Group();
    clawPivot.position.set(side * 0.22, 0.04, 0.12);
    const claw = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), makeMatte(PALETTE.crabRed));
    claw.scale.set(0.85, 0.75, 1.3);
    claw.position.set(side * 0.06, 0.05, 0.07);
    clawPivot.add(claw);
    crabGroup.add(clawPivot);
    crabClaws.push({ pivot: clawPivot, side });
  }

  const crabState = {
    x: -0.5,
    z: 0.55,
    vx: 0.55,
    scaredTimer: 0,
  };

  // =========================================================
  // 7. INTERACTIVE BEACH PROPS & TOYS!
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
    };
    props.push(prop);
    return prop;
  }

  // A) STRIPED BEACH BALL (Rolls & floats!)
  const ballGroup = new THREE.Group();
  const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 16), makeMatte(PALETTE.skyBlue));
  ballMesh.castShadow = true;
  ballGroup.add(ballMesh);
  const bStripe1 = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.055, 8, 24), makeMatte(PALETTE.cream));
  const bStripe2 = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.055, 8, 24), makeMatte(PALETTE.coral));
  bStripe2.rotation.y = Math.PI / 2;
  ballGroup.add(bStripe1, bStripe2);
  registerProp({
    id: 'beachBall',
    name: 'Beach Ball',
    mesh: ballGroup,
    x: -1.45,
    y: 0.36,
    z: -0.45,
    radius: 0.38,
    grabbable: false,
    rollable: true,
  });

  // B) WEARABLE CUTE STRAW SUN HAT (with coral ribbon!)
  const hatGroup = new THREE.Group();
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.4, 0.04, 20), makeMatte(PALETTE.mustard));
  brim.position.y = 0.03;
  brim.castShadow = true;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.16, 16), makeMatte(PALETTE.mustard));
  crown.position.y = 0.12;
  crown.castShadow = true;
  const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.215, 0.055, 16), makeMatte(PALETTE.coral));
  ribbon.position.y = 0.085;
  hatGroup.add(brim, crown, ribbon);
  registerProp({
    id: 'sunHat',
    name: 'Straw Sun Hat',
    mesh: hatGroup,
    x: 0.55,
    y: 0.07,
    z: -2.15,
    radius: 0.34,
    grabbable: true,
    wearable: true,
  });

  // C) PLUSHIE BEACH FIBSH!
  const fishGroup = new THREE.Group();
  const fBody = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), makeMatte(PALETTE.fishBlue));
  fBody.scale.set(1.35, 0.85, 0.72);
  fBody.castShadow = true;
  const fTail = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.24, 4), makeMatte(PALETTE.fishBlue));
  fTail.rotation.z = -Math.PI / 2;
  fTail.scale.set(1, 1, 0.35);
  fTail.position.set(-0.34, 0, 0);
  fishGroup.add(fBody, fTail);
  for (const ez of [-0.14, 0.14]) {
    const fEye = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), makeGlossy(0x1f1d1d));
    fEye.position.set(0.18, 0.05, ez);
    fishGroup.add(fEye);
  }
  registerProp({
    id: 'beachFibsh',
    name: 'Fresh Fibsh',
    mesh: fishGroup,
    x: 2.25,
    y: 0.21,
    z: -2.25,
    radius: 0.32,
    grabbable: true,
    squeaky: true,
  });

  // D) LITTLE SAND BUCKET
  const bucket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.2, 0.15, 0.28, 14),
    makeMatte(PALETTE.coral)
  );
  bucket.castShadow = true;
  registerProp({
    id: 'bucket',
    name: 'Sand Bucket',
    mesh: bucket,
    x: -0.45,
    y: 0.14,
    z: -3.25,
    radius: 0.24,
    grabbable: true,
  });

  // =========================================================
  // LIGHTING & INTERACTION HOOKS
  // =========================================================
  function getLighting(isAlt) {
    if (isAlt) {
      // Warm Golden-Hour Sunset Beach!
      return {
        bg: 0xf4cfc1,
        sunColor: 0xffa873,
        sunIntensity: 1.55,
        hemiSky: 0xffe0cc,
        hemiGround: 0xb68b7a,
        hemiIntensity: 0.8,
        modeLabel: 'Sunset',
      };
    }
    return {
      bg: PALETTE.bgBeach,
      sunColor: 0xfff8e6,
      sunIntensity: 1.65,
      hemiSky: 0xe6f7ff,
      hemiGround: 0xe5cfa8,
      hemiIntensity: 0.92,
      modeLabel: 'Sunny Day',
    };
  }

  function findCustomInteractable(sealState) {
    const dCooler = Math.hypot(sealState.x - 2.95, sealState.z - -3.35);
    if (dCooler < 1.5) {
      return { type: 'cooler', label: 'Press F to boop Beach Cooler' };
    }
    return null;
  }

  function onCustomInteract(target, ctx) {
    if (target.type === 'cooler') {
      ctx.audio.playSqueak();
      ctx.particles.spawnHearts(2.95, 0.75, -3.35, 4);
      ctx.showSpeechBubble('COLD FIBSH!');
    }
  }

  function onBark(sealState, ctx) {
    const dCrab = Math.hypot(sealState.x - crabState.x, sealState.z - crabState.z);
    if (dCrab < 2.6) {
      crabState.scaredTimer = 2.0;
      const dir = crabState.x >= sealState.x ? 1 : -1;
      crabState.vx = dir * 2.6;
      ctx.showSpeechBubble('CLACK CLACK!', crabGroup.position);
      ctx.completeTodo('crabScare');
    }
  }

  function onTrickPerformed(trickName, sealState, ctx) {
    // Banana pose on the sunbathing basking rock!
    if (
      trickName === 'banana' &&
      sealState.x >= -4.55 &&
      sealState.x <= -2.05 &&
      sealState.z >= -3.55 &&
      sealState.z <= -1.45 &&
      sealState.y >= 0.52
    ) {
      ctx.completeTodo('rockBanana');
    }
  }

  function onPropBumped(prop, ctx) {
    if (prop.id === 'beachBall') {
      ctx.completeTodo('beachBall');
    }
  }

  function onPropWorn(prop, ctx) {
    if (prop.id === 'sunHat') {
      ctx.completeTodo('beachHat');
    }
  }

  function update(dt, time, sealState, ctx) {
    // Gently bobbing shoreline sea-foam strips!
    foamStrips.forEach((f) => {
      f.mesh.position.z = f.baseZ + Math.sin(time * 1.9 + f.phase) * 0.16;
      f.mesh.position.y = 0.095 + Math.sin(time * 2.4 + f.phase) * 0.015;
    });

    // Subtle shimmer wave on water surface
    waterSurface.position.y = 0.08 + Math.sin(time * 2.1) * 0.02;

    // Gentle beach breeze on umbrella canopy
    canopyGroup.rotation.z = Math.sin(time * 1.6) * 0.035;

    // Patrol & scuttle animation for little beach crab
    if (crabState.scaredTimer > 0) {
      crabState.scaredTimer = Math.max(0, crabState.scaredTimer - dt);
    } else {
      crabState.vx = Math.sign(crabState.vx || 1) * 0.6;
    }
    crabState.x += crabState.vx * dt;
    if (crabState.x > 1.8) {
      crabState.x = 1.8;
      crabState.vx = -Math.abs(crabState.vx);
    } else if (crabState.x < -3.6) {
      crabState.x = -3.6;
      crabState.vx = Math.abs(crabState.vx);
    }
    crabGroup.position.set(
      crabState.x,
      0.14 + Math.abs(Math.sin(time * (crabState.scaredTimer > 0 ? 22 : 10))) * 0.035,
      crabState.z
    );
    crabClaws.forEach(({ pivot, side }) => {
      const wave = crabState.scaredTimer > 0 ? Math.sin(time * 26) * 0.55 : Math.sin(time * 4) * 0.12;
      pivot.rotation.z = side * (0.3 + wave);
    });

    // Check beach-specific milestones!
    if (sealState.inWater) {
      ctx.completeTodo('beachSwim');
    }
    if (sealState.onBed && sealState.x > 2.2) {
      // Jumping from pier into water!
      ctx.markPierLaunch?.();
    }
  }

  return {
    id: 'beach',
    name: 'Sunny Beach',
    subtitle: 'It is a breezy afternoon at the cove, and you are a plump beach seal.',
    roomGroup,
    ROOM_HALF,
    spawn: { x: -0.6, y: 0, z: -1.1, yaw: 0.3 },
    surfaces,
    waterZones,
    props,
    todos,
    getLighting,
    findCustomInteractable,
    onCustomInteract,
    onBark,
    onTrickPerformed,
    onPropBumped,
    onPropWorn,
    update,
  };
}
