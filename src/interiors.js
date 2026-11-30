import * as THREE from 'three';
import { PALETTE, makeClay, makeGlossy, makeRoundedBox } from './materials.js';
import { getPlasterTexture, getWoodPlankTexture } from './textures.js';
import { makeTexturedPBR } from './assets.js';
import { createCat } from './cat.js';
import { createSeal } from './seal.js';
import { SUSHI_MENU } from './economy.js';

/**
 * Builds the 5 handcrafted, walkable 3D interiors for Seal Mail:
 * 1. cottage      — Your Cozy Cottage (springy bed to sleep/next day, mirror, lamp, cozy rug)
 * 2. post_office  — Post Office Central (mail cubbies, parcel scale, Mail & Freight Board)
 * 3. sushi        — Flipper Sushi Counter (Spotted Seal Chef, cedar bar, nose-balance serving!)
 * 4. tailor       — The Button & Flipper Tailor (Tuxedo Cat, garment racks, try-on mirror!)
 * 5. island_hut   — Button Island Post Hut & Tea Room (Gray Seal Keeper, tea cushions, postcard desk!)
 *
 * Every interior keeps its exit doormat right at the front doorway (z = +3.85) so
 * entering and exiting always returns you seamlessly to the exact building doorstep outside.
 */

function createRoomShell(roomGroup, { w = 9.0, d = 8.4, h = 4.2, floorHex = '#d7ab79', wallHex = '#fff4df', trimHex = 0x7a563b, rugHex = 0xe8997e }) {
  const floorMat = makeTexturedPBR(getWoodPlankTexture(floorHex, 3, 3), { roughness: 0.85 });
  const wallMat = makeTexturedPBR(getPlasterTexture(wallHex, 2, 2), { roughness: 0.9 });
  const trimMat = makeClay(trimHex, { roughness: 0.88 });

  // Solid hardwood floor
  const floor = new THREE.Mesh(makeRoundedBox(w + 0.5, 0.4, d + 0.5, 0.06), floorMat);
  floor.position.y = -0.2;
  floor.receiveShadow = true;
  roomGroup.add(floor);

  // Back wall (-Z) and side walls (-X, +X); front (+Z) stays open for comfortable 3D camera framing!
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, h, 0.28), wallMat);
  backWall.position.set(0, h / 2, -d / 2 - 0.12);
  backWall.receiveShadow = true;
  roomGroup.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, h, d + 0.4), wallMat);
  leftWall.position.set(-w / 2 - 0.12, h / 2, 0);
  leftWall.receiveShadow = true;
  roomGroup.add(leftWall);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, h, d + 0.4), wallMat);
  rightWall.position.set(w / 2 + 0.12, h / 2, 0);
  rightWall.receiveShadow = true;
  roomGroup.add(rightWall);

  // Warm timber baseboards & wainscoting rails
  const backBase = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.32, 0.08), trimMat);
  backBase.position.set(0, 0.16, -d / 2 + 0.04);
  const leftBase = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, d + 0.2), trimMat);
  leftBase.position.set(-w / 2 + 0.04, 0.16, 0);
  const rightBase = leftBase.clone();
  rightBase.position.x = w / 2 - 0.04;
  roomGroup.add(backBase, leftBase, rightBase);

  // Sunlit window on back wall
  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.55, 0.12), makeClay(0xfffaf0));
  winFrame.position.set(0, 2.35, -d / 2 + 0.04);
  const winGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.85, 1.32),
    new THREE.MeshBasicMaterial({ color: 0xd9f2ff })
  );
  winGlass.position.set(0, 2.35, -d / 2 + 0.11);
  const vBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.4, 0.08), makeClay(0xfffaf0));
  vBar.position.set(0, 2.35, -d / 2 + 0.1);
  const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.08, 0.08), makeClay(0xfffaf0));
  hBar.position.set(0, 2.35, -d / 2 + 0.1);
  roomGroup.add(winFrame, winGlass, vBar, hBar);

  // Cozy central woven rug
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.85, 1.9, 0.035, 32), makeClay(rugHex));
  rug.position.set(0, 0.018, 0.35);
  rug.receiveShadow = true;
  roomGroup.add(rug);

  // Glowing Exit Doormat right at front threshold!
  const exitPos = new THREE.Vector3(0, 0.02, d / 2 - 0.55);
  const matMesh = new THREE.Mesh(makeRoundedBox(1.85, 0.045, 0.92, 0.03), makeClay(0xc78f5c));
  matMesh.position.copy(exitPos);
  matMesh.receiveShadow = true;
  const glowRing = new THREE.Mesh(
    new THREE.RingGeometry(0.62, 0.76, 24),
    new THREE.MeshBasicMaterial({ color: 0xffdf78, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  glowRing.rotation.x = -Math.PI / 2;
  glowRing.position.set(exitPos.x, 0.055, exitPos.z);
  roomGroup.add(matMesh, glowRing);

  // Warm overhead interior lamp light
  const lamp = new THREE.PointLight(0xffdca3, 6.0, 14, 1.4);
  lamp.position.set(0, 3.6, 0.2);
  roomGroup.add(lamp);

  return { exitPos, glowRing, lamp };
}

export function createInterior(interiorId, economy, exitDoorPos) {
  const roomGroup = new THREE.Group();
  const surfaces = [];
  const props = [];
  const waterZones = [];
  const ROOM_HALF = 4.15;

  const idleNpcInput = { moveX: 0, moveZ: 0, slide: false };
  const updaters = [];

  // =========================================================
  // 1. YOUR COZY COTTAGE (Player's Home Bedroom!)
  // =========================================================
  if (interiorId === 'cottage') {
    const { exitPos, glowRing } = createRoomShell(roomGroup, {
      floorHex: '#dbb282',
      wallHex: '#fff5e4',
      rugHex: 0xf0c1a6,
    });

    // Springy Cozy Bed (back-right) — Jump to bounce OR press F to Sleep & Advance Day!
    const bedGroup = new THREE.Group();
    bedGroup.position.set(2.35, 0, -2.2);
    const bedBase = new THREE.Mesh(makeRoundedBox(2.9, 0.36, 3.1, 0.06), makeClay(PALETTE.woodWarm));
    bedBase.position.y = 0.32;
    bedBase.castShadow = true;
    const hb = new THREE.Mesh(makeRoundedBox(2.95, 1.35, 0.16, 0.05), makeClay(PALETTE.woodWarm));
    hb.position.set(0, 0.95, -1.5);
    const mattress = new THREE.Mesh(makeRoundedBox(2.75, 0.34, 2.9, 0.11), makeClay(0xfff9ee));
    mattress.position.y = 0.62;
    const duvet = new THREE.Mesh(makeRoundedBox(2.85, 0.24, 1.95, 0.1), makeClay(PALETTE.coral));
    duvet.position.set(0, 0.72, 0.45);
    const pillow = new THREE.Mesh(makeRoundedBox(1.5, 0.26, 0.65, 0.11), makeClay(PALETTE.mustard));
    pillow.position.set(0, 0.88, -1.05);
    bedGroup.add(bedBase, hb, mattress, duvet, pillow);
    roomGroup.add(bedGroup);

    surfaces.push({
      id: 'bed',
      minX: 0.9,
      maxX: 3.85,
      minZ: -3.75,
      maxZ: -0.65,
      height: 0.82,
      walkable: true,
      bouncy: true,
    });

    // Full-Length Fur Mirror (back-left)
    const mirror = new THREE.Group();
    mirror.position.set(-2.75, 0, -3.55);
    const mf = new THREE.Mesh(makeRoundedBox(1.05, 2.25, 0.14, 0.12), makeClay(PALETTE.woodWarm));
    mf.position.y = 1.15;
    const mg = new THREE.Mesh(
      makeRoundedBox(0.86, 2.02, 0.05, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xdff3fa, roughness: 0.08, metalness: 0.3 })
    );
    mg.position.set(0, 1.15, 0.07);
    mirror.add(mf, mg);
    roomGroup.add(mirror);

    // Writing Desk with Collected Letters Journal
    const desk = new THREE.Mesh(makeRoundedBox(1.9, 0.85, 1.0, 0.05), makeClay(PALETTE.woodWarm));
    desk.position.set(-2.95, 0.42, 0.35);
    desk.castShadow = true;
    const book = new THREE.Mesh(makeRoundedBox(0.55, 0.08, 0.42, 0.02), makeClay(0x52888c));
    book.position.set(-2.95, 0.89, 0.35);
    roomGroup.add(desk, book);

    surfaces.push({
      id: 'desk',
      minX: -3.95,
      maxX: -1.95,
      minZ: -0.2,
      maxZ: 0.9,
      height: 0.9,
      walkable: false,
      bouncy: false,
    });

    return {
      id: 'interior_cottage',
      isInterior: true,
      name: 'Your Cozy Cottage',
      subtitle: 'Bounce on your bed, sleep until morning, or check your fur coat in the mirror.',
      exitDoorPos,
      roomGroup,
      ROOM_HALF,
      spawn: { x: 0, y: 0, z: 2.3, yaw: Math.PI },
      surfaces,
      waterZones,
      props,
      getLighting: () => ({
        bg: 0x3a322d,
        sunColor: 0xffeacc,
        sunIntensity: 1.05,
        hemiSky: 0xfff5e4,
        hemiGround: 0xb89678,
        hemiIntensity: 0.88,
        modeLabel: 'Cozy Home',
      }),
      findCustomInteractable(sealState) {
        if (Math.hypot(sealState.x - exitPos.x, sealState.z - exitPos.z) < 1.35) {
          return { type: 'exit_interior', label: 'Press F to step outside to Harbor Town 🚪' };
        }
        if (Math.hypot(sealState.x - 2.2, sealState.z - -1.2) < 1.8) {
          return { type: 'sleep_bed', label: 'Press F to sleep until Next Morning (crops grow!) 🌅' };
        }
        if (Math.hypot(sealState.x - -2.75, sealState.z - -3.1) < 1.6) {
          return { type: 'mirror', label: 'Press F to change fur coat in Mirror 🎨' };
        }
        if (Math.hypot(sealState.x - -2.6, sealState.z - 0.35) < 1.65) {
          return { type: 'open_journal', label: 'Press F to read Collected Letters & Mail Board 📮' };
        }
        return null;
      },
      onCustomInteract(target, ctx) {
        if (target.type === 'exit_interior') ctx.exitInterior();
        else if (target.type === 'sleep_bed') ctx.advanceNextDay();
        else if (target.type === 'mirror') ctx.cycleSealCoat();
        else if (target.type === 'open_journal') ctx.openModal('board');
      },
      update(dt, time) {
        glowRing.scale.setScalar(0.95 + Math.sin(time * 4) * 0.06);
      },
    };
  }

  // =========================================================
  // 2. POST OFFICE CENTRAL INTERIOR (Mail Cubbies & Sorting Desk!)
  // =========================================================
  if (interiorId === 'post_office') {
    const { exitPos, glowRing } = createRoomShell(roomGroup, {
      floorHex: '#c69362',
      wallHex: '#fcf0db',
      rugHex: 0x7ba3a8,
    });

    // Wall-to-wall mahogany mail cubbies behind the counter!
    const cubbyWall = new THREE.Mesh(makeRoundedBox(5.2, 2.35, 0.55, 0.04), makeClay(0x7c5338));
    cubbyWall.position.set(0, 1.25, -3.75);
    roomGroup.add(cubbyWall);

    for (let row = 0; row < 3; row++) {
      for (let col = -3; col <= 3; col++) {
        const slot = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.48, 0.1), makeClay(0x4b3120));
        slot.position.set(col * 0.68, 0.65 + row * 0.62, -3.45);
        roomGroup.add(slot);
        if ((row + col) % 2 === 0) {
          const letter = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.14), makeClay(0xfffaf0));
          letter.position.set(col * 0.68, 0.55 + row * 0.62, -3.4);
          roomGroup.add(letter);
        }
      }
    }

    // Main Sorting Counter + Brass Parcel Scale
    const counter = new THREE.Mesh(makeRoundedBox(5.4, 0.92, 1.05, 0.05), makeClay(0x9c6b44));
    counter.position.set(0, 0.46, -1.65);
    counter.castShadow = true;
    const scale = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 14), makeGlossy(PALETTE.brass));
    scale.position.set(-1.6, 1.03, -1.65);
    const parcel = new THREE.Mesh(makeRoundedBox(0.5, 0.36, 0.42, 0.03), makeClay(0xdba86e));
    parcel.position.set(1.55, 1.1, -1.65);
    roomGroup.add(counter, scale, parcel);

    // Friendly Calico Post Clerk behind the counter!
    const clerkCat = createCat('calico');
    clerkCat.root.position.set(0, 0, -2.55);
    roomGroup.add(clerkCat.root);
    updaters.push((dt, t) => clerkCat.update(dt, t, 0));

    surfaces.push({
      id: 'poCounter',
      minX: -2.8,
      maxX: 2.8,
      minZ: -2.25,
      maxZ: -1.05,
      height: 1.0,
      walkable: false,
      bouncy: false,
    });

    return {
      id: 'interior_post_office',
      isInterior: true,
      name: 'Post Office Central',
      subtitle: 'Pick up mail runs, Harbor Freight boat contracts, and read your Harbor Letters.',
      exitDoorPos,
      roomGroup,
      ROOM_HALF,
      spawn: { x: 0, y: 0, z: 2.3, yaw: Math.PI },
      surfaces,
      waterZones,
      props,
      getLighting: () => ({
        bg: 0x352d28,
        sunColor: 0xffe9c7,
        sunIntensity: 1.1,
        hemiSky: 0xfff5e4,
        hemiGround: 0xb28f72,
        hemiIntensity: 0.9,
        modeLabel: 'Post Office',
      }),
      findCustomInteractable(sealState) {
        if (Math.hypot(sealState.x - exitPos.x, sealState.z - exitPos.z) < 1.35) {
          return { type: 'exit_interior', label: 'Press F to step outside to Clock Square 🚪' };
        }
        if (Math.hypot(sealState.x - 0, sealState.z - -0.65) < 2.2) {
          return { type: 'open_board', label: 'Press F to check Mail & Freight Board 📮' };
        }
        return null;
      },
      onCustomInteract(target, ctx) {
        if (target.type === 'exit_interior') ctx.exitInterior();
        else if (target.type === 'open_board') {
          clerkCat.triggerCelebrate();
          ctx.openModal('board');
        }
      },
      update(dt, time) {
        glowRing.scale.setScalar(0.95 + Math.sin(time * 4) * 0.06);
        updaters.forEach((fn) => fn(dt, time));
      },
    };
  }

  // =========================================================
  // 3. FLIPPER SUSHI COUNTER INTERIOR (Chef + Nose-Balanced Serving!)
  // =========================================================
  if (interiorId === 'sushi') {
    const { exitPos, glowRing } = createRoomShell(roomGroup, {
      floorHex: '#d5b287',
      wallHex: '#fbf2e0',
      rugHex: 0x52888c,
    });

    // Long warm-cedar sushi bar
    const bar = new THREE.Mesh(
      makeRoundedBox(5.8, 0.85, 1.0, 0.05),
      makeTexturedPBR(getWoodPlankTexture('#cf9c68', 2, 1))
    );
    bar.position.set(0, 0.42, -1.75);
    bar.castShadow = true;
    roomGroup.add(bar);

    // Real Sculpted Spotted Seal Chef behind the sushi bar!
    const chef = createSeal(roomGroup);
    chef.applyCoat(1);
    chef.setOutfits({ hat: 'cat_ear_baker', neck: 'fish_bow_tie' });
    chef.resetToSpawn(0, 0, -2.75, 0);
    updaters.push((dt, t, sealState) => {
      chef.state.lookTarget = sealState;
      chef.updateAnimation(dt, t, idleNpcInput);
    });

    // Dining booth on the right where Miso the Tabby orders sushi!
    const boothPos = new THREE.Vector3(2.5, 0, 1.15);
    const table = new THREE.Mesh(makeRoundedBox(1.35, 0.68, 1.05, 0.05), makeClay(PALETTE.woodWarm));
    table.position.set(boothPos.x, 0.34, boothPos.z);
    roomGroup.add(table);

    const diner = createCat('tabby');
    diner.root.position.set(boothPos.x + 0.85, 0, boothPos.z);
    diner.root.rotation.y = -Math.PI / 2;
    roomGroup.add(diner.root);
    updaters.push((dt, t) => diner.update(dt, t, 0));

    surfaces.push(
      { id: 'sushiBar', minX: -2.95, maxX: 2.95, minZ: -2.3, maxZ: -1.2, height: 0.9, walkable: false, bouncy: false },
      { id: 'booth', minX: 1.75, maxX: 3.3, minZ: 0.55, maxZ: 1.75, height: 0.72, walkable: false, bouncy: false }
    );

    let activePlate = null;

    function servePlate(ctx) {
      if (!activePlate) return;
      const dish = activePlate;
      activePlate = null;
      ctx.seal.setNoseCargo(null);
      economy.addShells(dish.price);
      diner.triggerCelebrate();
      chef.startAction('clap');
      ctx.audio.playTodoChime();
      ctx.particles.spawnHearts(boothPos.x, 1.2, boothPos.z, 6);
      ctx.showSpeechBubble(`YUM! ${dish.name} +${dish.price} 🐚`, boothPos);
      ctx.completeTodo('harbor_sushi');
      const job = economy.state.activeJob;
      if (job && job.kind === 'sushi') {
        job.progress = (job.progress || 0) + 1;
        if (job.progress >= (job.targetCount || 3)) {
          const res = economy.completeActiveJob();
          if (res) {
            ctx.particles.spawnConfetti(0, 1.8, 0, 22);
            ctx.showSpeechBubble(`SUSHI SHIFT COMPLETE! +${res.pay} 🐚`);
            ctx.completeTodo('harbor_mail');
          }
        }
        economy.save();
      }
      ctx.refreshHud();
    }

    return {
      id: 'interior_sushi',
      isInterior: true,
      name: 'Flipper Sushi Counter',
      subtitle: 'Balance plates on your nose from the Spotted Seal Chef and bark (E) to serve!',
      exitDoorPos,
      roomGroup,
      ROOM_HALF,
      spawn: { x: 0, y: 0, z: 2.3, yaw: Math.PI },
      surfaces,
      waterZones,
      props,
      getLighting: () => ({
        bg: 0x2d383d,
        sunColor: 0xffe8c4,
        sunIntensity: 1.1,
        hemiSky: 0xfff5e4,
        hemiGround: 0x998672,
        hemiIntensity: 0.88,
        modeLabel: 'Sushi Bar',
      }),
      findCustomInteractable(sealState) {
        if (Math.hypot(sealState.x - exitPos.x, sealState.z - exitPos.z) < 1.35) {
          return { type: 'exit_interior', label: 'Press F to step outside to Market Street 🚪' };
        }
        if (activePlate && Math.hypot(sealState.x - boothPos.x, sealState.z - boothPos.z) < 2.1) {
          return { type: 'serve', label: `Press F or Bark (E) to serve ${activePlate.name}! 🍣` };
        }
        if (!activePlate && Math.hypot(sealState.x - 0, sealState.z - -0.75) < 2.0) {
          return { type: 'pickup_plate', label: 'Press F to balance a fresh sushi plate on your nose 🍣' };
        }
        return null;
      },
      onCustomInteract(target, ctx) {
        if (target.type === 'exit_interior') {
          activePlate = null;
          ctx.seal.setNoseCargo(null);
          ctx.exitInterior();
        } else if (target.type === 'pickup_plate') {
          activePlate = SUSHI_MENU[Math.floor(Math.random() * SUSHI_MENU.length)];
          ctx.seal.setNoseCargo({ kind: 'sushi', color: activePlate.color });
          chef.startAction('clap');
          ctx.audio.playMischiefPlink();
          ctx.showSpeechBubble(`BALANCING ${activePlate.name.toUpperCase()}!`);
        } else if (target.type === 'serve') {
          servePlate(ctx);
        }
      },
      onBark(sealState, ctx) {
        if (activePlate && Math.hypot(sealState.x - boothPos.x, sealState.z - boothPos.z) < 2.4) {
          servePlate(ctx);
        }
      },
      update(dt, time, sealState) {
        glowRing.scale.setScalar(0.95 + Math.sin(time * 4) * 0.06);
        updaters.forEach((fn) => fn(dt, time, sealState));
      },
    };
  }

  // =========================================================
  // 4. BUTTON & FLIPPER TAILOR INTERIOR (Try-On Mirror & Racks!)
  // =========================================================
  if (interiorId === 'tailor') {
    const { exitPos, glowRing } = createRoomShell(roomGroup, {
      floorHex: '#e2c59d',
      wallHex: '#fef2ea',
      rugHex: 0xa2c2a8,
    });

    // Garment rack & folded colorful fabric shelves!
    const rackBar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 8), makeGlossy(PALETTE.brass));
    rackBar.rotation.z = Math.PI / 2;
    rackBar.position.set(-2.3, 1.6, -2.5);
    roomGroup.add(rackBar);
    const garmentCols = [0xe87b64, 0x7cb6d9, 0xf2c96b, 0x8fb398, 0xc8bad8];
    garmentCols.forEach((col, i) => {
      const coat = new THREE.Mesh(makeRoundedBox(0.36, 0.85, 0.16, 0.04), makeClay(col));
      coat.position.set(-3.2 + i * 0.45, 1.1, -2.5);
      coat.castShadow = true;
      roomGroup.add(coat);
    });

    // Ornate Full-Length Try-On Mirror (right side)
    const mirror = new THREE.Group();
    mirror.position.set(2.7, 0, -2.6);
    mirror.rotation.y = -0.35;
    const mf = new THREE.Mesh(makeRoundedBox(1.25, 2.45, 0.16, 0.14), makeGlossy(PALETTE.brass));
    mf.position.y = 1.25;
    const mg = new THREE.Mesh(
      makeRoundedBox(1.02, 2.2, 0.06, 0.1),
      new THREE.MeshStandardMaterial({ color: 0xe3f6fc, roughness: 0.06, metalness: 0.35 })
    );
    mg.position.set(0, 1.25, 0.08);
    mirror.add(mf, mg);
    roomGroup.add(mirror);

    // Tuxedo Cat Tailor at measuring table
    const tCat = createCat('tuxedo');
    tCat.root.position.set(0, 0, -2.4);
    roomGroup.add(tCat.root);
    updaters.push((dt, t) => tCat.update(dt, t, 0));

    return {
      id: 'interior_tailor',
      isInterior: true,
      name: 'The Button & Flipper Tailor',
      subtitle: 'Try on sunglasses, sailor caps, sun hats, and scarves at the full-length mirror!',
      exitDoorPos,
      roomGroup,
      ROOM_HALF,
      spawn: { x: 0, y: 0, z: 2.3, yaw: Math.PI },
      surfaces,
      waterZones,
      props,
      getLighting: () => ({
        bg: 0x3b3135,
        sunColor: 0xfff0dc,
        sunIntensity: 1.15,
        hemiSky: 0xfff7ee,
        hemiGround: 0xc2a896,
        hemiIntensity: 0.92,
        modeLabel: 'Tailor Shop',
      }),
      findCustomInteractable(sealState) {
        if (Math.hypot(sealState.x - exitPos.x, sealState.z - exitPos.z) < 1.35) {
          return { type: 'exit_interior', label: 'Press F to step outside to Market Street 🚪' };
        }
        if (Math.hypot(sealState.x - 0, sealState.z - -1.4) < 3.4) {
          return { type: 'open_tailor', label: 'Press F to try on & buy Tailor outfits 👒' };
        }
        return null;
      },
      onCustomInteract(target, ctx) {
        if (target.type === 'exit_interior') ctx.exitInterior();
        else if (target.type === 'open_tailor') {
          tCat.triggerCelebrate();
          ctx.openModal('tailor');
        }
      },
      update(dt, time) {
        glowRing.scale.setScalar(0.95 + Math.sin(time * 4) * 0.06);
        updaters.forEach((fn) => fn(dt, time));
      },
    };
  }

  // =========================================================
  // 5. BUTTON ISLAND POST HUT & TEA ROOM INTERIOR!
  // =========================================================
  const { exitPos, glowRing } = createRoomShell(roomGroup, {
    floorHex: '#c89b6e',
    wallHex: '#f6ebd7',
    rugHex: 0xd9a87e,
  });

  // Low island tea table with steaming teapot & two floor cushions!
  const teaTable = new THREE.Mesh(makeRoundedBox(1.85, 0.36, 1.25, 0.05), makeClay(0x8a5d3b));
  teaTable.position.set(0, 0.18, -0.95);
  const teapot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), makeGlossy(0x63988e));
  teapot.position.set(0, 0.48, -0.95);
  roomGroup.add(teaTable, teapot);

  for (const cx of [-1.25, 1.25]) {
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.12, 18), makeClay(PALETTE.coral));
    cushion.position.set(cx, 0.06, -0.95);
    roomGroup.add(cushion);
  }

  // Gray Seal Keeper relaxing inside Button Island Tea Room!
  const keeper = createSeal(roomGroup);
  keeper.applyCoat(1);
  keeper.setOutfits({ hat: 'tin_bell_sailor', neck: 'hot_cocoa_scarf' });
  keeper.resetToSpawn(0, 0, -2.35, 0);
  updaters.push((dt, t, sealState) => {
    keeper.state.lookTarget = sealState;
    keeper.updateAnimation(dt, t, idleNpcInput);
  });

  return {
    id: 'interior_island_hut',
    isInterior: true,
    name: 'Button Island Tea Room',
    subtitle: 'Share toasted rice tea and stamp postcards with the Gray Seal Keeper.',
    exitDoorPos,
    roomGroup,
    ROOM_HALF,
    spawn: { x: 0, y: 0, z: 2.3, yaw: Math.PI },
    surfaces,
    waterZones,
    props,
    getLighting: () => ({
      bg: 0x263445,
      sunColor: 0xffd79e,
      sunIntensity: 0.95,
      hemiSky: 0xffeacc,
      hemiGround: 0x8f745c,
      hemiIntensity: 0.82,
      modeLabel: 'Tea Room',
    }),
    findCustomInteractable(sealState) {
      if (Math.hypot(sealState.x - exitPos.x, sealState.z - exitPos.z) < 1.35) {
        return { type: 'exit_interior', label: 'Press F to step outside to Button Island 🚪' };
      }
      if (Math.hypot(sealState.x - 0, sealState.z - -1.1) < 2.3) {
        return { type: 'tea_chat', label: 'Press F to share Toasted Rice Tea with Keeper 🍵' };
      }
      return null;
    },
    onCustomInteract(target, ctx) {
      if (target.type === 'exit_interior') ctx.exitInterior();
      else if (target.type === 'tea_chat') {
        keeper.startAction('clap');
        ctx.audio.playTodoChime();
        ctx.particles.spawnHearts(0, 1.1, -1.8, 6);
        ctx.showSpeechBubble('THE HARBOR LIGHTS LOOK LOVELY TONIGHT! 🍵');
        ctx.completeTodo('harbor_island');
      }
    },
    update(dt, time, sealState) {
      glowRing.scale.setScalar(0.95 + Math.sin(time * 4) * 0.06);
      updaters.forEach((fn) => fn(dt, time, sealState));
    },
  };
}
