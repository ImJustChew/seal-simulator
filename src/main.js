import * as THREE from 'three';
import './style.css';
import { createHarborScene } from './scenes/harbor.js';
import { createInterior } from './interiors.js';
import { createSeal } from './seal.js';
import { createParticleSystem } from './particles.js';
import { createSoundscape } from './audio.js';
import { createEconomy } from './economy.js';
import { createSealMailUI } from './ui.js';
import { createCutsceneDirector, LIGHTHOUSE_CUTSCENE } from './cutscene.js';

// =========================================================
// 1. RENDERER, SCENE & FREE 3D THIRD-PERSON PERSPECTIVE CAMERA!
// =========================================================
const container = document.getElementById('canvas-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xd6eef6);
scene.fog = new THREE.FogExp2(0xd6eef6, 0.0085);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

const camera = new THREE.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.2, 260);
const camState = {
  yaw: 0.35,
  pitch: 0.56,
  distance: 10.5,
  targetYaw: 0.35,
  targetPitch: 0.56,
  targetDistance: 10.5,
  lookAt: new THREE.Vector3(0, 1.0, -3.5),
  dragging: false,
  dragMoved: false,
  lastX: 0,
  lastY: 0,
};

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.addEventListener(
  'wheel',
  (e) => {
    if (ui?.isOpen() || director?.isBlockingGameplay()) return;
    const maxDist = activeWorld?.isInterior ? 11.5 : 22.0;
    camState.targetDistance = THREE.MathUtils.clamp(
      camState.targetDistance + e.deltaY * 0.01,
      4.2,
      maxDist
    );
  },
  { passive: true }
);

// =========================================================
// 2. WARM STORYBOOK LIGHTING
// =========================================================
const hemiLight = new THREE.HemisphereLight(0xf6fbff, 0xdccbb2, 0.94);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff6df, 1.65);
sunLight.position.set(-14, 24, 12);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 75;
sunLight.shadow.camera.left = -22;
sunLight.shadow.camera.right = 22;
sunLight.shadow.camera.top = 22;
sunLight.shadow.camera.bottom = -22;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.03;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0xffe6cc, 0.38);
fillLight.position.set(12, 10, 14);
scene.add(fillLight);

// =========================================================
// 3. CORE SYSTEMS: ECONOMY, SEAL, HARBOR TOWN & INTERIORS!
// =========================================================
const economy = createEconomy();
const seal = createSeal(scene);
const particles = createParticleSystem(scene);
const audio = createSoundscape();

seal.setOutfits(economy.state.equipped);

const harborWorld = createHarborScene(economy);
const interiorCache = {};
let activeWorld = null;
let altLightingOn = false;
let transitioning = false;
let lighthouseCutscenePlayed = economy.state.deliveriesCount > 0;

const gameplayHud = document.getElementById('gameplay-hud');
const fadeCurtain = document.getElementById('fade-curtain');
const locationBadgeEl = document.getElementById('location-badge');
const subtitleEl = document.getElementById('scene-subtitle');
const todoListEl = document.getElementById('todo-list');
const todoCountEl = document.getElementById('todo-count');
const todoCardEl = document.getElementById('todo-card');
const coatLabelEl = document.getElementById('coat-label');
const lampLabelEl = document.getElementById('lamp-label');

const completedTodos = new Set();

function renderTodos() {
  todoListEl.innerHTML = '';
  let doneCount = 0;
  harborWorld.todos.forEach((item) => {
    const isDone = completedTodos.has(item.id);
    if (isDone) doneCount++;
    const li = document.createElement('li');
    li.className = `todo-item${isDone ? ' done' : ''}`;
    li.innerHTML = `<span class="todo-check">${isDone ? '✓' : '○'}</span><span class="todo-text">${item.text}</span>`;
    todoListEl.appendChild(li);
  });
  todoCountEl.textContent = `${doneCount}/${harborWorld.todos.length}`;
}

