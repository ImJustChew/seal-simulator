import * as THREE from 'three';
import './style.css';
import { PALETTE } from './materials.js';
import { createBedroom } from './bedroom.js';
import { createBeachScene } from './scenes/beach.js';
import { createAquariumScene } from './scenes/aquarium.js';
import { createHarborScene } from './scenes/harbor.js';
import { createSeal } from './seal.js';
import { createParticleSystem } from './particles.js';
import { createSoundscape } from './audio.js';
import { createEconomy } from './economy.js';
import { createSealMailUI } from './ui.js';

// =========================================================
// 1. RENDERER, SCENE & TRUE ISOMETRIC ORTHOGRAPHIC CAMERA
// =========================================================
const container = document.getElementById('canvas-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(PALETTE.bgMorning);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
container.appendChild(renderer.domElement);

let zoomFrustum = 13.0;
const aspect = window.innerWidth / window.innerHeight;
const camera = new THREE.OrthographicCamera(
  (-zoomFrustum * aspect) / 2,
  (zoomFrustum * aspect) / 2,
  zoomFrustum / 2,
  -zoomFrustum / 2,
  -45,
  95
);

const ISO_OFFSET = new THREE.Vector3(18, 17.2, 18);
const cameraFocus = new THREE.Vector3(0, 0.6, 0);
camera.position.copy(cameraFocus).add(ISO_OFFSET);
camera.lookAt(cameraFocus);

function updateCameraProjection() {
  const a = window.innerWidth / window.innerHeight;
  camera.left = (-zoomFrustum * a) / 2;
  camera.right = (zoomFrustum * a) / 2;
  camera.top = zoomFrustum / 2;
  camera.bottom = -zoomFrustum / 2;
  camera.updateProjectionMatrix();
}

window.addEventListener('resize', () => {
  renderer.setSize(window.innerWidth, window.innerHeight);
  updateCameraProjection();
});

window.addEventListener(
  'wheel',
  (e) => {
    if (ui?.isOpen()) return;
    zoomFrustum = THREE.MathUtils.clamp(zoomFrustum + e.deltaY * 0.009, 6.2, 22.0);
    updateCameraProjection();
  },
  { passive: true }
);

// =========================================================
// 2. WARM STORYBOOK LIGHTING
// =========================================================
const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0xd9c2a8, 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff5dc, 1.6);
sunLight.position.set(-14, 22, 11);
sunLight.castShadow = true;
sunLight.shadow.mapSize.width = 2048;
sunLight.shadow.mapSize.height = 2048;
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 65;
sunLight.shadow.camera.left = -20;
sunLight.shadow.camera.right = 20;
sunLight.shadow.camera.top = 20;
sunLight.shadow.camera.bottom = -20;
sunLight.shadow.bias = -0.0005;
sunLight.shadow.normalBias = 0.03;
scene.add(sunLight);

const fillLight = new THREE.DirectionalLight(0xffe6cc, 0.36);
fillLight.position.set(12, 10, 14);
scene.add(fillLight);

// =========================================================
// 3. SEAL, ECONOMY, PARTICLES, AUDIO & MULTI-SCENE MANAGER
// =========================================================
const economy = createEconomy();
const seal = createSeal(scene);
const particles = createParticleSystem(scene);
const audio = createSoundscape();

// Apply persisted Button & Flipper Tailor outfits right on boot!
seal.setOutfits(economy.state.equipped);

const SCENE_FACTORIES = {
  harbor: () => createHarborScene(economy),
  bedroom: createBedroom,
  beach: createBeachScene,
  aquarium: createAquariumScene,
};

const completedTodos = new Set();
const sceneCache = {};
let activeWorld = null;
let altLightingOn = false;
let launchedFromPier = false;

const subtitleEl = document.getElementById('scene-subtitle');
const todoListEl = document.getElementById('todo-list');
const todoCountEl = document.getElementById('todo-count');
const todoCardEl = document.getElementById('todo-card');
const coatLabelEl = document.getElementById('coat-label');
const lampLabelEl = document.getElementById('lamp-label');
const grabLabelEl = document.getElementById('grab-label');

