import * as THREE from 'three';

/**
 * Cinematic 3D Title Screen & Cutscene Director for Seal Mail!
 * Drives the PerspectiveCamera through smooth sweeping shots with
 * cinema letterbox bars and storybook dialogue cards.
 */

export const OPENING_CUTSCENE = [
  {
    duration: 5.5,
    fromPos: new THREE.Vector3(-15, 12.5, 17),
    toPos: new THREE.Vector3(6, 10.5, 16),
    fromLook: new THREE.Vector3(0, 1.4, -3.5),
    toLook: new THREE.Vector3(0, 1.4, -2.0),
    speaker: 'Harbor Town',
    badge: '📖',
    text: 'Harbor Town has been quiet ever since the old mailbag sank out beyond Kelp Bay...',
  },
  {
    duration: 5.5,
    fromPos: new THREE.Vector3(14.5, 4.8, 16.5),
    toPos: new THREE.Vector3(4.5, 3.6, 10.2),
    fromLook: new THREE.Vector3(7.4, 1.4, 10.2),
    toLook: new THREE.Vector3(1.8, 0.8, 4.4),
    speaker: 'Harbor Town',
    badge: '🦭',
    text: 'Until one bright morning, a very round young seal swam back to the pier with nine undelivered letters still dry inside!',
  },
  {
    duration: 5.8,
    fromPos: new THREE.Vector3(-4.8, 3.0, 2.2),
    toPos: new THREE.Vector3(4.2, 2.7, 1.8),
    fromLook: new THREE.Vector3(0, 1.0, -3.2),
    toLook: new THREE.Vector3(0, 1.0, -3.8),
    speaker: 'Button the Calico',
    badge: '🐱',
    text: '"You found the sunken mailbag?! Every stamp is intact! Post Office Central, Flipper Sushi, and Button Island have been waiting for these."',
  },
  {
    duration: 5.5,
    fromPos: new THREE.Vector3(0, 4.6, 2.8),
    toPos: new THREE.Vector3(0, 4.2, 1.2),
    fromLook: new THREE.Vector3(0, 2.2, -8.5),
    toLook: new THREE.Vector3(0, 1.4, -5.0),
    speaker: 'Button the Calico',
    badge: '📮',
    text: '"Step right through any open door in town, check the Post Office board, or hop aboard the Puddle Post boat. Let’s deliver Harbor Town’s mail!"',
  },
];

export const LIGHTHOUSE_CUTSCENE = [
  {
    duration: 4.5,
    fromPos: new THREE.Vector3(-8, 6.5, 4),
    toPos: new THREE.Vector3(-4, 7.5, -2),
    fromLook: new THREE.Vector3(-12, 4.5, -16),
    toLook: new THREE.Vector3(-12, 5.2, -16),
    speaker: 'Harbor News',
    badge: '🏮',
    text: 'Look up on the headland—the Harbor Lighthouse just lit up again! Your deliveries are bringing Harbor Town back to life.',
  },
];

export function createCutsceneDirector(callbacks) {
  const titleOverlay = document.getElementById('title-screen');
  const letterboxTop = document.getElementById('letterbox-top');
  const letterboxBot = document.getElementById('letterbox-bottom');
  const dialogueBox = document.getElementById('cutscene-dialogue');
  const speakerEl = document.getElementById('cutscene-speaker');
  const badgeEl = document.getElementById('cutscene-badge');
  const textEl = document.getElementById('cutscene-text');
  const nextBtn = document.getElementById('btn-cutscene-next');
  const skipBtn = document.getElementById('btn-cutscene-skip');

  let mode = 'title'; // 'title' | 'cutscene' | 'play'
  let shots = [];
  let shotIdx = 0;
  let shotTime = 0;
  let onFinishCb = null;
  let titleOrbitAngle = 0.55;

  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();

  function showTitleScreen() {
    mode = 'title';
    titleOverlay.classList.remove('hidden');
    letterboxTop.classList.remove('visible');
    letterboxBot.classList.remove('visible');
    dialogueBox.classList.add('hidden');
  }

  function startCutscene(shotList, onFinish = null) {
    mode = 'cutscene';
    shots = shotList;
    shotIdx = 0;
    shotTime = 0;
    onFinishCb = onFinish;

    titleOverlay.classList.add('hidden');
    letterboxTop.classList.add('visible');
    letterboxBot.classList.add('visible');
    dialogueBox.classList.remove('hidden');
    applyShotUI();
  }

  function applyShotUI() {
    const s = shots[shotIdx];
    if (!s) return;
    speakerEl.textContent = s.speaker;
    badgeEl.textContent = s.badge || '🦭';
    textEl.textContent = s.text;
    nextBtn.textContent = shotIdx < shots.length - 1 ? 'Next ▸' : 'Start Playing 🦭';
  }

  function advanceShot() {
    if (mode !== 'cutscene') return;
    callbacks.onAdvanceBeep?.();
    shotIdx++;
    shotTime = 0;
    if (shotIdx >= shots.length) {
      finishCutscene();
    } else {
      applyShotUI();
    }
  }

  function finishCutscene() {
    mode = 'play';
    titleOverlay.classList.add('hidden');
    letterboxTop.classList.remove('visible');
    letterboxBot.classList.remove('visible');
    dialogueBox.classList.add('hidden');
    const cb = onFinishCb;
    onFinishCb = null;
    cb?.();
    callbacks.onGameplayStart?.();
  }

  nextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    advanceShot();
  });

  skipBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    finishCutscene();
  });

  document.getElementById('btn-play-intro').addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onUnlockAudio?.();
    startCutscene(OPENING_CUTSCENE);
  });

  document.getElementById('btn-play-direct').addEventListener('click', (e) => {
    e.stopPropagation();
    callbacks.onUnlockAudio?.();
    finishCutscene();
  });

  /**
   * Updates camera smoothly during Title Screen orbit or active 3D Cutscene.
   * Returns true if director is controlling the camera this frame.
   */
  function updateCamera(dt, camera) {
    if (mode === 'title') {
      titleOrbitAngle += dt * 0.14;
      const r = 19.5;
      camera.position.set(
        Math.sin(titleOrbitAngle) * r,
        10.2 + Math.sin(titleOrbitAngle * 1.4) * 1.2,
        Math.cos(titleOrbitAngle) * r + 1.5
      );
      camera.lookAt(0, 1.4, -1.8);
      return true;
    }

    if (mode === 'cutscene') {
      const s = shots[shotIdx];
      if (!s) {
        finishCutscene();
        return false;
      }
      shotTime += dt;
      const t = Math.min(1, shotTime / s.duration);
      // Smooth ease-in-out cubic
      const ease = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

      tmpPos.lerpVectors(s.fromPos, s.toPos, ease);
      tmpLook.lerpVectors(s.fromLook, s.toLook, ease);
      camera.position.copy(tmpPos);
      camera.lookAt(tmpLook);

      if (shotTime >= s.duration + 0.6) {
        advanceShot();
      }
      return true;
    }

    return false;
  }

  return {
    get mode() {
      return mode;
    },
    isBlockingGameplay: () => mode !== 'play',
    showTitleScreen,
    startCutscene,
    advanceShot,
    finishCutscene,
    updateCamera,
  };
}