function completeTodo(id) {
  const exists = harborWorld.todos.some((t) => t.id === id);
  if (!exists || completedTodos.has(id)) return;
  completedTodos.add(id);
  renderTodos();
  audio.playTodoChime();
  const pos = seal.getHeadWorldPosition();
  particles.spawnHearts(pos.x, pos.y + 0.15, pos.z, 5);
  particles.spawnStars(pos.x, pos.y + 0.2, pos.z, 6);

  // Trigger the proposal's iconic Lighthouse Lighting Up story cutscene after first delivery!
  if (id === 'harbor_mail' && !lighthouseCutscenePlayed && !activeWorld?.isInterior) {
    lighthouseCutscenePlayed = true;
    setTimeout(() => {
      if (!activeWorld?.isInterior && !ui.isOpen()) {
        gameplayHud.classList.add('hidden');
        director.startCutscene(LIGHTHOUSE_CUTSCENE, () => {
          gameplayHud.classList.remove('hidden');
        });
      }
    }, 900);
  }
}

function applyWorldLighting() {
  if (!activeWorld) return;
  const preset = activeWorld.getLighting(altLightingOn);
  scene.background.setHex(preset.bg);
  scene.fog.color.setHex(preset.bg);
  scene.fog.density = activeWorld.isInterior ? 0.0 : altLightingOn ? 0.012 : 0.0075;
  sunLight.color.setHex(preset.sunColor);
  sunLight.intensity = preset.sunIntensity;
  hemiLight.color.setHex(preset.hemiSky);
  hemiLight.groundColor.setHex(preset.hemiGround);
  hemiLight.intensity = preset.hemiIntensity;
  lampLabelEl.textContent = preset.modeLabel;
}

function mountWorld(world, spawnOverride = null) {
  if (activeWorld) {
    if (activeWorld.boat) activeWorld.boat.piloted = false;
    scene.remove(activeWorld.roomGroup);
  }
  particles.clear();
  activeWorld = world;
  scene.add(activeWorld.roomGroup);
  applyWorldLighting();

  const sp = spawnOverride || activeWorld.spawn;
  seal.resetToSpawn(sp.x, sp.y, sp.z, sp.yaw);
  // Keep nose cargo if delivering mail!
  if (economy.state.activeJob?.phase === 'dropoff' && economy.state.activeJob.kind === 'mail') {
    seal.setNoseCargo({ kind: 'mail' });
  }

  locationBadgeEl.textContent = activeWorld.isInterior ? `🏠 ${activeWorld.name}` : '📮 Harbor Town';
  subtitleEl.textContent = activeWorld.subtitle;

  if (activeWorld.isInterior) {
    camState.targetYaw = 0;
    camState.targetPitch = 0.62;
    camState.targetDistance = 8.4;
  } else {
    camState.targetDistance = 10.8;
    camState.targetPitch = 0.52;
  }
}

function transitionTo(fn) {
  if (transitioning) return;
  transitioning = true;
  fadeCurtain.classList.add('active');
  audio.playLampClick();
  setTimeout(() => {
    fn();
    setTimeout(() => {
      fadeCurtain.classList.remove('active');
      transitioning = false;
    }, 110);
  }, 260);
}

function enterInterior(door) {
  transitionTo(() => {
    const exitPos = { x: door.x, y: door.id === 'island_hut' ? 0.36 : 0.46, z: door.z + 0.35, yaw: door.exitYaw };
    if (!interiorCache[door.id]) {
      interiorCache[door.id] = createInterior(door.id, economy, exitPos);
    } else {
      interiorCache[door.id].exitDoorPos = exitPos;
    }
    mountWorld(interiorCache[door.id]);
    showSpeechBubble(`WELCOME TO ${door.name.toUpperCase()}!`);
  });
}

