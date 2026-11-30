import './style.css';
import {
  ArcRotateCamera,
  Color3,
  DefaultRenderingPipeline,
  DirectionalLight,
  Engine,
  HavokPlugin,
  HemisphericLight,
  Matrix,
  Scene,
  ShadowGenerator,
  Vector3,
  Viewport,
} from '@babylonjs/core';
import HavokPhysics from '@babylonjs/havok';
import { EconomyManager } from './systems/economy.ts';
import { Soundscape } from './systems/audio.ts';
import { TimeOfDaySystem } from './systems/timeOfDay.ts';
import { HarborWorld, DoorPortal } from './world/harborWorld.ts';
import { buildDetailedInterior, InteriorInstance, VENUE_MENUS } from './world/interiors.ts';
import { getDistrictName, getSurfaceType, getTerrainHeight, getTerrainNormal, WORLD_HALF } from './world/terrain.ts';
import { SKI_COURSE_TOTAL_LENGTH, SKI_COURSE_WAYPOINTS } from './world/skiCourseData.ts';
import { SealEntity } from './entities/seal.ts';
import { CatEntity } from './entities/cat.ts';
import { SealMailUI } from './ui/ui.ts';

interface CutsceneShot {
  dur: number;
  fromAlpha: number;
  toAlpha: number;
  fromBeta: number;
  toBeta: number;
  fromRad: number;
  toRad: number;
  fromTarget: Vector3;
  toTarget: Vector3;
  speaker: string;
  badge: string;
  text: string;
}

const INTRO_SHOTS: CutsceneShot[] = [
  {
    dur: 5.5,
    fromAlpha: -2.0,
    toAlpha: -1.15,
    fromBeta: 1.05,
    toBeta: 1.02,
    fromRad: 118,
    toRad: 92,
    fromTarget: new Vector3(4, 12, 8),
    toTarget: new Vector3(36, 18, 36),
    speaker: 'Harbor Town',
    badge: '📖',
    text: 'Harbor Town has been quiet since the old mailbag sank out in Kelp Bay—from Grand Clock Square to towering Snow Peak...',
  },
  {
    dur: 5.5,
    fromAlpha: -1.1,
    toAlpha: -1.6,
    fromBeta: 1.12,
    toBeta: 1.14,
    fromRad: 52,
    toRad: 36,
    fromTarget: new Vector3(22, 5, -78),
    toTarget: new Vector3(4, 4, -32),
    speaker: 'Harbor Town',
    badge: '🦭',
    text: 'Until one bright morning, a round young seal surfaced with nine undelivered letters still dry inside!',
  },
  {
    dur: 5.5,
    fromAlpha: -2.1,
    toAlpha: -1.3,
    fromBeta: 1.14,
    toBeta: 1.08,
    fromRad: 26,
    toRad: 18,
    fromTarget: new Vector3(0, 6.2, -4),
    toTarget: new Vector3(0, 6.5, 8),
    speaker: 'Button the Calico',
    badge: '🐱',
    text: '"You rescued the sunken mailbag! Step into any open door, ski Snow Peak, cross the canal bridge, ride the Bell Loop train, sail the Puddle Post—or press P to play 2P split-screen together!"',
  },
];