function renderTodos() {
  if (!activeWorld) return;
  todoListEl.innerHTML = '';
  let doneCount = 0;
  activeWorld.todos.forEach((item) => {
    const isDone = completedTodos.has(item.id);
    if (isDone) doneCount++;
    const li = document.createElement('li');
    li.className = `todo-item${isDone ? ' done' : ''}`;
    li.innerHTML = `<span class="todo-check">${isDone ? '✓' : '○'}</span><span class="todo-text">${item.text}</span>`;
    todoListEl.appendChild(li);
  });
  todoCountEl.textContent = `${doneCount}/${activeWorld.todos.length}`;
}

function completeTodo(id) {
  if (!activeWorld) return;
  const exists = activeWorld.todos.some((t) => t.id === id);
  if (!exists || completedTodos.has(id)) return;
  completedTodos.add(id);
  renderTodos();
  audio.playTodoChime();
  const pos = seal.getHeadWorldPosition();
  particles.spawnHearts(pos.x, pos.y + 0.15, pos.z, 5);
  particles.spawnStars(pos.x, pos.y + 0.2, pos.z, 6);
}

function applyWorldLighting() {
  if (!activeWorld) return;
  const preset = activeWorld.getLighting(altLightingOn);
  scene.background.setHex(preset.bg);
  sunLight.color.setHex(preset.sunColor);
  sunLight.intensity = preset.sunIntensity;
  hemiLight.color.setHex(preset.hemiSky);
  hemiLight.groundColor.setHex(preset.hemiGround);
  hemiLight.intensity = preset.hemiIntensity;
  lampLabelEl.textContent = preset.modeLabel;
}

// =========================================================
// 4. FLOATING SPEECH BUBBLES & SEAL MAIL MODAL UI
// =========================================================
const speechLayer = document.getElementById('speech-layer');

function showSpeechBubble(text, worldPos = null) {
  const pos = worldPos ? worldPos.clone() : seal.getHeadWorldPosition();
  pos.y += 0.55;
  const projected = pos.project(camera);
  const sx = (projected.x * 0.5 + 0.5) * window.innerWidth;
  const sy = (-projected.y * 0.5 + 0.5) * window.innerHeight;

  const bubble = document.createElement('div');
  bubble.className = 'speech-bubble';
  bubble.textContent = text;
  bubble.style.left = `${sx}px`;
  bubble.style.top = `${sy}px`;
  speechLayer.appendChild(bubble);

  setTimeout(() => {
    bubble.remove();
  }, 1150);
}