function exitInterior() {
  if (!activeWorld?.isInterior) return;
  const returnPos = activeWorld.exitDoorPos || harborWorld.spawn;
  transitionTo(() => {
    mountWorld(harborWorld, returnPos);
  });
}

function advanceNextDay() {
  const res = economy.advanceDay();
  harborWorld.refreshFarmVisuals();
  ui.refreshHud();
  audio.playTodoChime();
  const extra = res.marketBonus > 0 ? ` (+${res.marketBonus} 🐚 market!)` : '';
  const grown = res.grewCount > 0 ? ` ${res.grewCount} crops ripened!` : '';
  showSpeechBubble(`GOOD MORNING DAY ${res.day}!${grown}${extra}`);
}

// =========================================================
// 4. SPEECH BUBBLES, MODALS & CUTSCENE DIRECTOR
// =========================================================
const speechLayer = document.getElementById('speech-layer');

function showSpeechBubble(text, worldPos = null) {
  const pos = worldPos ? worldPos.clone() : seal.getHeadWorldPosition();
  pos.y += 0.55;
  const projected = pos.project(camera);
  if (projected.z > 1) return;
  const sx = (projected.x * 0.5 + 0.5) * window.innerWidth;
  const sy = (-projected.y * 0.5 + 0.5) * window.innerHeight;

  const bubble = document.createElement('div');
  bubble.className = 'speech-bubble';
  bubble.textContent = text;
  bubble.style.left = `${sx}px`;
  bubble.style.top = `${sy}px`;
  speechLayer.appendChild(bubble);
  setTimeout(() => bubble.remove(), 1150);
}

const ui = createSealMailUI(economy, {
  onJobAccepted: (job) => {
    audio.playStageBell();
    showSpeechBubble(`ACCEPTED: ${job.badge.toUpperCase()}!`);
  },
  onJobAbandoned: () => {
    seal.setNoseCargo(null);
    harborWorld.boat.setCargoCount(0);
  },
  onBoardRefreshed: () => audio.playMischiefPlink(),
  onOutfitChanged: (res) => {
    seal.setOutfits(economy.state.equipped);
    audio.playTodoChime();
    const hp = seal.getHeadWorldPosition();
    particles.spawnStars(hp.x, hp.y, hp.z, 9);
    showSpeechBubble(res.purchased ? `BOUGHT ${res.item.name.toUpperCase()}!` : `${res.item.name}!`);
    completeTodo('harbor_tailor');
  },
  onProjectBuilt: (proj) => {
    audio.playAudienceCheer();
    harborWorld.refreshProjectVisuals();
    harborWorld.refreshFarmVisuals();
    particles.spawnConfetti(seal.state.x, seal.state.y + 1.4, seal.state.z, 24);
    showSpeechBubble(`BUILT ${proj.name.toUpperCase()}!!`);
  },
});

const director = createCutsceneDirector({
  onUnlockAudio: () => audio.unlock(),
  onAdvanceBeep: () => audio.playMischiefPlink(),
  onGameplayStart: () => {
    gameplayHud.classList.remove('hidden');
    audio.playTodoChime();
  },
});

const sceneCtx = {
  seal,
  audio,
  particles,
  showSpeechBubble,
  completeTodo,
  cycleSealCoat,
  toggleSceneLighting,
  enterInterior,
  exitInterior,
  advanceNextDay,
  openModal: (tab) => ui.openModal(tab),
  refreshHud: () => ui.refreshHud(),
};

// =========================================================
// 5. INPUT HANDLING + SMOOTH MOUSE-DRAG 3D CAMERA ORBIT!
// =========================================================
const keys = {};

function flashActionBtn(actionName) {
  const btn = document.querySelector(`.act-btn[data-action="${actionName}"]`);
  if (!btn) return;
  btn.classList.add('active');
  setTimeout(() => btn.classList.remove('active'), 220);
}