async function boot(): Promise<void> {
  const canvas = document.getElementById('render-canvas') as HTMLCanvasElement;
  const engine = new Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
  const scene = new Scene(engine);

  // =========================================================
  // 1. REAL HAVOK WASM PHYSICS ENGINE!
  // =========================================================
  const havokInstance = await HavokPhysics();
  const havokPlugin = new HavokPlugin(true, havokInstance);
  scene.enablePhysics(new Vector3(0, -18, 0), havokPlugin);

  // =========================================================
  // 2. SUNLIGHT, HEMISPHERE LIGHT, SHADOWS & AUTOMATIC DAY/NIGHT CYCLE
  // =========================================================
  const hemiLight = new HemisphericLight('hemi', new Vector3(0, 1, 0), scene);
  const sunLight = new DirectionalLight('sun', new Vector3(-0.4, -0.85, -0.35).normalize(), scene);
  sunLight.position = new Vector3(70, 130, 70);
  sunLight.shadowMinZ = 1;
  sunLight.shadowMaxZ = 340;
  sunLight.shadowOrthoScale = 0.28;

  const shadowGen = new ShadowGenerator(2048, sunLight);
  shadowGen.usePercentageCloserFiltering = true;
  shadowGen.filteringQuality = ShadowGenerator.QUALITY_MEDIUM;
  shadowGen.bias = 0.0006;
  shadowGen.normalBias = 0.025;

  const economy = new EconomyManager();
  const audio = new Soundscape();

  const tod = new TimeOfDaySystem(scene, sunLight, hemiLight, () => {
    const res = economy.advanceDay();
    harbor.refreshFarmVisuals();
    showSpeech(`MORNING DAY ${res.day} (${res.season})!`);
  });

  // =========================================================
  // 3. BUILD 380x380 GRAND HARBOR TOWN + P1 SEAL + P2 PLAYABLE CALICO CAT!
  // =========================================================
  const harbor = new HarborWorld(scene, economy, tod, shadowGen);

  const seal = new SealEntity(scene, shadowGen);
  seal.setOutfits(economy.state.equipped);
  seal.x = 0;
  seal.z = -1.8;
  seal.y = getTerrainHeight(0, -1.8);

  const cat = new CatEntity(scene, 'calico', shadowGen);
  cat.x = -2.6;
  cat.z = -1.8;
  cat.y = getTerrainHeight(-2.6, -1.8);

  // =========================================================
  // 4. DUAL-VIEWPORT CAMERAS (Native Free 3D Orbit + Split-Screen Co-Op!)
  // =========================================================
  const camP1 = new ArcRotateCamera('cam_p1', -Math.PI / 2, 1.08, 15.2, new Vector3(0, seal.y + 1.0, -1.8), scene);
  camP1.lowerBetaLimit = 0.22;
  camP1.upperBetaLimit = 1.44;
  camP1.lowerRadiusLimit = 4.5;
  camP1.upperRadiusLimit = 150;
  camP1.maxZ = 900;
  camP1.wheelDeltaPercentage = 0.03;
  camP1.inertia = 0.82;
  camP1.panningSensibility = 0; // Keep drag dedicated to smooth 360° orbit!
  camP1.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');
  camP1.attachControl(canvas, true);

  const camP2 = new ArcRotateCamera('cam_p2', -Math.PI / 2, 1.06, 14.5, new Vector3(-2.6, cat.y + 1.0, -4), scene);
  camP2.lowerBetaLimit = 0.22;
  camP2.upperBetaLimit = 1.44;
  camP2.lowerRadiusLimit = 4.5;
  camP2.upperRadiusLimit = 64;
  camP2.maxZ = 900;
  camP2.inertia = 0.82;
  camP2.panningSensibility = 0;
  camP2.inputs.removeByType('ArcRotateCameraKeyboardMoveInput');

  // Cozy Storybook Post-Processing Pipeline (FXAA + subtle sunlit bloom + warm contrast!)
  const pipeline = new DefaultRenderingPipeline('storybook_pipeline', true, scene, [camP1, camP2]);
  pipeline.fxaaEnabled = true;
  pipeline.bloomEnabled = true;
  pipeline.bloomThreshold = 0.94;
  pipeline.bloomWeight = 0.14;
  pipeline.bloomKernel = 40;
  pipeline.imageProcessingEnabled = true;
  pipeline.imageProcessing.contrast = 1.07;
  pipeline.imageProcessing.exposure = 1.02;

  let splitScreen = false;
  const splitDivider = document.getElementById('split-divider')!;
  const btnSplit = document.getElementById('btn-split')!;

  function applyCameraViewports(): void {
    if (splitScreen && !activeInterior && appMode === 'play') {
      camP1.viewport = new Viewport(0, 0, 0.5, 1);
      camP2.viewport = new Viewport(0.5, 0, 0.5, 1);
      scene.activeCameras = [camP1, camP2];
      splitDivider.classList.remove('hidden');
      btnSplit.classList.add('active');
    } else {
      camP1.viewport = new Viewport(0, 0, 1, 1);
      scene.activeCameras = [camP1];
      splitDivider.classList.add('hidden');
      btnSplit.classList.remove('active');
    }
  }

  // =========================================================
  // 5. SEAMLESS EXACT-FOOTPRINT DOLLHOUSE CUTAWAY INTERIORS (INSTANT CAMERA CUT-IN, ZERO FADE!)
  // =========================================================
  let activeInterior: InteriorInstance | null = null;
  let carriedSushiColor: string | null = null;
  let savedOutdoorCam = { alpha: -Math.PI / 2, beta: 1.06, radius: 14.2 };

  function enterBuilding(door: DoorPortal): void {
    if (activeInterior) exitBuilding();
    harbor.boat.piloted = false;
    harbor.train.riding = false;
    harbor.skiLift.riding = false;
    skiRun.active = false;

    savedOutdoorCam = { alpha: camP1.alpha, beta: camP1.beta, radius: camP1.radius };
    // Hide ONLY this building's exterior roof/shell — Harbor Town stays 100% live around the cutaway!
    door.exteriorNode?.setEnabled(false);

    activeInterior = buildDetailedInterior(scene, door, economy, shadowGen);
    const sp = activeInterior.getSpawnWorldPos();
    seal.x = sp.x;
    seal.y = sp.y;
    seal.z = sp.z;
    seal.vx = 0;
    seal.vz = 0;
    seal.vy = 0;
    seal.yaw = door.bldgRotY;
    seal.inWater = false;
    seal.grounded = true;

    // Instant crisp camera cut-in framing the exact house footprint & angle (NO black fade!)
    camP1.alpha = -door.bldgRotY - Math.PI / 2;
    camP1.beta = 0.94;
    camP1.radius = Math.max(9.8, Math.max(door.width, door.depth) * 1.15);
    camP1.target.set(door.bldgX, activeInterior.floorY + 1.1, door.bldgZ);
    applyCameraViewports();
    audio.playPlink();
    audio.setMusicMode('interior');
    showSpeech(`WELCOME TO ${door.name.toUpperCase()}!`);
  }

  function exitBuilding(): void {
    if (!activeInterior) return;
    const door = activeInterior.exitDoor;
    activeInterior.dispose();
    activeInterior = null;
    carriedSushiColor = null;
    seal.setNoseCargo(null);

    // Instant crisp cut-out: snap roof back on & step Seal right onto the front porch!
    door.exteriorNode?.setEnabled(true);
    seal.x = door.x;
    seal.z = door.z;
    seal.y = getTerrainHeight(seal.x, seal.z) + 0.08;
    seal.yaw = door.exitYaw;

    camP1.alpha = savedOutdoorCam.alpha;
    camP1.beta = savedOutdoorCam.beta;
    camP1.radius = savedOutdoorCam.radius;
    camP1.target.set(seal.x, seal.y + 0.9, seal.z);
    applyCameraViewports();
    audio.playPlink();
    audio.setMusicMode('town');
  }

  // =========================================================
  // 6. SPEECH BUBBLES, MINIMAL UI & CUTSCENE DIRECTOR
  // =========================================================
  const speechLayer = document.getElementById('speech-layer')!;

  function showSpeech(text: string, worldPos?: Vector3): void {
    const pos = worldPos ? worldPos.clone() : seal.getHeadWorldPos();
    pos.y += 0.65;
    const vw = splitScreen && !activeInterior ? engine.getRenderWidth() * 0.5 : engine.getRenderWidth();
    const vh = engine.getRenderHeight();
    const proj = Vector3.Project(
      pos,
      Matrix.Identity(),
      scene.getTransformMatrix(),
      new Viewport(0, 0, vw, vh)
    );
    if (proj.z < 0 || proj.z > 1) return;
    const b = document.createElement('div');
    b.className = 'speech-bubble';
    b.textContent = text;
    b.style.left = `${(proj.x / engine.getRenderWidth()) * window.innerWidth}px`;
    b.style.top = `${(proj.y / vh) * window.innerHeight}px`;
    speechLayer.appendChild(b);
    setTimeout(() => b.remove(), 1150);
  }

  const ui = new SealMailUI(economy, {
    onSelectLetter: (id) => {
      const l = economy.selectStoryLetter(id);
      if (l) {
        audio.playBell();
        showSpeech(`TRACKING LETTER #${l.num}!`);
      }
    },
    onAcceptJob: (uid) => {
      const j = economy.acceptJob(uid);
      if (j) {
        audio.playBell();
        showSpeech(`ACCEPTED: ${j.badge.toUpperCase()}!`);
      }
    },
    onAbandonJob: () => {
      economy.abandonJob();
      seal.setNoseCargo(null);
      harbor.boat.setCargoCount(0);
    },
    onRefreshBoard: () => {
      economy.rollBoard(true);
      audio.playPlink();
    },
    onBuyOutfit: (id) => {
      const res = economy.buyOrEquipOutfit(id);
      if (res.ok) {
        seal.setOutfits(economy.state.equipped);
        audio.playChime();
        showSpeech(res.purchased ? `BOUGHT ${res.name?.toUpperCase()}!` : `${res.name}!`);
      }
    },
    onBuildProject: (id) => {
      const res = economy.buildProject(id);
      if (res.ok) {
        harbor.refreshProjectVisuals();
        harbor.refreshFarmVisuals();
        audio.playChime();
        showSpeech(`BUILT ${res.name?.toUpperCase()}!`);
      }
    },
    onStartLease: (id) => {
      const res = economy.startPosterLease(id);
      if (res.ok) {
        audio.playBell();
        showSpeech('POSTER LEASED!');
      }
    },
    onSetSeason: (idx) => {
      const s = economy.setSeason(idx);
      audio.playPlink();
      showSpeech(`SEASON: ${s.toUpperCase()}!`);
    },
    onSetWeather: (w) => {
      economy.setWeather(w);
      audio.playPlink();
      showSpeech(`WEATHER: ${w.toUpperCase()}!`);
    },
    onOrderMeal: (item) => {
      const res = economy.orderMeal(item);
      if (res.ok) {
        audio.playChime();
        seal.startAction('clap');
        showSpeech(`YUM! ${item.name.toUpperCase()}!`);
      }
    },
    onAdvanceDay: () => {
      const res = economy.advanceDay();
      tod.setToMorning();
      harbor.refreshFarmVisuals();
      audio.playChime();
      const extra = res.marketBonus + res.leasePayout;
      showSpeech(`DAY ${res.day} (${res.season})!${res.grewCount ? ` ${res.grewCount} crops ripe!` : ''}${extra ? ` +${extra} 🐚` : ''}`);
    },
  });

  // Title Screen & Cutscene State Machine
  let appMode: 'title' | 'cutscene' | 'play' = 'title';
  let shotIdx = 0;
  let shotTime = 0;

  const titleScreen = document.getElementById('title-screen')!;
  const hudEl = document.getElementById('gameplay-hud')!;
  const lbTop = document.getElementById('letterbox-top')!;
  const lbBot = document.getElementById('letterbox-bottom')!;
  const dlgEl = document.getElementById('cutscene-dialogue')!;
  const dlgSpeaker = document.getElementById('cutscene-speaker')!;
  const dlgBadge = document.getElementById('cutscene-badge')!;
  const dlgText = document.getElementById('cutscene-text')!;
  const dlgNext = document.getElementById('btn-cutscene-next')!;

  function applyCutsceneUI(): void {
    const s = INTRO_SHOTS[shotIdx];
    if (!s) return;
    dlgSpeaker.textContent = s.speaker;
    dlgBadge.textContent = s.badge;
    dlgText.textContent = s.text;
    dlgNext.textContent = shotIdx < INTRO_SHOTS.length - 1 ? 'Next ▸' : 'Start Playing 🦭';
  }

  function startGameplay(): void {
    appMode = 'play';
    titleScreen.classList.add('hidden');
    lbTop.classList.remove('visible');
    lbBot.classList.remove('visible');
    dlgEl.classList.add('hidden');
    hudEl.classList.remove('hidden');
    camP1.radius = 14.2;
    camP1.beta = 1.06;
    camP1.alpha = -Math.PI / 2;
    camP1.target.set(seal.x, seal.y + 0.9, seal.z);
    applyCameraViewports();
  }

  function startIntro(): void {
    appMode = 'cutscene';
    shotIdx = 0;
    shotTime = 0;
    titleScreen.classList.add('hidden');
    hudEl.classList.add('hidden');
    lbTop.classList.add('visible');
    lbBot.classList.add('visible');
    dlgEl.classList.remove('hidden');
    applyCutsceneUI();
  }

  document.getElementById('btn-play-intro')!.addEventListener('click', () => {
    audio.unlock();
    startIntro();
  });
  document.getElementById('btn-play-direct')!.addEventListener('click', () => {
    audio.unlock();
    startGameplay();
  });
  dlgNext.addEventListener('click', () => {
    audio.playPlink();
    shotIdx++;
    shotTime = 0;
    if (shotIdx >= INTRO_SHOTS.length) startGameplay();
    else applyCutsceneUI();
  });
  document.getElementById('btn-cutscene-skip')!.addEventListener('click', () => startGameplay());

  // Minimal Top-Right Icon Buttons
  document.getElementById('btn-letters')!.addEventListener('click', () => ui.openModal('letters'));
  document.getElementById('btn-tailor')!.addEventListener('click', () => ui.openModal('tailor'));
  document.getElementById('btn-townhall')!.addEventListener('click', () => ui.openModal('townhall'));
  btnSplit.addEventListener('click', () => {
    splitScreen = !splitScreen;
    applyCameraViewports();
    audio.playBell();
    showSpeech(splitScreen ? '2P SPLIT-SCREEN CO-OP ON! 🦭🐱' : 'SOLO COMPANION MODE');
  });
  document.getElementById('btn-coat')!.addEventListener('click', () => {
    const c = seal.cycleCoat();
    audio.playPlink();
    showSpeech(`${c.name.toUpperCase()}!`);
  });
  document.getElementById('btn-map')!.addEventListener('click', () => {
    document.getElementById('minimap-wrap')!.classList.toggle('hidden');
  });
  const btnAudio = document.getElementById('btn-audio')!;
  btnAudio.addEventListener('click', () => {
    const m = audio.toggleMute();
    btnAudio.textContent = m ? '🔇' : '🔊';
  });

  // =========================================================
  // 7. CONTEXTUAL INTERACTION SYSTEM (Doors, Letters, Boat, Train, Ski Lift, Farm!)
  // =========================================================
  function findP1Interactable(): { type: string; label: string; payload?: unknown } | null {
    if (activeInterior) {
      return activeInterior.findInteractable(seal.x, seal.z);
    }

    // Piloting Puddle Post Boat?
    if (harbor.boat.piloted) {
      const job = economy.state.activeJob;
      if (job && job.kind === 'freight') {
        const lk = harbor.landmarks[job.phase === 'pickup' ? job.pickup : job.dropoff];
        if (lk && Math.hypot(harbor.boat.x - lk.x, harbor.boat.z - lk.z) < 9.5) {
          return {
            type: 'freight_dock',
            label: job.phase === 'pickup' ? `[F] Load ${job.cargo} onto Puddle Post` : `[F] Deliver ${job.cargo} (+${job.reward} 🐚)`,
          };
        }
      }
      return { type: 'leave_boat', label: 'Steering Puddle Post ⛵ — WASD Sail · E Bell · F Hop Off' };
    }

    // Riding Bell Loop Train?
    if (harbor.train.riding) {
      return { type: 'leave_train', label: 'Riding Bell Loop Train 🚂 — E Whistle · F Hop Off at Ground' };
    }

    // Story Letter Delivery Check!
    const activeLtr = economy.getActiveStoryLetter();
    if (activeLtr) {
      const lk = harbor.landmarks[activeLtr.locationKey];
      if (lk && Math.hypot(seal.x - lk.x, seal.z - lk.z) < 6.5) {
        return {
          type: 'deliver_story_letter',
          payload: activeLtr.id,
          label: `[F] Deliver ${activeLtr.title} to ${activeLtr.recipient} (+${activeLtr.reward} 🐚) ✉️`,
        };
      }
    }

    // Active Mail / Farm Board Job Check!
    const job = economy.state.activeJob;
    if (job && (job.kind === 'mail' || (job.kind === 'farm' && job.phase === 'dropoff'))) {
      const lk = harbor.landmarks[job.phase === 'pickup' ? job.pickup : job.dropoff];
      if (lk && Math.hypot(seal.x - lk.x, seal.z - lk.z) < 5.5) {
        return {
          type: 'board_job_step',
          label: job.phase === 'pickup' ? `[F] Pick up ${job.cargo}` : `[F] Deliver ${job.cargo} (+${job.reward} 🐚)`,
        };
      }
    }

    // Board Puddle Post Boat!
    if (Math.hypot(seal.x - harbor.boat.x, seal.z - harbor.boat.z) < 5.2) {
      return { type: 'board_boat', label: '[F] Board & Steer Puddle Post 3-Slot Cargo Boat ⛵' };
    }

    // Board Bell Loop Train!
    if (Math.hypot(seal.x - harbor.train.leadPos.x, seal.z - harbor.train.leadPos.z) < 6.5) {
      return { type: 'board_train', label: '[F] Hop Aboard the Bell Loop Local Train 🚂' };
    }

    // Ski-Lift Boarding Station at base of Snow Peak -> REAL Animated Chairlift Ride to +106m Summit!
    if (!harbor.skiLift.riding && Math.hypot(seal.x - harbor.skiLiftBase.x, seal.z - harbor.skiLiftBase.z) < 9.0) {
      return { type: 'ski_lift', label: '[F] Board Animated Alpine Chairlift to +106m Summit! 🚠⛷️' };
    }

    // Town Hall Outdoor Desk!
    const th = harbor.landmarks.town_hall;
    if (Math.hypot(seal.x - th.x, seal.z - th.z) < 4.2) {
      return { type: 'open_townhall', label: '[F] Open Town Hall (Weather, Seasons, Projects & Posters) 🏛️' };
    }

    // Walk into ANY of the 6 Open Building Doors!
    for (const d of harbor.doorways) {
      if (Math.hypot(seal.x - d.x, seal.z - d.z) < 2.8) {
        return { type: 'enter_door', payload: d, label: `[F] Enter ${d.name} 🚪` };
      }
    }

    // 6 Interactive Cottage Lane Farm Beds!
    for (const fb of harbor.farmBedPositions) {
      if (Math.hypot(seal.x - fb.x, seal.z - fb.z) < 2.1) {
        const bed = economy.state.farmBeds[fb.idx];
        const verb =
          bed.stage === 0
            ? 'Plant Seeds'
            : bed.stage === 1 && !bed.watered
              ? 'Flipper-Water Sprout'
              : bed.stage === 2
                ? 'Harvest Ripe Crop (+🐚)'
                : 'Growing — Sleep in Cottage Bed to ripen!';
        return { type: 'farm_bed', payload: fb.idx, label: `[F] ${verb} 🌱` };
      }
    }

    return null;
  }

  function triggerP1Interact(): void {
    const near = findP1Interactable();
    if (!near) {
      seal.startAction('boop');
      audio.playPlink();
      return;
    }

    switch (near.type) {
      case 'enter_door':
        enterBuilding(near.payload as DoorPortal);
        break;
      case 'exit_interior':
        exitBuilding();
        break;
      case 'sleep_bed': {
        const res = economy.advanceDay();
        tod.setToMorning();
        harbor.refreshFarmVisuals();
        audio.playChime();
        showSpeech(`SLEPT UNTIL DAY ${res.day}! ${res.grewCount} CROPS RIPE! 🌅`);
        break;
      }
      case 'cycle_coat': {
        const c = seal.cycleCoat();
        audio.playPlink();
        showSpeech(`${c.name.toUpperCase()}!`);
        break;
      }
      case 'open_board':
        ui.openModal('letters');
        break;
      case 'open_tailor':
        ui.openModal('tailor');
        break;
      case 'open_townhall':
        ui.openModal('townhall');
        break;
      case 'open_menu_noodle':
        ui.openModal('menu', 'noodle_house');
        break;
      case 'open_menu_island':
        ui.openModal('menu', 'island_hut');
        break;
      case 'sushi_counter_menu': {
        if (!carriedSushiColor) {
          const dish = VENUE_MENUS.sushi.items[Math.floor(Math.random() * VENUE_MENUS.sushi.items.length)];
          carriedSushiColor = dish.color;
          seal.setNoseCargo('sushi', dish.color);
          audio.playPlink();
          showSpeech(`BALANCING ${dish.name.toUpperCase()}!`);
        } else {
          ui.openModal('menu', 'sushi');
        }
        break;
      }
      case 'serve_sushi_booth': {
        if (!carriedSushiColor) {
          ui.openModal('menu', 'sushi');
          return;
        }
        carriedSushiColor = null;
        seal.setNoseCargo(null);
        economy.addShells(22);
        audio.playChime();
        showSpeech('YUM!! +22 🐚');
        const job = economy.state.activeJob;
        if (job && job.kind === 'sushi') {
          job.progress++;
          if (job.progress >= (job.targetCount ?? 3)) {
            const r = economy.completeActiveJob();
            if (r) showSpeech(`SUSHI SHIFT COMPLETE! +${r.pay} 🐚`);
          }
          economy.save();
        }
        break;
      }
      case 'board_boat':
        harbor.boat.piloted = true;
        audio.playBell();
        showSpeech('ALL ABOARD PUDDLE POST! ⛵');
        break;
      case 'leave_boat':
        harbor.boat.piloted = false;
        seal.x = harbor.boat.x;
        seal.z = harbor.boat.z + 2.5;
        seal.y = Math.max(0.4, getTerrainHeight(seal.x, seal.z) + 0.3);
        audio.playSplash(false);
        break;
      case 'board_train':
        harbor.train.riding = true;
        audio.playBell();
        showSpeech('CHOO CHOO! BELL LOOP RAILWAY 🚂');
        break;
      case 'leave_train':
        harbor.train.riding = false;
        seal.x = harbor.train.leadPos.x;
        seal.z = harbor.train.leadPos.z - 2.6;
        seal.y = getTerrainHeight(seal.x, seal.z) + 0.4;
        audio.playJump(false);
        break;
      case 'ski_lift':
        harbor.skiLift.riding = true;
        harbor.skiLift.riderT = 0.02;
        skiRun.active = false;
        audio.playBell();
        showSpeech('RIDING ALPINE CHAIRLIFT TO +106m SUMMIT! ([Space] Skip) 🚠');
        break;
      case 'deliver_story_letter': {
        const res = economy.completeStoryLetter(near.payload as string);
        if (res) {
          audio.playChime();
          cat.triggerCelebrate();
          seal.startAction('clap');
          showSpeech(`${res.letter.title.toUpperCase()} DELIVERED! +${res.pay} 🐚`);
        }
        break;
      }
      case 'freight_dock': {
        const job = economy.state.activeJob;
        if (!job) break;
        if (job.phase === 'pickup') {
          job.phase = 'dropoff';
          harbor.boat.setCargoCount(job.slots ?? 2);
          economy.save();
          audio.playBell();
          showSpeech(`LOADED ${job.cargo}!`);
        } else {
          const res = economy.completeActiveJob();
          harbor.boat.setCargoCount(0);
          if (res) {
            audio.playChime();
            showSpeech(`FREIGHT DELIVERED! +${res.pay} 🐚`);
          }
        }
        break;
      }
      case 'board_job_step': {
        const job = economy.state.activeJob;
        if (!job) break;
        if (job.phase === 'pickup') {
          job.phase = 'dropoff';
          seal.setNoseCargo('mail');
          economy.save();
          audio.playPlink();
          showSpeech(`GOT ${job.cargo}!`);
        } else {
          const res = economy.completeActiveJob();
          seal.setNoseCargo(null);
          if (res) {
            audio.playChime();
            showSpeech(`DELIVERED! +${res.pay} 🐚`);
          }
        }
        break;
      }
      case 'farm_bed': {
        const res = economy.interactFarmBed(near.payload as number);
        harbor.refreshFarmVisuals();
        if (res?.action === 'planted') {
          audio.playPlink();
          showSpeech(`PLANTED ${res.cropName}!`);
        } else if (res?.action === 'watered') {
          audio.playSplash(false);
          showSpeech(res.instantRipe ? 'INSTANT RIPE! 🌱' : 'WATERED! 💧');
        } else if (res?.action === 'harvested') {
          audio.playChime();
          showSpeech(`HARVESTED ${res.cropName}! +${res.earned} 🐚`);
          const job = economy.state.activeJob;
          if (job && job.kind === 'farm' && job.phase === 'pickup') {
            job.progress++;
            if (job.progress >= 2) {
              job.phase = 'dropoff';
              seal.setNoseCargo('mail');
              showSpeech('BRING PRODUCE TO FLIPPER SUSHI!');
            }
            economy.save();
          }
        }
        break;
      }
    }
  }

  // =========================================================
  // 8. KEYBOARD INPUT (P1 Seal + P2 Split-Screen Cat + Smooth Q/R Camera Orbit!)
  // =========================================================
  const keys: Record<string, boolean> = {};

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (appMode === 'cutscene') {
      if (code === 'Space' || code === 'Enter') {
        e.preventDefault();
        dlgNext.click();
      } else if (code === 'Escape') {
        startGameplay();
      }
      return;
    }
    if (appMode !== 'play') return;

    if (code === 'Escape' && ui.isModalOpen()) {
      ui.closeModal();
      return;
    }
    if (ui.isModalOpen()) return;

    keys[code] = true;

    // P1 Actions
    if (code === 'Space') {
      e.preventDefault();
      if (harbor.skiLift.riding) {
        // Instant fast-forward to Summit Start & enter Ski Game Mode!
        harbor.skiLift.riding = false;
        harbor.skiLift.riderT = 0;
        enterSkiModeAtSummit();
      } else if (harbor.skiLift.riding) {
        // Button Cat sits happily right next to Seal on the moving wooden ski-lift bench!
        const sideX = Math.cos(harbor.skiLift.chairYaw) * 0.58;
        const sideZ = -Math.sin(harbor.skiLift.chairYaw) * 0.58;
        cat.x = harbor.skiLift.chairPos.x + sideX;
        cat.z = harbor.skiLift.chairPos.z + sideZ;
        cat.y = harbor.skiLift.chairPos.y - 2.38;
        cat.yaw = harbor.skiLift.chairYaw;
      } else if (harbor.boat.piloted) {
        harbor.boat.piloted = false;
        seal.vy = 8.5;
        seal.grounded = false;
        audio.playJump(false);
      } else if (harbor.train.riding) {
        harbor.train.riding = false;
        seal.vy = 7.5;
        seal.grounded = false;
        audio.playJump(false);
      } else if (seal.grounded || seal.inWater) {
        seal.vy = seal.inWater ? 9.5 : skiRun.active ? 10.2 : 8.2;
        seal.grounded = false;
        seal.triggerSquash(5.5);
        audio.playJump(false);
      }
    } else if (code === 'Backspace' && skiRun.active) {
      skiRun.active = false;
      showSpeech('EXITED SKI GAME MODE');
    } else if (code === 'KeyE') {
      if (harbor.boat.piloted || harbor.train.riding) {
        audio.playBell();
        showSpeech('CLANG! CLANG!');
      } else {
        seal.startAction('bark', (word) => {
          audio.playBark();
          showSpeech(word);
        });
      }
    } else if (code === 'KeyF') {
      triggerP1Interact();
    } else if (code === 'KeyG') {
      cat.triggerCelebrate();
      audio.playMeow();
      showSpeech('MEOW! (Right behind you!)', cat.getHeadWorldPos());
    } else if (code === 'KeyJ') {
      ui.openModal('letters');
    } else if (code === 'KeyP') {
      btnSplit.click();
    } else if (code === 'KeyM') {
      document.getElementById('btn-coat')!.click();
    } else if (code === 'Digit1') seal.startAction('bellySlap');
    else if (code === 'Digit2') seal.startAction('clap');
    else if (code === 'Digit3') seal.startAction('barrelRoll');
    else if (code === 'Digit4') seal.startAction('banana');
    else if (code === 'Digit5') seal.startAction('spin');
    else if (code === 'Digit6') seal.startAction('blorb');

    // P2 Split-Screen Cat Controls!
    if (splitScreen && !activeInterior) {
      if ((code === 'Enter' || code === 'Slash') && cat.grounded) {
        cat.vy = 9.2;
        cat.grounded = false;
        audio.playJump(false);
      } else if (code === 'Period') {
        cat.triggerCelebrate();
        audio.playMeow();
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.code] = false;
  });

  // =========================================================
  // 9. MAIN BABYLON.JS RENDER & PHYSICS LOOP
  // =========================================================
  // Live 1.1km Dedicated Alpine Ski Game Mode State!
  const skiRun = { active: false, elapsed: 0, gatesHit: 0, speed: 12.0 };

  function enterSkiModeAtSummit(): void {
    seal.x = harbor.skiSummit.x;
    seal.y = harbor.skiSummit.y;
    seal.z = harbor.skiSummit.z;
    seal.yaw = -Math.PI / 2; // Facing west down Leg 1 Summit Ridge Slalom!
    seal.vx = -10;
    seal.vz = 0;
    cat.x = seal.x;
    cat.z = seal.z + 2.4;
    cat.y = getTerrainHeight(cat.x, cat.z);
    skiRun.active = true;
    skiRun.elapsed = 0;
    skiRun.gatesHit = 0;
    skiRun.speed = 11.5;
    harbor.bellGates.forEach((g) => (g.hitInRun = false));
    camP1.alpha = -seal.yaw - Math.PI / 2;
    camP1.beta = 1.02;
    camP1.radius = 12.5;
    camP1.target.set(seal.x, seal.y + 0.9, seal.z);
    audio.playBell();
    showSpeech('SKI GAME MODE! A/D CARVE · W TUCK · S BRAKE · SPACE JUMP ⛷️');
  }

  let elapsed = 0;

  engine.runRenderLoop(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 0.05);
    elapsed += dt;

    // Update Automatic Day / Night Cycle (Harbor Town sky stays live right outside cutaway interiors!)
    tod.paused = appMode !== 'play';
    tod.update(dt, economy.state.weather, false);
    audio.setMusicMode(activeInterior ? 'interior' : skiRun.active ? 'ski' : 'town');

    // Title Screen & Opening Cutscene Camera Choreography (Grand Page 1 Panorama!)
    if (appMode === 'title') {
      camP1.alpha = -Math.PI / 2 + Math.sin(elapsed * 0.14) * 0.36;
      camP1.beta = 1.08;
      camP1.radius = 122;
      camP1.target.set(8, 12, 6);
      harbor.update(dt, elapsed, seal, 0, 0, () => {});
      seal.updateAnimation(dt, elapsed, 0, false, 0);
      cat.updateAnimation(dt, elapsed, 0);
      scene.render();
      return;
    }

    if (appMode === 'cutscene') {
      const s = INTRO_SHOTS[shotIdx];
      if (s) {
        shotTime += dt;
        const t = Math.min(1, shotTime / s.dur);
        const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        camP1.alpha = s.fromAlpha + (s.toAlpha - s.fromAlpha) * ease;
        camP1.beta = s.fromBeta + (s.toBeta - s.fromBeta) * ease;
        camP1.radius = s.fromRad + (s.toRad - s.fromRad) * ease;
        Vector3.LerpToRef(s.fromTarget, s.toTarget, ease, camP1.target);
        if (shotTime >= s.dur + 0.6) dlgNext.click();
      }
      harbor.update(dt, elapsed, seal, 0, 0, () => {});
      seal.updateAnimation(dt, elapsed, 0, false, 0);
      cat.updateAnimation(dt, elapsed, 0);
      scene.render();
      return;
    }

    // Keyboard Smooth Camera Orbit (Q / R for P1, [ / ] for P2 Split-Screen!)
    if (!ui.isModalOpen()) {
      if (keys['KeyQ']) camP1.alpha += dt * 1.9;
      if (keys['KeyR']) camP1.alpha -= dt * 1.9;
      if (keys['BracketLeft']) camP2.alpha += dt * 1.9;
      if (keys['BracketRight']) camP2.alpha -= dt * 1.9;
    }

    // Compute camera-relative P1 input (WASD; or Arrows too when NOT in split-screen!)
    let fwd = 0;
    let right = 0;
    if (!ui.isModalOpen()) {
      if (keys['KeyW'] || (!splitScreen && keys['ArrowUp'])) fwd += 1;
      if (keys['KeyS'] || (!splitScreen && keys['ArrowDown'])) fwd -= 1;
      if (keys['KeyD'] || (!splitScreen && keys['ArrowRight'])) right += 1;
      if (keys['KeyA'] || (!splitScreen && keys['ArrowLeft'])) right -= 1;
    }
    const camDir = camP1.target.subtract(camP1.position);
    camDir.y = 0;
    camDir.normalize();
    const camRight = new Vector3(camDir.z, 0, -camDir.x);

    let moveX = camDir.x * fwd + camRight.x * right;
    let moveZ = camDir.z * fwd + camRight.z * right;
    const moveLen = Math.hypot(moveX, moveZ);
    if (moveLen > 1) {
      moveX /= moveLen;
      moveZ /= moveLen;
    }
    const sliding = Boolean(keys['ShiftLeft']);

    // =========================================================
    // P1 SEAL MOVEMENT — ANIMATED CHAIRLIFT / DEDICATED SKI GAME MODE / FREE EXPLORATION!
    // =========================================================
    let slopePitch = 0;
    const effectiveSliding = sliding || skiRun.active;

    if (harbor.skiLift.riding && !activeInterior) {
      // Positioned cleanly by animated chairlift inside harbor.update()!
      seal.vx = 0;
      seal.vz = 0;
    } else if (harbor.train.riding && !activeInterior) {
      seal.x = harbor.train.leadPos.x;
      seal.y = harbor.train.leadPos.y + 2.25;
      seal.z = harbor.train.leadPos.z;
      seal.yaw = harbor.train.leadYaw;
      seal.grounded = true;
    } else if (skiRun.active && !activeInterior) {
      // DEDICATED ALPINE SKI GAME MODE: True downhill carving, edge-grip steering, tuck & snowplow brake!
      const surf = getSurfaceType(seal.x, seal.z);
      seal.onSnow = true;
      const steer = right; // A (-1) carves left, D (+1) carves right!
      seal.yaw += steer * 2.25 * dt;

      const targetSpd = fwd > 0 ? (surf === 'ice' ? 19.2 : 16.8) : fwd < 0 ? 7.2 : surf === 'ice' ? 16.5 : 13.8;
      skiRun.speed += (targetSpd - skiRun.speed) * (1 - Math.exp(-3.4 * dt));

      const norm = getTerrainNormal(seal.x, seal.z);
      const dirX = Math.sin(seal.yaw);
      const dirZ = Math.cos(seal.yaw);
      // Slight natural gravity assist along the slope + locked carving forward speed!
      seal.vx = dirX * skiRun.speed + norm.x * 3.8;
      seal.vz = dirZ * skiRun.speed + norm.z * 3.8;

      const lim = WORLD_HALF - 6;
      const rawX = Math.max(-lim, Math.min(lim, seal.x + seal.vx * dt));
      const rawZ = Math.max(-lim, Math.min(lim, seal.z + seal.vz * dt));
      const col = harbor.collisions.resolveHorizontal(rawX, rawZ, seal.y, 0.72);
      if (col.hit) skiRun.speed = Math.max(6.5, skiRun.speed * 0.86);
      seal.x = col.x;
      seal.z = col.z;

      const sup = harbor.collisions.getSupportHeight(seal.x, seal.z, seal.y);
      const gh = sup.y;
      const sNorm = sup.onDeck ? Vector3.Up() : norm;
      slopePitch = Math.asin(Math.max(-0.55, Math.min(0.55, -(sNorm.x * dirX + sNorm.z * dirZ))));

      seal.inWater = false;
      seal.vy -= 22 * dt;
      seal.y += seal.vy * dt;
      if (seal.y <= gh) {
        seal.y = gh;
        seal.vy = 0;
        seal.grounded = true;
      }

      // Dynamic Behind-the-Seal Alpine Ski Chase Camera!
      const desiredAlpha = -seal.yaw - Math.PI / 2;
      let aDiff = desiredAlpha - camP1.alpha;
      while (aDiff > Math.PI) aDiff -= Math.PI * 2;
      while (aDiff < -Math.PI) aDiff += Math.PI * 2;
      camP1.alpha += aDiff * (1 - Math.exp(-5.5 * dt));
      camP1.beta += (1.02 - camP1.beta) * (1 - Math.exp(-4.5 * dt));
      camP1.radius += (12.5 - camP1.radius) * (1 - Math.exp(-4.5 * dt));
    } else if (!harbor.boat.piloted || activeInterior) {
      const surf = activeInterior ? 'path' : getSurfaceType(seal.x, seal.z);
      seal.onSnow = surf === 'snow' || surf === 'ice';

      if (seal.mode === 'barrelRoll') {
        seal.vx += (seal.rollDirX * 7.2 - seal.vx) * (1 - Math.exp(-8 * dt));
        seal.vz += (seal.rollDirZ * 7.2 - seal.vz) * (1 - Math.exp(-8 * dt));
      } else {
        const baseSpd = seal.inWater ? 8.0 : sliding ? (seal.onSnow ? 15.5 : 10.5) : 6.8;
        const accel = seal.onSnow && sliding ? 2.6 : sliding ? 4.2 : 10.5;
        seal.vx += (moveX * baseSpd - seal.vx) * (1 - Math.exp(-accel * dt));
        seal.vz += (moveZ * baseSpd - seal.vz) * (1 - Math.exp(-accel * dt));

        // Cap max technical alpine ski speed so 1.1km course averages ~65–85s (min 1 min playtime!)
        if (!activeInterior && seal.grounded && (sliding || surf === 'ice')) {
          const norm = getTerrainNormal(seal.x, seal.z);
          const slopePush = surf === 'ice' ? 24.0 : surf === 'snow' ? 19.0 : 10.0;
          seal.vx += norm.x * slopePush * dt;
          seal.vz += norm.z * slopePush * dt;
          const maxSpd = surf === 'ice' ? 19.5 : 17.5;
          const curSpd = Math.hypot(seal.vx, seal.vz);
          if (curSpd > maxSpd) {
            seal.vx = (seal.vx / curSpd) * maxSpd;
            seal.vz = (seal.vz / curSpd) * maxSpd;
          }
        }

        if (moveLen > 0.08) {
          const targetYaw = Math.atan2(moveX, moveZ);
          let diff = targetYaw - seal.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          seal.yaw += diff * (1 - Math.exp(-11 * dt));
        }
      }

      if (activeInterior) {
        const clamped = activeInterior.clampWorldPos(seal.x + seal.vx * dt, seal.z + seal.vz * dt);
        seal.x = clamped.x;
        seal.z = clamped.z;
        seal.vy -= 22 * dt;
        seal.y += seal.vy * dt;
        if (seal.y <= activeInterior.floorY) {
          seal.y = activeInterior.floorY;
          seal.vy = 0;
          seal.grounded = true;
        }
      } else {
        const lim = WORLD_HALF - 6;
        const rawX = Math.max(-lim, Math.min(lim, seal.x + seal.vx * dt));
        const rawZ = Math.max(-lim, Math.min(lim, seal.z + seal.vz * dt));
        const col = harbor.collisions.resolveHorizontal(rawX, rawZ, seal.y, 0.72);
        seal.x = col.x;
        seal.z = col.z;

        const sup = harbor.collisions.getSupportHeight(seal.x, seal.z, seal.y);
        const gh = sup.y;
        const norm = sup.onDeck ? Vector3.Up() : getTerrainNormal(seal.x, seal.z);
        slopePitch = Math.asin(Math.max(-0.6, Math.min(0.6, -(norm.x * Math.sin(seal.yaw) + norm.z * Math.cos(seal.yaw)))));

        if (!sup.onDeck && gh < -0.18 && seal.y <= 0.15) {
          if (!seal.inWater) audio.playSplash(true);
          seal.inWater = true;
          seal.grounded = false;
          const depth = -0.15 - seal.y;
          seal.vy += (depth * 24 - seal.vy * 6) * dt;
          seal.y += seal.vy * dt;
        } else {
          seal.inWater = false;
          seal.vy -= 22 * dt;
          seal.y += seal.vy * dt;
          if (seal.y <= gh) {
            seal.y = gh;
            seal.vy = 0;
            seal.grounded = true;
          }
        }
      }
    }

    // =========================================================
    // P2 CALICO CAT ("BUTTON") — Split-Screen Player 2 OR Smart Companion (With Full Solid Collisions!)
    // =========================================================
    if (!activeInterior) {
      let catSpd = 0;
      if (splitScreen) {
        let p2Fwd = 0;
        let p2Right = 0;
        if (!ui.isModalOpen()) {
          if (keys['ArrowUp']) p2Fwd += 1;
          if (keys['ArrowDown']) p2Fwd -= 1;
          if (keys['ArrowRight']) p2Right += 1;
          if (keys['ArrowLeft']) p2Right -= 1;
        }
        const c2Dir = camP2.target.subtract(camP2.position);
        c2Dir.y = 0;
        c2Dir.normalize();
        const c2Right = new Vector3(c2Dir.z, 0, -c2Dir.x);
        const mx2 = c2Dir.x * p2Fwd + c2Right.x * p2Right;
        const mz2 = c2Dir.z * p2Fwd + c2Right.z * p2Right;
        const len2 = Math.hypot(mx2, mz2);
        const spd2 = keys['ShiftRight'] ? 12.0 : 8.2;
        cat.vx += ((len2 > 0 ? (mx2 / len2) * spd2 : 0) - cat.vx) * (1 - Math.exp(-11 * dt));
        cat.vz += ((len2 > 0 ? (mz2 / len2) * spd2 : 0) - cat.vz) * (1 - Math.exp(-11 * dt));
        if (len2 > 0.08) cat.yaw = Math.atan2(mx2, mz2);

        const lim = WORLD_HALF - 6;
        const rawX2 = Math.max(-lim, Math.min(lim, cat.x + cat.vx * dt));
        const rawZ2 = Math.max(-lim, Math.min(lim, cat.z + cat.vz * dt));
        const col2 = harbor.collisions.resolveHorizontal(rawX2, rawZ2, cat.y, 0.55);
        const sup2 = harbor.collisions.getSupportHeight(col2.x, col2.z, cat.y);
        if (sup2.y > -0.1) {
          cat.x = col2.x;
          cat.z = col2.z;
        }
        const g2 = Math.max(0, harbor.collisions.getSupportHeight(cat.x, cat.z, cat.y).y);
        cat.vy -= 22 * dt;
        cat.y += cat.vy * dt;
        if (cat.y <= g2) {
          cat.y = g2;
          cat.vy = 0;
          cat.grounded = true;
        }
        catSpd = Math.hypot(cat.vx, cat.vz);
      } else if (harbor.skiLift.riding) {
        // Button Cat sits happily right next to Seal on the moving wooden ski-lift bench!
        const sideX = Math.cos(harbor.skiLift.chairYaw) * 0.58;
        const sideZ = -Math.sin(harbor.skiLift.chairYaw) * 0.58;
        cat.x = harbor.skiLift.chairPos.x + sideX;
        cat.z = harbor.skiLift.chairPos.z + sideZ;
        cat.y = harbor.skiLift.chairPos.y - 2.38;
        cat.yaw = harbor.skiLift.chairYaw;
      } else if (harbor.boat.piloted) {
        cat.x = harbor.boat.x + Math.sin(harbor.boat.yaw) * 1.6;
        cat.z = harbor.boat.z + Math.cos(harbor.boat.yaw) * 1.6;
        cat.y = 0.78;
        cat.yaw = harbor.boat.yaw;
      } else if (harbor.train.riding) {
        cat.x = harbor.train.leadPos.x;
        cat.z = harbor.train.leadPos.z - 1.4;
        cat.y = harbor.train.leadPos.y + 2.55;
        cat.yaw = harbor.train.leadYaw;
      } else if (!seal.inWater) {
        const dx = seal.x - cat.x;
        const dz = seal.z - cat.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 2.6 && dist < 42) {
          catSpd = Math.min(11.5, (dist - 2.0) * 2.5);
          const nx2 = cat.x + (dx / dist) * catSpd * dt;
          const nz2 = cat.z + (dz / dist) * catSpd * dt;
          const col2 = harbor.collisions.resolveHorizontal(nx2, nz2, cat.y, 0.55);
          cat.x = col2.x;
          cat.z = col2.z;
          cat.yaw = Math.atan2(dx, dz);
        } else if (dist >= 42) {
          const col2 = harbor.collisions.resolveHorizontal(seal.x - 2.4, seal.z, seal.y, 0.55);
          cat.x = col2.x;
          cat.z = col2.z;
        }
        cat.y = Math.max(0.1, harbor.collisions.getSupportHeight(cat.x, cat.z, cat.y).y);
      }
      cat.updateAnimation(dt, elapsed, catSpd);
    }

    // Animate Seal + World / Interior
    seal.updateAnimation(dt, elapsed, skiRun.active ? 1.0 : moveLen, effectiveSliding, slopePitch, {
      onStep: () => audio.playStep(),
      onSlap: () => audio.playBellySlap(),
      onClap: () => audio.playClap(),
    });

    if (activeInterior) {
      activeInterior.update(dt, elapsed);
    } else {
      // Auto-enter Ski Game Mode if player walks into Summit Start Arch!
      if (!skiRun.active && !harbor.skiLift.riding && Math.hypot(seal.x - harbor.skiStartPoint.x, seal.z - harbor.skiStartPoint.z) < 7.5 && seal.y > 98) {
        enterSkiModeAtSummit();
      }
      if (skiRun.active) {
        skiRun.elapsed += dt;
        if (Math.hypot(seal.x - harbor.skiFinishPoint.x, seal.z - harbor.skiFinishPoint.z) < 10.5 && seal.y < 12) {
          skiRun.active = false;
          const secs = skiRun.elapsed;
          const mins = Math.floor(secs / 60);
          const rem = (secs % 60).toFixed(1).padStart(4, '0');
          const reward = 45 + skiRun.gatesHit * 3;
          economy.addShells(reward);
          audio.playChime();
          showSpeech(`FINISH ${mins}:${rem}! ${skiRun.gatesHit}/${harbor.bellGates.length} GATES (+${reward} 🐚) 🏆`);
        }
      }

      harbor.update(
        dt,
        elapsed,
        seal,
        moveX,
        moveZ,
        () => {
          audio.playBell();
          if (skiRun.active) skiRun.gatesHit = harbor.bellGates.filter((g) => g.hitInRun).length;
          showSpeech(`DING! GATE ${skiRun.gatesHit}/${harbor.bellGates.length} ⛷️`);
        },
        () => {
          audio.playJump(true);
          showSpeech('BIG AIR!! 🦭❄️');
        },
        () => {
          audio.playBark();
          showSpeech('WHEEE!! BOAT SLIDE!! 🛝');
        },
        () => {
          enterSkiModeAtSummit();
        }
      );

      // Scenic trailing camera while riding the Animated Alpine Chairlift!
      if (harbor.skiLift.riding) {
        const liftAlpha = -harbor.skiLift.chairYaw - Math.PI / 2 + 0.35;
        camP1.alpha += (liftAlpha - camP1.alpha) * (1 - Math.exp(-3 * dt));
        camP1.beta += (1.12 - camP1.beta) * (1 - Math.exp(-3 * dt));
        camP1.radius += (16 - camP1.radius) * (1 - Math.exp(-3 * dt));
      }
    }

    // Smooth camera follow targets (keeping cutaway interiors centered cleanly on the open room!)
    const tgt1 = activeInterior
      ? new Vector3(activeInterior.exitDoor.bldgX, activeInterior.floorY + 1.0, activeInterior.exitDoor.bldgZ)
      : new Vector3(seal.x, seal.y + 0.9, seal.z);
    Vector3.LerpToRef(camP1.target, tgt1, 1 - Math.exp(-8 * dt), camP1.target);
    if (!activeInterior) {
      const camGround = getTerrainHeight(camP1.position.x, camP1.position.z) + 2.0;
      if (camP1.position.y < camGround) {
        camP1.beta = Math.max(0.35, camP1.beta - dt * 2.4);
      }
    }
    if (splitScreen && !activeInterior) {
      const tgt2 = new Vector3(cat.x, cat.y + 0.9, cat.z);
      Vector3.LerpToRef(camP2.target, tgt2, 1 - Math.exp(-8 * dt), camP2.target);
    }

    // Update Minimal HUD, Context Prompt & Minimap!
    let distName = activeInterior ? activeInterior.name : getDistrictName(seal.x, seal.z);
    if (harbor.skiLift.riding) {
      distName = `🚠 Chairlift Ascent · ${Math.round(harbor.skiLift.riderT * 100)}%`;
    } else if (skiRun.active && !activeInterior) {
      const m = Math.floor(skiRun.elapsed / 60);
      const s = (skiRun.elapsed % 60).toFixed(1).padStart(4, '0');
      const kmh = Math.round(Math.hypot(seal.vx, seal.vz) * 3.2);
      distName = `⛷️ SKI MODE · ${m}:${s} · ${kmh} km/h · ${skiRun.gatesHit}/${harbor.bellGates.length} Gates`;
    }
    ui.updateStatusBar(tod.formatClock(), tod.getTimeIcon(), distName);
    const near = findP1Interactable();
    const skiHint = harbor.skiLift.riding
      ? '[Space] Skip Lift to +106m Summit ⛷️'
      : skiRun.active
        ? '[A/D] Carve · [W] Tuck · [S] Brake · [Space] Jump · [Backspace] Exit Ski Mode'
        : near?.label ?? null;
    ui.setContextPrompt(skiHint);
    if (!activeInterior) {
      ui.drawMinimap(seal, cat, harbor.boat, harbor.getActiveBeaconTarget());
    }

    scene.render();
  });

  // Dev inspection hook for camera/district/collision/interior verification
  (window as unknown as Record<string, unknown>).__sealDebug = {
    teleport: (x: number, z: number, yaw = 0) => {
      seal.x = x;
      seal.z = z;
      seal.y = Math.max(0.1, harbor.collisions.getSupportHeight(x, z, 999).y);
      seal.yaw = yaw;
      cat.x = x - 2.2;
      cat.z = z;
      cat.y = Math.max(0.1, harbor.collisions.getSupportHeight(x - 2.2, z, 999).y);
      cat.yaw = yaw;
      camP1.target.set(seal.x, seal.y + 0.9, seal.z);
    },
    setCamera: (alpha: number, beta: number, radius: number, tx?: number, ty?: number, tz?: number) => {
      camP1.alpha = alpha;
      camP1.beta = beta;
      camP1.radius = radius;
      if (tx !== undefined && ty !== undefined && tz !== undefined) {
        camP1.target.set(tx, ty, tz);
      }
    },
    setHour: (h: number) => {
      tod.hour = h;
    },
    getPos: () => ({ x: seal.x, y: seal.y, z: seal.z, inWater: seal.inWater, boxes: harbor.collisions.boxes.length, circles: harbor.collisions.circles.length, surfaces: harbor.collisions.surfaces.length }),
    auditWorld: () => {
      // 1. Check minimum distance from every Bell Loop rail point to every building collider!
      let minTrainBuildingClearance = Infinity;
      let closestBldg = '';
      for (const pt of harbor.train.curvePoints) {
        for (const b of harbor.collisions.boxes) {
          if (!b.label || b.label.includes('viaduct') || b.label.includes('station') || b.label.includes('rail') || b.label.includes('bench') || b.label.includes('fence') || b.label.includes('bridge')) continue;
          const dx = pt.x - b.cx;
          const dz = pt.z - b.cz;
          const lx = dx * b.cosR - dz * b.sinR;
          const lz = dx * b.sinR + dz * b.cosR;
          const cx = Math.max(-b.halfW, Math.min(b.halfW, lx));
          const cz = Math.max(-b.halfD, Math.min(b.halfD, lz));
          const dist = Math.hypot(lx - cx, lz - cz);
          if (dist < minTrainBuildingClearance) {
            minTrainBuildingClearance = dist;
            closestBldg = b.label;
          }
        }
      }
      // 2. Check final ski runout slope angle!
      const last = SKI_COURSE_WAYPOINTS[SKI_COURSE_WAYPOINTS.length - 1];
      const prev = SKI_COURSE_WAYPOINTS[SKI_COURSE_WAYPOINTS.length - 2];
      const runoutDist = Math.hypot(last.x - prev.x, last.z - prev.z);
      const runoutSlopeDeg = (Math.atan2(Math.abs(prev.y - last.y), runoutDist) * 180) / Math.PI;
      return {
        skiCourseMeters: Math.round(SKI_COURSE_TOTAL_LENGTH),
        estMinPlaytimeSeconds: Math.round(SKI_COURSE_TOTAL_LENGTH / 15.2),
        bellGatesCount: harbor.bellGates.length,
        jumpsCount: harbor.skiJumps.length,
        runoutSlopeDeg: Number(runoutSlopeDeg.toFixed(1)),
        hotSpringInnY: Number(getTerrainHeight(196, 171).toFixed(1)),
        summitHutY: Number(getTerrainHeight(256, 252).toFixed(1)),
        minTrainBuildingClearance: Number(minTrainBuildingClearance.toFixed(2)),
        closestBldg,
        colliders: {
          boxes: harbor.collisions.boxes.length,
          circles: harbor.collisions.circles.length,
          surfaces: harbor.collisions.surfaces.length,
        },
      };
    },
    startChairlift: (t = 0.45) => {
      harbor.skiLift.riding = true;
      harbor.skiLift.riderT = t;
      skiRun.active = false;
    },
    startSkiMode: () => {
      harbor.skiLift.riding = false;
      enterSkiModeAtSummit();
    },
    enterDoor: (id: DoorPortal['id']) => {
      const door = harbor.doorways.find((d) => d.id === id);
      if (door) enterBuilding(door);
    },
    exitDoor: () => exitBuilding(),
  };

  window.addEventListener('resize', () => engine.resize());
}

boot();