const ui = createSealMailUI(economy, {
  onJobAccepted: (job) => {
    audio.playStageBell();
    showSpeechBubble(`ACCEPTED: ${job.badge.toUpperCase()}!`);
    if (activeWorld?.id !== 'harbor') switchScene('harbor');
  },
  onJobAbandoned: () => {
    seal.setNoseCargo(null);
    activeWorld?.boat?.setCargoCount?.(0);
  },
  onBoardRefreshed: () => {
    audio.playMischiefPlink();
  },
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
    activeWorld?.refreshProjectVisuals?.();
    activeWorld?.refreshFarmVisuals?.();
    particles.spawnConfetti(seal.state.x, seal.state.y + 1.4, seal.state.z, 24);
    showSpeechBubble(`BUILT ${proj.name.toUpperCase()}!!`);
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
  openModal: (tab) => ui.openModal(tab),
  refreshHud: () => ui.refreshHud(),
  markPierLaunch: () => {
    launchedFromPier = true;
  },
};

function switchScene(sceneId) {
  if (!SCENE_FACTORIES[sceneId]) return;
  if (activeWorld && activeWorld.id === sceneId) return;

  if (activeWorld) {
    if (activeWorld.boat) activeWorld.boat.piloted = false;
    if (seal.state.heldProp) {
      const p = seal.state.heldProp;
      p.held = false;
      activeWorld.roomGroup.add(p.mesh);
      p.mesh.position.set(seal.state.x, p.baseY, seal.state.z);
    }
    if (seal.state.wornProp) {
      const p = seal.state.wornProp;
      p.held = false;
      activeWorld.roomGroup.add(p.mesh);
      p.mesh.position.set(seal.state.x, p.baseY, seal.state.z);
    }
    scene.remove(activeWorld.roomGroup);
  }

  particles.clear();

  if (!sceneCache[sceneId]) {
    sceneCache[sceneId] = SCENE_FACTORIES[sceneId]();
  }
  activeWorld = sceneCache[sceneId];
  scene.add(activeWorld.roomGroup);

  altLightingOn = false;
  launchedFromPier = false;
  applyWorldLighting();

  // Slightly wider default zoom for the expansive Harbor Town!
  zoomFrustum = sceneId === 'harbor' ? 14.5 : 11.4;
  updateCameraProjection();

  const sp = activeWorld.spawn;
  seal.resetToSpawn(sp.x, sp.y, sp.z, sp.yaw);
  grabLabelEl.textContent = 'Act';
  subtitleEl.textContent = activeWorld.subtitle;

  document.querySelectorAll('.scene-tab').forEach((tab) => {
    const isAct = tab.dataset.scene === sceneId;
    tab.classList.toggle('active', isAct);
    tab.setAttribute('aria-selected', String(isAct));
  });

  renderTodos();
  ui.refreshHud();
  particles.spawnStars(sp.x, sp.y + 0.6, sp.z, 8);
}

// =========================================================
// 5. INPUT HANDLING & ACTIONS
// =========================================================
const keys = {};
const welcomeToast = document.getElementById('welcome-toast');
let welcomed = false;

function dismissWelcome() {
  if (welcomed) return;
  welcomed = true;
  audio.unlock();
  welcomeToast.classList.add('fade-out');
}

function flashActionBtn(actionName) {
  const btn = document.querySelector(`.act-btn[data-action="${actionName}"]`);
  if (!btn) return;
  btn.classList.add('active');
  setTimeout(() => btn.classList.remove('active'), 220);
}

function cycleSealCoat() {
  dismissWelcome();
  const coat = seal.cycleCoat();
  coatLabelEl.textContent = coat.name;
  audio.playMischiefPlink();
  const hp = seal.getHeadWorldPosition();
  particles.spawnStars(hp.x, hp.y, hp.z, 8);
  showSpeechBubble(`${coat.name}!`);
}

function toggleSceneLighting() {
  dismissWelcome();
  altLightingOn = !altLightingOn;
  applyWorldLighting();
  audio.playLampClick();
  activeWorld?.onLightingToggled?.(altLightingOn, sceneCtx);
}

function triggerBark() {
  dismissWelcome();
  flashActionBtn('bark');
  seal.startAction('bark', {
    onBark: (word) => {
      audio.playBark();
      showSpeechBubble(word);
      const hp = seal.getHeadWorldPosition();
      particles.spawnNote(hp.x, hp.y, hp.z);

      activeWorld?.onBark?.(seal.state, sceneCtx);

      const s = seal.state;
      activeWorld?.props.forEach((p) => {
        if (p.held) return;
        const dx = p.mesh.position.x - s.x;
        const dz = p.mesh.position.z - s.z;
        const d = Math.hypot(dx, dz);
        if (d < 2.1 && d > 0.01) {
          p.vy = Math.max(p.vy, 2.2);
          p.vx += (dx / d) * 1.1;
          p.vz += (dz / d) * 1.1;
          if (p.squeaky) audio.playSqueak();
        }
      });
    },
  });
}

function findNearestInteractable() {
  if (!activeWorld) return null;
  const s = seal.state;

  const custom = activeWorld.findCustomInteractable?.(s);
  if (custom) return custom;

  const forwardX = Math.sin(s.yaw);
  const forwardZ = Math.cos(s.yaw);
  const noseX = s.x + forwardX * 0.55;
  const noseZ = s.z + forwardZ * 0.55;

  let bestProp = null;
  let bestDist = 1.28;
  for (const p of activeWorld.props) {
    if (p.held || !p.grabbable) continue;
    const d = Math.hypot(p.mesh.position.x - noseX, p.mesh.position.z - noseZ);
    if (d < bestDist) {
      bestDist = d;
      bestProp = p;
    }
  }
  if (bestProp) {
    return {
      type: 'prop',
      prop: bestProp,
      label: bestProp.wearable
        ? `Press F to wear ${bestProp.name}`
        : `Press F to grab ${bestProp.name}`,
    };
  }
  return null;
}

function triggerGrabOrBoop() {
  dismissWelcome();
  flashActionBtn('grab');
  const s = seal.state;

  if (s.heldProp) {
    const p = s.heldProp;
    s.heldProp = null;
    p.held = false;
    const worldPos = new THREE.Vector3();
    p.mesh.getWorldPosition(worldPos);
    activeWorld.roomGroup.attach(p.mesh);
    p.mesh.position.copy(worldPos);
    p.vx = Math.sin(s.yaw) * 2.2;
    p.vz = Math.cos(s.yaw) * 2.2;
    p.vy = 2.0;
    audio.playMischiefPlink();
    grabLabelEl.textContent = 'Act';
    return;
  }

  const target = findNearestInteractable();
  if (target && target.type !== 'prop') {
    activeWorld.onCustomInteract?.(target, sceneCtx);
    return;
  }

  if (target?.type === 'prop') {
    const p = target.prop;
    if (p.wearable) {
      if (s.wornProp === p) return;
      if (s.wornProp) {
        const old = s.wornProp;
        old.held = false;
        activeWorld.roomGroup.add(old.mesh);
        old.mesh.position.set(s.x, old.baseY, s.z);
      }
      p.held = true;
      s.wornProp = p;
      seal.hatSocket.add(p.mesh);
      p.mesh.position.set(0, 0, 0);
      p.mesh.rotation.set(0, 0, 0);
      audio.playTodoChime();
      particles.spawnStars(s.x, s.y + 0.9, s.z, 9);
      showSpeechBubble('SO FANCY!');
      activeWorld.onPropWorn?.(p, sceneCtx);
      return;
    }

    p.held = true;
    s.heldProp = p;
    seal.mouthSocket.add(p.mesh);
    p.mesh.position.set(0, 0, 0);
    p.mesh.rotation.set(0, Math.PI / 2, 0);
    if (p.squeaky) audio.playSqueak();
    else audio.playMischiefPlink();
    particles.spawnHearts(s.x, s.y + 0.65, s.z, 3);
    grabLabelEl.textContent = 'Drop';

    if (p.id.toLowerCase().includes('fibsh')) showSpeechBubble('GOT FIBSH!');
    else if (p.squeaky) showSpeechBubble('SQUEAK!');
    activeWorld.onPropGrabbed?.(p, sceneCtx);
    return;
  }

  seal.startAction('boop');
  audio.playMischiefPlink();
  const hp = seal.getHeadWorldPosition();
  particles.spawnHearts(hp.x, hp.y, hp.z, 2);
}

function triggerNamedAction(name) {
  dismissWelcome();
  flashActionBtn(name);

  if (name === 'bark') {
    triggerBark();
    return;
  }
  if (name === 'grab') {
    triggerGrabOrBoop();
    return;
  }
  if (name === 'callCat') {
    if (activeWorld?.callCompanion) {
      activeWorld.callCompanion(seal.state, sceneCtx);
    } else {
      showSpeechBubble('Visit Harbor Town to hang with Button the Cat! 🐱');
    }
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
  } else if (name === 'blorb') {
    if (s.mode === 'blorb') {
      audio.playSnore();
      showSpeechBubble('blorb...');
    }
  }

  activeWorld?.onTrickPerformed?.(name, s, sceneCtx);
}

window.addEventListener('keydown', (e) => {
  dismissWelcome();
  const code = e.code;

  if (code === 'Escape' && ui.isOpen()) {
    ui.closeModal();
    return;
  }
  if (ui.isOpen()) return;

  keys[code] = true;

  if (code === 'Space') {
    e.preventDefault();
    if (activeWorld?.boat?.piloted) {
      // Leap stylishly off the cargo boat straight into the harbor!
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
        activeWorld?.triggerBedBounce?.(1.3);
        audio.playJump(true);
        particles.spawnStars(seal.state.x, seal.state.y + 0.4, seal.state.z, 8);
        showSpeechBubble('BOING!!');
        if (activeWorld?.id === 'bedroom') completeTodo('bedBounce');
        if (activeWorld?.id === 'beach') launchedFromPier = true;
      },
    });
  } else if (code === 'KeyE' || code === 'KeyH') {
    triggerBark();
  } else if (code === 'KeyF') {
    triggerGrabOrBoop();
  } else if (code === 'KeyG') {
    triggerNamedAction('callCat');
  } else if (code === 'KeyJ') {
    ui.openModal('board');
  } else if (code === 'Digit1' || code === 'KeyB') {
    triggerNamedAction('bellySlap');
  } else if (code === 'Digit2' || code === 'KeyC') {
    triggerNamedAction('clap');
  } else if (code === 'Digit3' || code === 'KeyR') {
    triggerNamedAction('barrelRoll');
  } else if (code === 'Digit4' || code === 'KeyV') {
    triggerNamedAction('banana');
  } else if (code === 'Digit5' || code === 'KeyT') {
    triggerNamedAction('spin');
  } else if (code === 'Digit6' || code === 'KeyZ') {
    triggerNamedAction('blorb');
  } else if (code === 'KeyM') {
    cycleSealCoat();
  } else if (code === 'KeyL') {
    toggleSceneLighting();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

// Wire up HUD buttons
document.querySelectorAll('.scene-tab').forEach((tab) => {
  tab.addEventListener('click', (e) => {
    e.stopPropagation();
    dismissWelcome();
    audio.playTodoChime();
    switchScene(tab.dataset.scene);
  });
});

document.querySelectorAll('.act-btn').forEach((btn) => {
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    triggerNamedAction(btn.dataset.action);
  });
});