function cycleSealCoat() {
  const coat = seal.cycleCoat();
  coatLabelEl.textContent = coat.name;
  audio.playMischiefPlink();
  const hp = seal.getHeadWorldPosition();
  particles.spawnStars(hp.x, hp.y, hp.z, 8);
  showSpeechBubble(`${coat.name}!`);
}

function toggleSceneLighting() {
  altLightingOn = !altLightingOn;
  applyWorldLighting();
  audio.playLampClick();
}

function triggerBark() {
  flashActionBtn('bark');
  seal.startAction('bark', {
    onBark: (word) => {
      audio.playBark();
      showSpeechBubble(word);
      const hp = seal.getHeadWorldPosition();
      particles.spawnNote(hp.x, hp.y, hp.z);
      activeWorld?.onBark?.(seal.state, sceneCtx);
    },
  });
}

function triggerInteract() {
  flashActionBtn('grab');
  const near = activeWorld?.findCustomInteractable?.(seal.state);
  if (near) {
    activeWorld.onCustomInteract?.(near, sceneCtx);
    return;
  }
  seal.startAction('boop');
  audio.playMischiefPlink();
  const hp = seal.getHeadWorldPosition();
  particles.spawnHearts(hp.x, hp.y, hp.z, 2);
}

function triggerNamedAction(name) {
  flashActionBtn(name);
  if (name === 'bark') return triggerBark();
  if (name === 'grab') return triggerInteract();
  if (name === 'callCat') {
    if (activeWorld?.callCompanion) activeWorld.callCompanion(seal.state, sceneCtx);
    else showSpeechBubble('Button is waiting outside in Harbor Town! 🐱');
    return;
  }

  seal.startAction(name);
  const s = seal.state;
  if (name === 'clap') particles.spawnHearts(s.x, s.y + 0.65, s.z, 3);
  else if (name === 'barrelRoll') {
    audio.playMischiefPlink();
    particles.spawnPuff(s.x, s.y, s.z, 6);
  } else if (name === 'banana') {
    audio.playMischiefPlink();
    if (s.mode === 'banana') showSpeechBubble('~ banana ~');
  } else if (name === 'spin') {
    audio.playJump(false);
    particles.spawnStars(s.x, s.y + 0.4, s.z, 6);
  } else if (name === 'blorb' && s.mode === 'blorb') {
    audio.playSnore();
    showSpeechBubble('blorb...');
  }
}

