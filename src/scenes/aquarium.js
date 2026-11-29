import * as THREE from 'three';
import { PALETTE, makeClay, makeGlass, makeGlossy, makeMatte, makeRoundedBox, makeWater } from '../materials.js';

/**
 * Aquarium Performance Stage — Isometric marine-park show diorama!
 * Features:
 * - Raised pastel tiled stage deck + bouncy striped Trainer Podium
 * - Cutaway clear-glass turquoise swimming pool so you see the seal swim underwater!
 * - Floating Coral Performance Hoop to leap right through for applause & confetti!
 * - Interactive Brass Fish Bell + Fish-Treat Bucket + Performance Balance Ball + Sailor Cap
 * - Pastel bleachers packed with 14 stylized cheering spectators who jump, wave & toss hearts!
 * - Toggleable Showtime Spotlight mode (L)!
 */
export function createAquariumScene() {
  const roomGroup = new THREE.Group();
  const ROOM_HALF = 5.1;

  const surfaces = [];
  const props = [];
  // Swimming pool covers front-right quadrant of the stage!
  const waterZones = [
    {
      minX: -1.1,
      maxX: 4.9,
      minZ: -0.65,
      maxZ: 4.9,
      surfaceY: 0.34,
      floorY: -0.82,
    },
  ];

  const todos = [
    { id: 'hoopJump', text: 'Leap through the performance hoop!' },
    { id: 'ringBell', text: 'Ring the brass fish bell (F or Bark)' },
    { id: 'podiumShow', text: 'Clap or Belly Slap on the podium' },
    { id: 'poolDive', text: 'Swim & splash in the glass tank' },
    { id: 'showBall', text: 'Boop the showtime balance ball' },
    { id: 'sailorCap', text: 'Wear the cute captain sailor cap' },
  ];

  // =========================================================
  // 1. DIORAMA STAGE DECK & CUTAWAY GLASS SWIMMING POOL
  // =========================================================
  // Solid lower foundation beneath deck & pool
  const foundation = new THREE.Mesh(
    new THREE.BoxGeometry(10.6, 0.45, 10.6),
    makeClay(PALETTE.bleacherTrim)
  );
  foundation.position.set(0, -1.08, 0);
  foundation.receiveShadow = true;
  roomGroup.add(foundation);

  // Back-left & west raised stage deck (L-shaped around the glass pool!)
  // North deck strip: x in [-5.2, 5.2], z in [-5.2, -0.75]
  const northDeck = new THREE.Mesh(
    makeRoundedBox(10.5, 1.32, 4.5, 0.08),
    makeClay(PALETTE.stageTileA)
  );
  northDeck.position.set(0, -0.21, -2.95);
  northDeck.receiveShadow = true;
  roomGroup.add(northDeck);

  // West deck strip: x in [-5.2, -1.2], z in [-0.8, 5.2]
  const westDeck = new THREE.Mesh(
    makeRoundedBox(4.05, 1.32, 6.05, 0.08),
    makeClay(PALETTE.stageTileA)
  );
  westDeck.position.set(-3.2, -0.21, 2.2);
  westDeck.receiveShadow = true;
  roomGroup.add(westDeck);

  // Cute subtle pastel checkered tile inlays on the performance deck
  const tileMatB = makeClay(PALETTE.stageTileB);
  for (let gx = -4; gx <= 4; gx += 1.2) {
    for (let gz = -4.2; gz <= 4.2; gz += 1.2) {
      if (gx > -1.4 && gz > -1.0) continue; // skip pool area
      if ((Math.round(gx) + Math.round(gz)) % 2 === 0) continue;
      const tile = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.02, 1.12), tileMatB);
      tile.position.set(gx, 0.455, gz);
      tile.receiveShadow = true;
      roomGroup.add(tile);
    }
  }

  // Pool tiled floor & inner turquoise walls
  const poolFloor = new THREE.Mesh(
    new THREE.BoxGeometry(6.1, 0.12, 5.75),
    makeClay(PALETTE.poolTile)
  );
  poolFloor.position.set(1.9, -0.84, 2.15);
  poolFloor.receiveShadow = true;
  roomGroup.add(poolFloor);

  // Inner tiled pool back walls (facing into the pool)
  const poolBackN = new THREE.Mesh(new THREE.BoxGeometry(6.1, 1.3, 0.14), makeClay(PALETTE.poolWall));
  poolBackN.position.set(1.9, -0.2, -0.72);
  roomGroup.add(poolBackN);

  const poolBackW = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 5.8), makeClay(PALETTE.poolWall));
  poolBackW.position.set(-1.18, -0.2, 2.15);
  roomGroup.add(poolBackW);

  // Crisp pool coping edge trim around the top lip
  const copingMat = makeMatte(PALETTE.cream);
  const copeN = new THREE.Mesh(makeRoundedBox(6.3, 0.09, 0.24, 0.03), copingMat);
  copeN.position.set(1.9, 0.48, -0.78);
  const copeW = new THREE.Mesh(makeRoundedBox(0.24, 0.09, 6.0, 0.03), copingMat);
  copeW.position.set(-1.2, 0.48, 2.15);
  roomGroup.add(copeN, copeW);

  // Translucent turquoise pool water surface + cutaway crystal glass tank walls!
  const waterSurface = new THREE.Mesh(
    new THREE.PlaneGeometry(6.05, 5.75),
    makeWater(PALETTE.poolWater, 0.62)
  );
  waterSurface.rotation.x = -Math.PI / 2;
  waterSurface.position.set(1.92, 0.34, 2.15);
  roomGroup.add(waterSurface);

  // Crystal clear cutaway glass walls on the front (+Z) and right (+X) sides of the tank!
  const glassMat = makeGlass(0xd9f7ff, 0.24);
  const glassFront = new THREE.Mesh(new THREE.BoxGeometry(6.15, 1.38, 0.08), glassMat);
  glassFront.position.set(1.92, -0.18, 5.04);
  roomGroup.add(glassFront);

  const glassRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.38, 5.82), glassMat);
  glassRight.position.set(4.98, -0.18, 2.15);
  roomGroup.add(glassRight);

  // Crisp white glass-frame corner mullion & top rail
  const glassPost = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.44, 0.14), copingMat);
  glassPost.position.set(4.98, -0.17, 5.04);
  roomGroup.add(glassPost);

  // Walkable L-shaped stage deck surfaces!
  surfaces.push(
    {
      id: 'stageNorth',
      minX: -5.2,
      maxX: 5.2,
      minZ: -5.2,
      maxZ: -0.72,
      height: 0.46,
      walkable: true,
      bouncy: false,
      label: 'Performance Stage',
    },
    {
      id: 'stageWest',
      minX: -5.2,
      maxX: -1.16,
      minZ: -0.78,
      maxZ: 5.2,
      height: 0.46,
      walkable: true,
      bouncy: false,
      label: 'Performance Stage',
    }
  );

  // =========================================================
  // 2. PASTEL BLEACHERS & 14 CHEERING SPECTATORS! (North Wall)
  // =========================================================
  const bleacherGroup = new THREE.Group();
  bleacherGroup.position.set(0.3, 0.46, -4.15);
  roomGroup.add(bleacherGroup);

  // 3 stepped stadium rows
  for (let row = 0; row < 3; row++) {
    const step = new THREE.Mesh(
      makeRoundedBox(9.2, 0.48, 0.72, 0.04),
      makeMatte(row % 2 === 0 ? PALETTE.bleacherBlue : PALETTE.skyBlue)
    );
    step.position.set(0, 0.24 + row * 0.48, 0.35 - row * 0.66);
    step.castShadow = true;
    step.receiveShadow = true;
    bleacherGroup.add(step);
  }

  // Cheerful Aquarium Show Banner behind the bleachers!
  const banner = new THREE.Mesh(
    makeRoundedBox(5.2, 0.78, 0.1, 0.06),
    makeMatte(PALETTE.stageStripe)
  );
  banner.position.set(0, 2.55, -1.0);
  banner.castShadow = true;
  bleacherGroup.add(banner);

  // Decorative coral pennants hanging from banner
  for (let i = -4; i <= 4; i++) {
    const pen = new THREE.Mesh(
      new THREE.ConeGeometry(0.18, 0.34, 3),
      makeMatte(i % 2 === 0 ? PALETTE.coral : PALETTE.cream)
    );
    pen.rotation.x = Math.PI;
    pen.position.set(i * 0.56, 2.02, -0.94);
    bleacherGroup.add(pen);
  }

  // 14 adorable chibi clay-style spectators seated in the bleachers!
  const spectators = [];
  const sweaterPalette = [
    PALETTE.coral,
    PALETTE.mustard,
    PALETTE.sage,
    PALETTE.lavender,
    PALETTE.cream,
    PALETTE.terracotta,
  ];
  const skinPalette = [0xffe0c8, 0xf2c8a8, 0xd9a684, 0xf9d8be];
  const hairPalette = [0x4c3d37, 0x8f6142, 0xd8a85e, 0x35323a];

  let sIdx = 0;
  for (let row = 0; row < 3; row++) {
    const count = row === 1 ? 4 : 5;
    for (let c = 0; c < count; c++) {
      const spec = new THREE.Group();
      const baseX = -3.4 + (c / (count - 1)) * 6.8 + (row === 1 ? 0.35 : 0);
      const baseY = 0.5 + row * 0.48;
      const baseZ = 0.35 - row * 0.66;

      const torso = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.19, 0.22, 6, 10),
        makeMatte(sweaterPalette[sIdx % sweaterPalette.length])
      );
      torso.position.y = 0.24;
      torso.castShadow = true;
      spec.add(torso);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 12, 10),
        makeMatte(skinPalette[sIdx % skinPalette.length])
      );
      head.position.y = 0.54;
      head.castShadow = true;
      spec.add(head);

      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.178, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55),
        makeMatte(hairPalette[sIdx % hairPalette.length])
      );
      hair.position.y = 0.56;
      hair.rotation.x = -0.25;
      spec.add(hair);

      // Cute cheering arms that wave up when excited!
      const arms = [];
      for (const side of [-1, 1]) {
        const arm = new THREE.Mesh(
          new THREE.CapsuleGeometry(0.055, 0.16, 4, 6),
          makeMatte(sweaterPalette[sIdx % sweaterPalette.length])
        );
        arm.position.set(side * 0.24, 0.32, 0.05);
        arm.rotation.z = side * 0.45;
        spec.add(arm);
        arms.push({ mesh: arm, side });
      }

      spec.position.set(baseX, baseY, baseZ);
      bleacherGroup.add(spec);
      spectators.push({
        group: spec,
        arms,
        baseY,
        phase: sIdx * 0.85,
      });
      sIdx++;
    }
  }

  let cheerTimer = 0;

  // =========================================================
  // 3. STRIPED PERFORMANCE PODIUM (Walkable & Bouncy!)
  // =========================================================
  const podiumGroup = new THREE.Group();
  podiumGroup.position.set(-2.95, 0.46, 0.85);
  roomGroup.add(podiumGroup);

  const podBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 1.0, 0.48, 22),
    makeMatte(PALETTE.coral)
  );
  podBase.position.y = 0.24;
  podBase.castShadow = true;
  podBase.receiveShadow = true;
  podiumGroup.add(podBase);

  const podStripe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.96, 0.16, 22),
    makeMatte(PALETTE.cream)
  );
  podStripe.position.y = 0.24;
  podiumGroup.add(podStripe);

  const podTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.9, 0.08, 22),
    makeMatte(PALETTE.stageStripe)
  );
  podTop.position.y = 0.5;
  podTop.receiveShadow = true;
  podiumGroup.add(podTop);

  surfaces.push({
    id: 'podium',
    minX: -3.85,
    maxX: -2.05,
    minZ: -0.05,
    maxZ: 1.75,
    height: 1.0,
    walkable: true,
    bouncy: true,
    label: 'Star Podium',
  });

  surfaces.push({
    id: 'bleachers',
    minX: -4.4,
    maxX: 5.0,
    minZ: -5.2,
    maxZ: -3.15,
    height: 2.5,
    walkable: false,
    bouncy: false,
  });

  // =========================================================
  // 4. FLOATING CORAL PERFORMANCE HOOP (Jump right through!)
  // =========================================================
  const hoopPos = new THREE.Vector3(1.55, 1.48, 1.75);
  const hoopGroup = new THREE.Group();
  hoopGroup.position.copy(hoopPos);
  roomGroup.add(hoopGroup);

  const hoopRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.88, 0.085, 12, 32),
    makeMatte(PALETTE.hoopCoral)
  );
  hoopRing.rotation.y = Math.PI / 4; // angled beautifully for isometric jumps!
  hoopRing.castShadow = true;
  hoopGroup.add(hoopRing);

  // Cute golden star emblem at the top of the hoop
  const hoopStar = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    makeGlossy(PALETTE.crownGold)
  );
  hoopStar.position.y = 0.94;
  hoopGroup.add(hoopStar);

  // Floating white support bobbers under hoop
  let hoopCooldown = 0;

  // =========================================================
  // 5. INTERACTIVE BRASS FISH BELL & SHOWTIME SPOTLIGHT
  // =========================================================
  const bellPos = new THREE.Vector3(-2.75, 0.46, 3.35);
  const bellGroup = new THREE.Group();
  bellGroup.position.copy(bellPos);
  roomGroup.add(bellGroup);

  const bellStand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.34, 0.1, 14),
    makeMatte(PALETTE.bleacherBlue)
  );
  bellStand.position.y = 0.05;
  bellGroup.add(bellStand);

  const bellPole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 1.05, 8),
    makeMatte(PALETTE.cream)
  );
  bellPole.position.set(-0.18, 0.56, 0);
  const bellArm = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.38, 8),
    makeMatte(PALETTE.cream)
  );
  bellArm.rotation.z = Math.PI / 2;
  bellArm.position.set(0, 1.05, 0);
  bellGroup.add(bellPole, bellArm);

  const bellPivot = new THREE.Group();
  bellPivot.position.set(0.14, 1.02, 0);
  const bellDome = new THREE.Mesh(
    new THREE.ConeGeometry(0.18, 0.28, 16),
    makeGlossy(PALETTE.brass)
  );
  bellDome.position.y = -0.16;
  bellDome.castShadow = true;
  bellPivot.add(bellDome);
  bellGroup.add(bellPivot);

  let bellSwing = 0;

  // Showtime stage spotlight (lights up dramatically in Spotlight Mode!)
  const showSpot = new THREE.PointLight(0x88f0ff, 0.0, 14, 1.3);
  showSpot.position.set(1.2, 4.2, 1.4);
  roomGroup.add(showSpot);

  const podiumSpot = new THREE.PointLight(0xffe194, 0.0, 10, 1.4);
  podiumSpot.position.set(-2.9, 3.6, 0.9);
  roomGroup.add(podiumSpot);

  // =========================================================
  // 6. INTERACTIVE SHOWTIME PROPS (Show Ball, Fish Treats, Sailor Cap!)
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

  // A) SHOWTIME PERFORMANCE BALL (Rolls & floats!)
  const showBall = new THREE.Group();
  const sbCore = new THREE.Mesh(new THREE.SphereGeometry(0.35, 20, 16), makeMatte(PALETTE.stageStripe));
  sbCore.castShadow = true;
  showBall.add(sbCore);
  const sbRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.055, 8, 24), makeMatte(PALETTE.coral));
  const sbRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.345, 0.055, 8, 24), makeMatte(PALETTE.cream));
  sbRing2.rotation.y = Math.PI / 2;
  showBall.add(sbRing1, sbRing2);
  registerProp({
    id: 'showBall',
    name: 'Showtime Ball',
    mesh: showBall,
    x: 0.45,
    y: 0.82,
    z: -1.75,
    radius: 0.36,
    grabbable: false,
    rollable: true,
  });

  // B) SHINY TREAT FIBSH!
  const treatFish = new THREE.Group();
  const tfBody = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), makeMatte(PALETTE.fishBlue));
  tfBody.scale.set(1.35, 0.85, 0.7);
  tfBody.castShadow = true;
  const tfTail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 4), makeMatte(PALETTE.fishBlue));
  tfTail.rotation.z = -Math.PI / 2;
  tfTail.scale.set(1, 1, 0.35);
  tfTail.position.set(-0.32, 0, 0);
  treatFish.add(tfBody, tfTail);
  registerProp({
    id: 'treatFibsh',
    name: 'Treat Fibsh',
    mesh: treatFish,
    x: -1.85,
    y: 0.66,
    z: -1.85,
    radius: 0.3,
    grabbable: true,
    squeaky: true,
  });

  // C) WEARABLE CUTE CAPTAIN SAILOR CAP!
  const capGroup = new THREE.Group();
  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.11, 16), makeMatte(PALETTE.cream));
  capTop.position.y = 0.09;
  capTop.castShadow = true;
  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.05, 16), makeMatte(0x3a6491));
  capBand.position.y = 0.03;
  const capVisor = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.025, 12, 1, false, -0.9, 1.8), makeMatte(0x2a4563));
  capVisor.position.set(0, 0.02, 0.1);
  capGroup.add(capTop, capBand, capVisor);
  registerProp({
    id: 'sailorCap',
    name: 'Sailor Cap',
    mesh: capGroup,
    x: -3.75,
    y: 0.51,
    z: -1.95,
    radius: 0.25,
    grabbable: true,
    wearable: true,
  });

  // =========================================================
  // CROWD CHEERING, HOOP JUMP & INTERACTIONS!
  // =========================================================
  function triggerCrowdCheer(ctx, label = '★ BRAVO!! ★') {
    cheerTimer = 2.6;
    ctx.audio.playAudienceCheer();
    ctx.particles.spawnConfetti(0.5, 1.6, -2.5, 16);
    ctx.particles.spawnHearts(-2.2, 1.8, -3.5, 4);
    ctx.particles.spawnHearts(2.6, 1.8, -3.5, 4);
    ctx.showSpeechBubble(label);
  }

  function getLighting(isAlt) {
    if (isAlt) {
      // Magical Aquarium Showtime Spotlights!
      showSpot.intensity = 10.5;
      podiumSpot.intensity = 7.5;
      return {
        bg: 0x2a4258,
        sunColor: 0x99d6ff,
        sunIntensity: 0.52,
        hemiSky: 0x6ba7d4,
        hemiGround: 0x2f536b,
        hemiIntensity: 0.58,
        modeLabel: 'Showtime',
      };
    }
    showSpot.intensity = 0;
    podiumSpot.intensity = 0;
    return {
      bg: PALETTE.bgAquarium,
      sunColor: 0xfff8eb,
      sunIntensity: 1.55,
      hemiSky: 0xf0faff,
      hemiGround: 0xbcd4df,
      hemiIntensity: 0.9,
      modeLabel: 'Day Show',
    };
  }

  function findCustomInteractable(sealState) {
    const dBell = Math.hypot(sealState.x - bellPos.x, sealState.z - bellPos.z);
    if (dBell < 1.35) {
      return { type: 'bell', label: 'Press F to ring the Fish Bell!' };
    }
    return null;
  }

  function ringFishBell(ctx) {
    bellSwing = 0.75;
    ctx.audio.playStageBell();
    ctx.particles.spawnStars(bellPos.x, bellPos.y + 1.0, bellPos.z, 8);
    triggerCrowdCheer(ctx, 'DING! DING!');
    ctx.completeTodo('ringBell');
  }

  function onCustomInteract(target, ctx) {
    if (target.type === 'bell') {
      ringFishBell(ctx);
    }
  }

  function onBark(sealState, ctx) {
    const dBell = Math.hypot(sealState.x - bellPos.x, sealState.z - bellPos.z);
    if (dBell < 1.85) {
      ringFishBell(ctx);
      return;
    }
    // Barking on the stage makes the audience cheer gently!
    cheerTimer = Math.max(cheerTimer, 1.2);
  }

  function onTrickPerformed(trickName, sealState, ctx) {
    if (
      trickName === 'clap' ||
      trickName === 'bellySlap' ||
      trickName === 'spin' ||
      trickName === 'banana' ||
      trickName === 'barrelRoll'
    ) {
      triggerCrowdCheer(ctx, '★ ENCORE! ★');
      // Check if performed atop the Star Podium!
      if (
        (trickName === 'clap' || trickName === 'bellySlap') &&
        sealState.x >= -3.85 &&
        sealState.x <= -2.05 &&
        sealState.z >= -0.05 &&
        sealState.z <= 1.75 &&
        sealState.y >= 0.9
      ) {
        ctx.completeTodo('podiumShow');
      }
    }
  }

  function onPropBumped(prop, ctx) {
    if (prop.id === 'showBall') {
      ctx.completeTodo('showBall');
    }
  }

  function onPropWorn(prop, ctx) {
    if (prop.id === 'sailorCap') {
      ctx.completeTodo('sailorCap');
    }
  }

  function update(dt, time, sealState, ctx) {
    // Gentle hoop bobbing & star twinkle
    hoopGroup.position.y = hoopPos.y + Math.sin(time * 2.2) * 0.08;
    hoopStar.rotation.y = time * 2.5;
    waterSurface.position.y = 0.34 + Math.sin(time * 2.4) * 0.015;

    // Fish bell swinging
    if (Math.abs(bellSwing) > 0.002) {
      bellSwing *= Math.exp(-3.4 * dt);
      bellPivot.rotation.z = Math.sin(time * 22) * bellSwing;
    } else {
      bellPivot.rotation.z = 0;
    }

    // Audience idle bobbing + JUMPING CHEER celebration!
    if (cheerTimer > 0) cheerTimer = Math.max(0, cheerTimer - dt);
    const cheerAmt = Math.min(1, cheerTimer);
    spectators.forEach((s) => {
      const jump = cheerAmt > 0 ? Math.abs(Math.sin(time * 13 + s.phase)) * 0.24 * cheerAmt : 0;
      const idleBob = Math.sin(time * 2.4 + s.phase) * 0.025;
      s.group.position.y = s.baseY + jump + idleBob;
      s.arms.forEach(({ mesh, side }) => {
        mesh.rotation.z =
          cheerAmt > 0
            ? side * (2.5 + Math.sin(time * 18 + s.phase) * 0.35)
            : side * 0.45;
      });
    });

    // Detect jumping through the Floating Performance Hoop!
    if (hoopCooldown > 0) hoopCooldown = Math.max(0, hoopCooldown - dt);
    const distHoop = Math.hypot(
      sealState.x - hoopPos.x,
      sealState.y + 0.35 - hoopGroup.position.y,
      sealState.z - hoopPos.z
    );
    if (hoopCooldown <= 0 && distHoop < 0.92) {
      hoopCooldown = 2.0;
      ctx.particles.spawnConfetti(hoopPos.x, hoopPos.y, hoopPos.z, 22);
      ctx.particles.spawnStars(hoopPos.x, hoopPos.y, hoopPos.z, 10);
      triggerCrowdCheer(ctx, '★ 10/10 HOOP JUMP! ★');
      ctx.completeTodo('hoopJump');
    }

    if (sealState.inWater) {
      ctx.completeTodo('poolDive');
    }
  }

  return {
    id: 'aquarium',
    name: 'Aquarium Show',
    subtitle: 'It is showtime at the aquarium, and everyone came to see your tricks.',
    roomGroup,
    ROOM_HALF,
    spawn: { x: -2.4, y: 0.46, z: -1.65, yaw: 0.4 },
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