document.getElementById('btn-board').addEventListener('click', (e) => {
  e.stopPropagation();
  dismissWelcome();
  ui.openModal('board');
});

document.getElementById('btn-tailor').addEventListener('click', (e) => {
  e.stopPropagation();
  dismissWelcome();
  ui.openModal('tailor');
});

document.getElementById('btn-projects').addEventListener('click', (e) => {
  e.stopPropagation();
  dismissWelcome();
  ui.openModal('projects');
});

document.getElementById('btn-next-day').addEventListener('click', (e) => {
  e.stopPropagation();
  dismissWelcome();
  const res = economy.advanceDay();
  activeWorld?.refreshFarmVisuals?.();
  ui.refreshHud();
  audio.playTodoChime();
  const extra = res.marketBonus > 0 ? ` (+${res.marketBonus} 🐚 market!)` : '';
  const grown = res.grewCount > 0 ? ` ${res.grewCount} crops ripened!` : '';
  showSpeechBubble(`GOOD MORNING DAY ${res.day}!${grown}${extra}`);
});

document.getElementById('btn-coat').addEventListener('click', (e) => {
  e.stopPropagation();
  cycleSealCoat();
});

document.getElementById('btn-lamp').addEventListener('click', (e) => {
  e.stopPropagation();
  toggleSceneLighting();
});