window.addEventListener('keydown', (e) => {
  const code = e.code;

  if (director.mode === 'cutscene') {
    if (code === 'Space' || code === 'Enter') {
      e.preventDefault();
      director.advanceShot();
    } else if (code === 'Escape') {
      director.finishCutscene();
    }
    return;
  }
  if (director.isBlockingGameplay()) return;

  if (code === 'Escape' && ui.isOpen()) {
    ui.closeModal();
    return;
  }
  if (ui.isOpen()) return;

  keys[code] = true;

  if (code === 'Space') {
    e.preventDefault();
    if (activeWorld?.boat?.piloted) {
      activeWorld.boat.piloted = false;
      seal.state.vy = 5.5;
      seal.state.grounded = false;
      audio.playJump(false);
      return;
    }
    seal.jump({
      onJump: () => {
        audio.playJump(false);
        particles.spawnPuff(seal.state.x, seal.state.y, seal.state.z, 5);
      },
      onWaterLeap: () => {
        audio.playSplash(true);
        audio.playJump(false);
        particles.spawnSplash(seal.state.x, seal.state.waterLevel, seal.state.z, 14, 1.15);
      },
      onBedBounce: () => {
        audio.playJump(true);
        particles.spawnStars(seal.state.x, seal.state.y + 0.4, seal.state.z, 8);
        showSpeechBubble('BOING!!');
      },
    });
  } else if (code === 'KeyE' || code === 'KeyH') triggerBark();
  else if (code === 'KeyF') triggerInteract();
  else if (code === 'KeyG') triggerNamedAction('callCat');
  else if (code === 'KeyJ') ui.openModal('board');
  else if (code === 'Digit1' || code === 'KeyB') triggerNamedAction('bellySlap');
  else if (code === 'Digit2' || code === 'KeyC') triggerNamedAction('clap');
  else if (code === 'Digit3' || code === 'KeyR') triggerNamedAction('barrelRoll');
  else if (code === 'Digit4' || code === 'KeyV') triggerNamedAction('banana');
  else if (code === 'Digit5' || code === 'KeyT') triggerNamedAction('spin');
  else if (code === 'Digit6' || code === 'KeyZ') triggerNamedAction('blorb');
  else if (code === 'KeyM') cycleSealCoat();
  else if (code === 'KeyL') toggleSceneLighting();
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Mouse Drag to Orbit 3D Camera + Quick Click to Pet Seal / Bark!
const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();

renderer.domElement.addEventListener('pointerdown', (e) => {
  if (ui.isOpen() || director.isBlockingGameplay()) return;
  camState.dragging = true;
  camState.dragMoved = false;
  camState.lastX = e.clientX;
  camState.lastY = e.clientY;
});

window.addEventListener('pointermove', (e) => {
  if (!camState.dragging) return;
  const dx = e.clientX - camState.lastX;
  const dy = e.clientY - camState.lastY;
  camState.lastX = e.clientX;
  camState.lastY = e.clientY;
  if (Math.hypot(dx, dy) > 2) camState.dragMoved = true;

  camState.targetYaw -= dx * 0.0068;
  const minPitch = activeWorld?.isInterior ? 0.35 : 0.2;
  const maxPitch = activeWorld?.isInterior ? 0.95 : 1.08;
  camState.targetPitch = THREE.MathUtils.clamp(camState.targetPitch + dy * 0.0055, minPitch, maxPitch);
});

window.addEventListener('pointerup', (e) => {
  if (!camState.dragging) return;
  camState.dragging = false;
  if (camState.dragMoved || ui.isOpen() || director.isBlockingGameplay()) return;

  if (e.button === 2) {
    triggerInteract();
    return;
  }

  pointerNDC.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointerNDC.y = -(e.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(pointerNDC, camera);
  const sealHits = raycaster.intersectObject(seal.root, true);
  if (sealHits.length > 0) {
    seal.triggerSquash(-3.5);
    particles.spawnHearts(seal.state.x, seal.state.y + 0.7, seal.state.z, 4);
    audio.playBark();
    showSpeechBubble('♥ ARF! ♥');
  } else {
    triggerBark();
  }
});
renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());

// Wire HUD buttons
document.querySelectorAll('.act-btn').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerNamedAction(btn.dataset.action);
  });
});
document.getElementById('btn-board').addEventListener('click', () => ui.openModal('board'));
document.getElementById('btn-tailor').addEventListener('click', () => ui.openModal('tailor'));
document.getElementById('btn-projects').addEventListener('click', () => ui.openModal('projects'));
document.getElementById('btn-next-day').addEventListener('click', () => advanceNextDay());
document.getElementById('btn-coat').addEventListener('click', () => cycleSealCoat());
document.getElementById('btn-lamp').addEventListener('click', () => toggleSceneLighting());
document.getElementById('btn-todo-toggle').addEventListener('click', () => todoCardEl.classList.toggle('collapsed'));

const audioEmojiEl = document.getElementById('audio-emoji');
const audioLabelEl = document.getElementById('audio-label');
document.getElementById('btn-audio').addEventListener('click', () => {
  const nextMuted = audio.setMuted(!audio.isMuted());
  audioEmojiEl.textContent = nextMuted ? '🔇' : '🔊';
  audioLabelEl.textContent = nextMuted ? 'Muted' : 'Sound';
});

// =========================================================
// 6. CAMERA-RELATIVE MOVEMENT, WATER SWIMMING & COLLISION
// =========================================================
const SEAL_RADIUS = 0.44;
const GRAVITY = 16.5;

function getWaterZoneAt(x, z) {
  if (!activeWorld) return null;
  for (const w of activeWorld.waterZones) {
    if (x >= w.minX && x <= w.maxX && z >= w.minZ && z <= w.maxZ) return w;
  }
  return null;
}

function getSurfaceUnder(x, z, currentY) {
  const water = getWaterZoneAt(x, z);
  let highest = water ? water.floorY : 0;
  let surfaceObj = null;

  for (const s of activeWorld.surfaces) {
    if (!s.walkable) continue;
    if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) {
      if (currentY >= s.height - 0.55 && s.height > highest) {
        highest = s.height;
        surfaceObj = s;
      }
    }
  }
  return { height: highest, surface: surfaceObj, water };
}

function resolveSolidCollisions(x, z, y, radius) {
  let nx = x;
  let nz = z;
  const limit = activeWorld.ROOM_HALF - radius;
  nx = THREE.MathUtils.clamp(nx, -limit, limit);
  nz = THREE.MathUtils.clamp(nz, -limit, limit);

  for (const s of activeWorld.surfaces) {
    if (s.walkable && y >= s.height - 0.55) continue;
    const closestX = THREE.MathUtils.clamp(nx, s.minX, s.maxX);
    const closestZ = THREE.MathUtils.clamp(nz, s.minZ, s.maxZ);
    const dx = nx - closestX;
    const dz = nz - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      if (distSq > 0.00001) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        nx += (dx / dist) * push;
        nz += (dz / dist) * push;
      } else {
        const dL = Math.abs(nx - s.minX);
        const dR = Math.abs(s.maxX - nx);
        const dT = Math.abs(nz - s.minZ);
        const dB = Math.abs(s.maxZ - nz);
        const m = Math.min(dL, dR, dT, dB);
        if (m === dL) nx = s.minX - radius;
        else if (m === dR) nx = s.maxX + radius;
        else if (m === dT) nz = s.minZ - radius;
        else nz = s.maxZ + radius;
      }
    }
  }
  return { x: nx, z: nz };
}

/**
 * Computes camera-relative world movement direction from WASD so steering
 * ALWAYS matches whatever angle you orbited the 3D camera to!
 */
function readCameraRelativeInput() {
  if (ui.isOpen() || director.isBlockingGameplay() || transitioning) {
    return { moveX: 0, moveZ: 0, slide: false };
  }
  let fwd = 0;
  let right = 0;
  if (keys['KeyW'] || keys['ArrowUp']) fwd += 1;
  if (keys['KeyS'] || keys['ArrowDown']) fwd -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) right += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) right -= 1;

  // Forward vector from camera toward target on XZ plane
  const camFwdX = -Math.sin(camState.yaw);
  const camFwdZ = -Math.cos(camState.yaw);
  const camRightX = Math.cos(camState.yaw);
  const camRightZ = -Math.sin(camState.yaw);

  let moveX = camFwdX * fwd + camRightX * right;
  let moveZ = camFwdZ * fwd + camRightZ * right;
  const len = Math.hypot(moveX, moveZ);
  if (len > 1) {
    moveX /= len;
    moveZ /= len;
  }

  return { moveX, moveZ, slide: Boolean(keys['ShiftLeft'] || keys['ShiftRight']) };
}