const audioEmojiEl = document.getElementById('audio-emoji');
const audioLabelEl = document.getElementById('audio-label');
document.getElementById('btn-audio').addEventListener('click', (e) => {
  e.stopPropagation();
  dismissWelcome();
  const nextMuted = audio.setMuted(!audio.isMuted());
  audioEmojiEl.textContent = nextMuted ? '🔇' : '🔊';
  audioLabelEl.textContent = nextMuted ? 'Muted' : 'Sound';
});

document.getElementById('btn-todo-toggle').addEventListener('click', (e) => {
  e.stopPropagation();
  todoCardEl.classList.toggle('collapsed');
});

const raycaster = new THREE.Raycaster();
const pointerNDC = new THREE.Vector2();
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (ui.isOpen()) return;
  dismissWelcome();
  if (e.button === 2) {
    triggerGrabOrBoop();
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

// =========================================================
// 6. SEAL PHYSICS, WATER SWIMMING & COLLISION ENGINE
// =========================================================
const SEAL_RADIUS = 0.44;
const GRAVITY = 16.5;

function getWaterZoneAt(x, z) {
  if (!activeWorld) return null;
  for (const w of activeWorld.waterZones) {
    if (x >= w.minX && x <= w.maxX && z >= w.minZ && z <= w.maxZ) {
      return w;
    }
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
        const dLeft = Math.abs(nx - s.minX);
        const dRight = Math.abs(s.maxX - nx);
        const dTop = Math.abs(nz - s.minZ);
        const dBot = Math.abs(s.maxZ - nz);
        const m = Math.min(dLeft, dRight, dTop, dBot);
        if (m === dLeft) nx = s.minX - radius;
        else if (m === dRight) nx = s.maxX + radius;
        else if (m === dTop) nz = s.minZ - radius;
        else nz = s.maxZ + radius;
      }

      if (s.id === 'plant') activeWorld.triggerPlantSway?.(0.7);
    }
  }

  return { x: nx, z: nz };
}