function updateSealPhysics(dt, moveInput) {
  const s = seal.state;
  const { moveX, moveZ, slide: wantsSlide } = moveInput;
  const moveLen = Math.hypot(moveX, moveZ);

  if (activeWorld?.boat?.piloted) return { moveX: 0, moveZ: 0, slide: false };

  if (s.mode === 'barrelRoll') {
    const rollSpeed = 3.8;
    s.vx = THREE.MathUtils.lerp(s.vx, s.rollDirX * rollSpeed, 1 - Math.exp(-8 * dt));
    s.vz = THREE.MathUtils.lerp(s.vz, s.rollDirZ * rollSpeed, 1 - Math.exp(-8 * dt));
  } else if (s.mode === 'spin') {
    s.vx *= Math.exp(-6 * dt);
    s.vz *= Math.exp(-6 * dt);
  } else {
    const maxSpeed = s.inWater ? 4.6 : wantsSlide && s.grounded ? 5.9 : 3.6;
    const accel = s.inWater ? 6.5 : wantsSlide ? 4.8 : 11.5;
    s.vx = THREE.MathUtils.lerp(s.vx, moveX * maxSpeed, 1 - Math.exp(-accel * dt));
    s.vz = THREE.MathUtils.lerp(s.vz, moveZ * maxSpeed, 1 - Math.exp(-accel * dt));

    if (moveLen > 0.08) {
      s.targetYaw = Math.atan2(moveX, moveZ);
      let diff = s.targetYaw - s.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      s.yaw += diff * (1 - Math.exp(-12 * dt));
    }
  }

  const resolved = resolveSolidCollisions(s.x + s.vx * dt, s.z + s.vz * dt, s.y, SEAL_RADIUS);
  s.x = resolved.x;
  s.z = resolved.z;

  const under = getSurfaceUnder(s.x, s.z, s.y);
  s.groundHeight = under.height;

  const wasInWater = s.inWater;
  const isOverOpenWater = Boolean(under.water && !under.surface);
  const floatY = under.water ? under.water.surfaceY - 0.16 : -99;

  if (isOverOpenWater && s.y <= floatY + 0.14) {
    s.inWater = true;
    s.waterLevel = under.water.surfaceY;
    s.grounded = false;
    s.onBed = false;

    if (!wasInWater) {
      const impact = Math.abs(s.vy);
      audio.playSplash(impact > 2.2);
      particles.spawnSplash(s.x, under.water.surfaceY, s.z, impact > 2.5 ? 16 : 9, Math.min(1.4, 0.75 + impact * 0.14));
      seal.triggerSquash(-Math.min(5.5, 2.0 + impact * 0.6));
    }

    const depth = floatY - s.y;
    s.vy += (depth * 24.0 - s.vy * 6.5) * dt;
    s.y += s.vy * dt;
    if (s.y < under.water.floorY) {
      s.y = under.water.floorY;
      s.vy = Math.max(0, s.vy);
    }
  } else {
    s.inWater = false;
    if (!s.grounded || s.y > under.height + 0.01) {
      s.vy -= GRAVITY * dt;
      s.y += s.vy * dt;
      s.grounded = false;

      if (s.y <= under.height) {
        const impact = Math.abs(s.vy);
        s.y = under.height;
        s.vy = 0;
        s.grounded = true;
        s.onBed = under.surface?.bouncy ?? false;
        if (impact > 1.5) {
          seal.triggerSquash(-Math.min(7.5, impact * 1.1));
          particles.spawnPuff(s.x, s.y, s.z, 5);
        }
      }
    } else {
      s.y = under.height;
      s.onBed = under.surface?.bouncy ?? false;
    }
  }

  if (s.mode === 'slide' && Math.hypot(s.vx, s.vz) > 2.2 && Math.random() < dt * 14) {
    particles.spawnPuff(s.x - Math.sin(s.yaw) * 0.4, s.y, s.z - Math.cos(s.yaw) * 0.4, 1, 0xfff3c4, 0.5);
  } else if (s.mode === 'barrelRoll' && Math.random() < dt * 12) {
    particles.spawnPuff(s.x, s.y, s.z, 1, 0xfff8ec, 0.7);
  } else if (s.inWater && Math.random() < dt * 5) {
    particles.spawnBubbles(s.x, s.y + 0.15, s.z, 1);
  }

  return moveInput;
}

// Boot into Harbor Town behind the Live 3D Title Screen!
mountWorld(harborWorld);
renderTodos();
director.showTitleScreen();

// =========================================================
// 7. MAIN GAME LOOP
// =========================================================
const contextPillEl = document.getElementById('context-pill');
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  const rawMove = readCameraRelativeInput();
  const animInput = updateSealPhysics(dt, rawMove);

  seal.updateAnimation(dt, elapsed, animInput, {
    onGallumphStep: () => {
      audio.playGallumphNote();
      particles.spawnPuff(seal.state.x, seal.state.y, seal.state.z, 2, 0xfff8ec, 0.45);
    },
    onSwimStroke: (activeSwim) => {
      particles.spawnRipple(seal.state.x, seal.state.waterLevel + 0.03, seal.state.z, activeSwim ? 1.0 : 0.65);
      if (activeSwim) {
        audio.playSplash(false);
        particles.spawnBubbles(seal.state.x, seal.state.y + 0.1, seal.state.z, 2);
      }
    },
    onBellySlapBeat: () => {
      audio.playBellySlap();
      const hp = seal.getHeadWorldPosition();
      if (Math.random() < 0.55) particles.spawnNote(hp.x, hp.y, hp.z);
      else particles.spawnHearts(hp.x, hp.y, hp.z, 1);
    },
    onClapBeat: () => {
      audio.playClap();
      const hp = seal.getHeadWorldPosition();
      particles.spawnHearts(hp.x, hp.y + 0.1, hp.z, 2);
    },
    onSnore: () => {
      audio.playSnore();
      const hp = seal.getHeadWorldPosition();
      particles.spawnZzz(hp.x, hp.y + 0.05, hp.z);
    },
  });

  activeWorld.update(dt, elapsed, seal.state, sceneCtx, rawMove);
  particles.update(dt);

  if (!director.isBlockingGameplay()) {
    const near = activeWorld.findCustomInteractable?.(seal.state);
    if (near) {
      contextPillEl.textContent = near.label;
      contextPillEl.classList.remove('hidden');
    } else {
      contextPillEl.classList.add('hidden');
    }
  }

  // Camera Control: Title/Cutscene Director OR Smooth Free 3D Third-Person Orbit!
  if (!director.updateCamera(dt, camera)) {
    const smooth = 1 - Math.exp(-8.5 * dt);
    camState.yaw = THREE.MathUtils.lerp(camState.yaw, camState.targetYaw, smooth);
    camState.pitch = THREE.MathUtils.lerp(camState.pitch, camState.targetPitch, smooth);
    camState.distance = THREE.MathUtils.lerp(camState.distance, camState.targetDistance, smooth);

    const desiredLookX = activeWorld.isInterior ? seal.state.x * 0.45 : seal.state.x;
    const desiredLookY = seal.state.y + 0.72;
    const desiredLookZ = activeWorld.isInterior ? seal.state.z * 0.45 : seal.state.z;
    camState.lookAt.x = THREE.MathUtils.lerp(camState.lookAt.x, desiredLookX, 1 - Math.exp(-6.5 * dt));
    camState.lookAt.y = THREE.MathUtils.lerp(camState.lookAt.y, desiredLookY, 1 - Math.exp(-6.5 * dt));
    camState.lookAt.z = THREE.MathUtils.lerp(camState.lookAt.z, desiredLookZ, 1 - Math.exp(-6.5 * dt));

    const horiz = Math.cos(camState.pitch) * camState.distance;
    const vert = Math.sin(camState.pitch) * camState.distance;
    camera.position.set(
      camState.lookAt.x + Math.sin(camState.yaw) * horiz,
      camState.lookAt.y + vert,
      camState.lookAt.z + Math.cos(camState.yaw) * horiz
    );
    camera.lookAt(camState.lookAt);
  }

  renderer.render(scene, camera);
}

animate();