function readMoveInput() {
  if (ui.isOpen()) return { moveX: 0, moveZ: 0, slide: false };
  let inUp = 0;
  let inRight = 0;
  if (keys['KeyW'] || keys['ArrowUp']) inUp += 1;
  if (keys['KeyS'] || keys['ArrowDown']) inUp -= 1;
  if (keys['KeyD'] || keys['ArrowRight']) inRight += 1;
  if (keys['KeyA'] || keys['ArrowLeft']) inRight -= 1;

  const invSqrt2 = Math.SQRT1_2;
  let moveX = (-inUp + inRight) * invSqrt2;
  let moveZ = (-inUp - inRight) * invSqrt2;
  const moveLen = Math.hypot(moveX, moveZ);
  if (moveLen > 1) {
    moveX /= moveLen;
    moveZ /= moveLen;
  }
  const slide = Boolean(keys['ShiftLeft'] || keys['ShiftRight']);
  return { moveX, moveZ, slide };
}

function updateSealPhysics(dt, moveInput) {
  const s = seal.state;
  const { moveX, moveZ, slide: wantsSlide } = moveInput;
  const moveLen = Math.hypot(moveX, moveZ);

  // When captaining the Puddle Post boat, boat physics control position!
  if (activeWorld?.boat?.piloted) {
    return { moveX: 0, moveZ: 0, slide: false };
  }

  if (s.mode === 'barrelRoll') {
    const rollSpeed = 3.8;
    s.vx = THREE.MathUtils.lerp(s.vx, s.rollDirX * rollSpeed, 1 - Math.exp(-8 * dt));
    s.vz = THREE.MathUtils.lerp(s.vz, s.rollDirZ * rollSpeed, 1 - Math.exp(-8 * dt));
  } else if (s.mode === 'spin') {
    s.vx *= Math.exp(-6 * dt);
    s.vz *= Math.exp(-6 * dt);
  } else {
    const maxSpeed = s.inWater ? 4.6 : wantsSlide && s.grounded ? 5.8 : 3.45;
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

      if (launchedFromPier && activeWorld.id === 'beach') {
        launchedFromPier = false;
        showSpeechBubble('SPLASH DIVE!!');
        completeTodo('pierDive');
      }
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
        if (under.surface?.id !== 'pier') launchedFromPier = false;

        if (impact > 1.5) {
          seal.triggerSquash(-Math.min(7.5, impact * 1.1));
          particles.spawnPuff(s.x, s.y, s.z, 5);
          if (under.surface?.id === 'bed') {
            activeWorld.triggerBedBounce?.(Math.min(1.4, impact * 0.18));
            completeTodo('bedBounce');
          }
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

function updatePropPhysics(dt) {
  if (!activeWorld) return;
  const s = seal.state;
  const sealSpeed = Math.hypot(s.vx, s.vz);

  for (const p of activeWorld.props) {
    if (p.held) continue;

    const dx = p.mesh.position.x - s.x;
    const dz = p.mesh.position.z - s.z;
    const dy = Math.abs(p.mesh.position.y - (s.y + 0.25));
    const minDist = SEAL_RADIUS + p.radius;
    const dist = Math.hypot(dx, dz);

    if (dist < minDist && dist > 0.001 && dy < 0.8) {
      const nx = dx / dist;
      const nz = dz / dist;
      const overlap = minDist - dist;
      p.mesh.position.x += nx * overlap * 0.85;
      p.mesh.position.z += nz * overlap * 0.85;

      const kick = Math.max(1.8, sealSpeed * (s.mode === 'barrelRoll' ? 1.8 : 1.25));
      p.vx += nx * kick * 0.48;
      p.vz += nz * kick * 0.48;
      if (p.vy < 0.6 && kick > 2.0) {
        p.vy = p.rollable ? 1.3 : 1.9;
        if (p.squeaky) audio.playSqueak();
        else audio.playMischiefPlink();
      }
      p.angVel += (Math.random() - 0.5) * 6;
      activeWorld.onPropBumped?.(p, sceneCtx);
    }

    p.mesh.position.x += p.vx * dt;
    p.mesh.position.z += p.vz * dt;

    const water = getWaterZoneAt(p.mesh.position.x, p.mesh.position.z);
    const surf = getSurfaceUnder(p.mesh.position.x, p.mesh.position.z, p.mesh.position.y);
    const floorY =
      water && !surf.surface
        ? water.surfaceY + p.radius * 0.25
        : surf.surface
          ? surf.height + p.radius * 0.5
          : p.baseY;

    p.vy -= GRAVITY * dt;
    p.mesh.position.y += p.vy * dt;

    if (p.mesh.position.y <= floorY) {
      p.mesh.position.y = floorY;
      if (Math.abs(p.vy) > 1.2) {
        p.vy = -p.vy * (p.rollable ? 0.55 : 0.32);
      } else {
        p.vy = 0;
      }
    }

    const lim = activeWorld.ROOM_HALF - p.radius;
    if (p.mesh.position.x < -lim) {
      p.mesh.position.x = -lim;
      p.vx = Math.abs(p.vx) * 0.6;
    } else if (p.mesh.position.x > lim) {
      p.mesh.position.x = lim;
      p.vx = -Math.abs(p.vx) * 0.6;
    }
    if (p.mesh.position.z < -lim) {
      p.mesh.position.z = -lim;
      p.vz = Math.abs(p.vz) * 0.6;
    } else if (p.mesh.position.z > lim) {
      p.mesh.position.z = lim;
      p.vz = -Math.abs(p.vz) * 0.6;
    }

    const drag = p.rollable ? 1.6 : 4.5;
    p.vx *= Math.exp(-drag * dt);
    p.vz *= Math.exp(-drag * dt);
    if (p.rollable) {
      p.mesh.rotation.x += p.vz * dt * 2.8;
      p.mesh.rotation.z -= p.vx * dt * 2.8;
    } else {
      p.mesh.rotation.y += p.angVel * dt;
      p.angVel *= Math.exp(-5 * dt);
    }
  }
}

// Launch straight into Harbor Town!
switchScene('harbor');

// =========================================================
// 7. MAIN ANIMATION LOOP
// =========================================================
const contextPillEl = document.getElementById('context-pill');
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  elapsed += dt;

  const rawMove = readMoveInput();
  const animInput = updateSealPhysics(dt, rawMove);

  let closestToy = null;
  let closestToyDist = 3.2;
  for (const p of activeWorld.props) {
    if (p.held) continue;
    const d = Math.hypot(p.mesh.position.x - seal.state.x, p.mesh.position.z - seal.state.z);
    if (d < closestToyDist) {
      closestToyDist = d;
      closestToy = p.mesh.position;
    }
  }
  seal.state.lookTarget = closestToy;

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

  updatePropPhysics(dt);
  activeWorld.update(dt, elapsed, seal.state, sceneCtx, rawMove);
  particles.update(dt);

  if (seal.state.heldProp) {
    contextPillEl.textContent = `Carrying ${seal.state.heldProp.name} — Press F to drop`;
    contextPillEl.classList.remove('hidden');
  } else {
    const near = findNearestInteractable();
    if (near) {
      contextPillEl.textContent = near.label;
      contextPillEl.classList.remove('hidden');
    } else {
      contextPillEl.classList.add('hidden');
    }
  }

  // Smooth isometric camera follow (wider pan for Harbor Town!)
  const isHarbor = activeWorld.id === 'harbor';
  const followRatio = isHarbor ? 0.85 : 0.42;
  const maxPan = isHarbor ? 10.5 : 2.2;
  const desiredFocusX = THREE.MathUtils.clamp(seal.state.x * followRatio, -maxPan, maxPan);
  const desiredFocusY = 0.55 + seal.state.y * 0.25;
  const desiredFocusZ = THREE.MathUtils.clamp(seal.state.z * followRatio, -maxPan, maxPan);
  cameraFocus.x = THREE.MathUtils.lerp(cameraFocus.x, desiredFocusX, 1 - Math.exp(-4.5 * dt));
  cameraFocus.y = THREE.MathUtils.lerp(cameraFocus.y, desiredFocusY, 1 - Math.exp(-4.5 * dt));
  cameraFocus.z = THREE.MathUtils.lerp(cameraFocus.z, desiredFocusZ, 1 - Math.exp(-4.5 * dt));
  camera.position.copy(cameraFocus).add(ISO_OFFSET);
  camera.lookAt(cameraFocus);

  renderer.render(scene, camera);
}

animate();
