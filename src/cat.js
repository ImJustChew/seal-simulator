import * as THREE from 'three';
import { makeClay, makeGlossy } from './materials.js';

export const CAT_COATS = {
  calico: {
    base: 0xfff8ee,
    patchA: 0xe69553,
    patchB: 0x3f3835,
    earInner: 0xf7b2b5,
    nose: 0xf08c96,
    glasses: true,
    sweater: 0x5c9c95,
    scarf: 0xf2c563,
  },
  tuxedo: {
    base: 0x36353d,
    patchA: 0xfffaf2,
    patchB: 0x26252c,
    earInner: 0xf2adb4,
    nose: 0xea8b99,
    glasses: false,
    sweater: 0xc95f56,
    scarf: 0xfff3dd,
  },
  tabby: {
    base: 0xe8b77e,
    patchA: 0xc4864b,
    patchB: 0xfff6e8,
    earInner: 0xf4b3b0,
    nose: 0xd97d7d,
    glasses: false,
    sweater: 0x7ca688,
    scarf: 0xfff5e4,
  },
  white: {
    base: 0xfcf9f5,
    patchA: 0xf5e5d8,
    patchB: 0xfffefc,
    earInner: 0xf7b9c0,
    nose: 0xf296a2,
    glasses: false,
    sweater: 0xb6a4cc,
    scarf: 0xffe4a1,
  },
};

/**
 * Soft beveled rounded cat ear geometry (no sharp primitive pyramids!).
 */
function buildRoundedCatEarGeometry() {
  const s = new THREE.Shape();
  s.moveTo(-0.085, 0);
  s.quadraticCurveTo(-0.08, 0.12, -0.018, 0.175);
  s.quadraticCurveTo(0, 0.195, 0.018, 0.175);
  s.quadraticCurveTo(0.08, 0.12, 0.085, 0);
  s.closePath();

  const geom = new THREE.ExtrudeGeometry(s, {
    depth: 0.032,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.018,
    bevelThickness: 0.018,
  });
  geom.center();
  return geom;
}

const sharedEarGeom = buildRoundedCatEarGeometry();

/**
 * Upgraded Sculpted Chibi Storybook Cat Rig (Animal Crossing / Ghibli proportions!):
 * - Continuous LatheGeometry plump sweater-body
 * - Sculpted soft rounded cat ears + cheek fur tufts
 * - :3 muzzle, curved TubeGeometry whiskers, glossy boba eyes, rosy blush, round gold glasses
 * - Animated stepping paws, swishing plush curved tail, and happy celebration hops!
 */
export function createCat(variant = 'calico') {
  const cfg = CAT_COATS[variant] || CAT_COATS.calico;
  const root = new THREE.Group();

  const bodyMat = makeClay(cfg.base, { roughness: 0.88 });
  const patchAMat = makeClay(cfg.patchA, { roughness: 0.88 });
  const patchBMat = makeClay(cfg.patchB, { roughness: 0.88 });
  const sweaterMat = makeClay(cfg.sweater, { roughness: 0.9 });
  const scarfMat = makeClay(cfg.scarf, { roughness: 0.88 });
  const earInnerMat = makeClay(cfg.earInner, { roughness: 0.85 });
  const eyeMat = makeGlossy(0x141116, { roughness: 0.03 });
  const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const noseMat = makeGlossy(cfg.nose);
  const goldMat = makeGlossy(0xe0b14b);
  const whiskerMat = new THREE.MeshBasicMaterial({ color: 0x5c514a });
  const blushMat = new THREE.MeshBasicMaterial({ color: 0xf49ba4, transparent: true, opacity: 0.45 });

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.2;
  root.add(bodyPivot);

  // Continuous sculpted cozy pear-shaped sweater body via LatheGeometry!
  const lathePts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.22, 0.04),
    new THREE.Vector2(0.255, 0.16),
    new THREE.Vector2(0.23, 0.32),
    new THREE.Vector2(0.18, 0.44),
    new THREE.Vector2(0.14, 0.5),
    new THREE.Vector2(0.001, 0.52),
  ];
  const torso = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 24), sweaterMat);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Cozy knitted scarf collar + dangling scarf tail
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.048, 10, 22), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.46;
  bodyPivot.add(collar);

  const scarfTail = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.12, 6, 8), scarfMat);
  scarfTail.position.set(0.09, 0.36, 0.16);
  scarfTail.rotation.z = 0.22;
  bodyPivot.add(scarfTail);

  // Cute round front arms & stepping bottom feet!
  const arms = [];
  for (const side of [-1, 1]) {
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.058, 0.16, 6, 10), bodyMat);
    arm.position.set(side * 0.24, 0.28, 0.04);
    arm.rotation.z = side * 0.32;
    arm.castShadow = true;
    bodyPivot.add(arm);
    arms.push({ mesh: arm, side });
  }

  const feet = [];
  for (const side of [-1, 1]) {
    const foot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), side < 0 ? bodyMat : patchAMat);
    foot.scale.set(0.88, 0.65, 1.35);
    foot.position.set(side * 0.11, -0.14, 0.04);
    foot.castShadow = true;
    bodyPivot.add(foot);
    feet.push({ mesh: foot, side });
  }

  // Smooth curved plush cat tail!
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.12, -0.22);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.14, -0.18),
    new THREE.Vector3(0, 0.36, -0.22),
    new THREE.Vector3(0, 0.46, -0.11),
  ]);
  const tailMesh = new THREE.Mesh(
    new THREE.TubeGeometry(tailCurve, 14, 0.045, 10, false),
    variant === 'calico' ? patchBMat : bodyMat
  );
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);
  bodyPivot.add(tailPivot);

  // Round adorable chibi cat head!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.68, 0.02);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.275, 26, 20), bodyMat);
  head.scale.set(1.12, 0.94, 0.96);
  head.castShadow = true;
  head.receiveShadow = true;
  headPivot.add(head);

  // Soft cheek fur tufts!
  for (const side of [-1, 1]) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.12, 6), bodyMat);
    tuft.position.set(side * 0.29, -0.05, 0.02);
    tuft.rotation.z = side * -1.35;
    headPivot.add(tuft);
  }

  // Calico head patches!
  if (variant === 'calico') {
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), patchAMat);
    p1.position.set(0.15, 0.12, 0.05);
    p1.scale.set(1.0, 0.78, 0.75);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), patchBMat);
    p2.position.set(-0.16, 0.11, -0.02);
    p2.scale.set(0.95, 0.78, 0.75);
    headPivot.add(p1, p2);
  }

  // Soft beveled rounded cat ears!
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(
      sharedEarGeom,
      variant === 'calico' ? (side > 0 ? patchAMat : patchBMat) : bodyMat
    );
    ear.position.set(side * 0.165, 0.24, 0.0);
    ear.rotation.z = side * -0.26;
    ear.rotation.y = side * 0.18;
    ear.castShadow = true;
    headPivot.add(ear);

    const inner = new THREE.Mesh(sharedEarGeom, earInnerMat);
    inner.scale.set(0.58, 0.62, 0.6);
    inner.position.set(side * 0.162, 0.23, 0.026);
    inner.rotation.z = side * -0.26;
    inner.rotation.y = side * 0.18;
    headPivot.add(inner);

    // Glossy soulful cat eyes with twin catchlights!
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.048, 14, 12), eyeMat);
    eye.position.set(side * 0.112, 0.032, 0.228);
    headPivot.add(eye);

    const hlBig = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), highlightMat);
    hlBig.position.set(side * 0.112 - 0.014, 0.048, 0.268);
    const hlSm = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 6), highlightMat);
    hlSm.position.set(side * 0.112 + 0.015, 0.018, 0.268);
    headPivot.add(hlBig, hlSm);

    // Rosy blush cheek
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 8), blushMat);
    blush.scale.set(1.3, 0.65, 0.3);
    blush.position.set(side * 0.185, -0.045, 0.195);
    blush.rotation.y = side * 0.55;
    headPivot.add(blush);

    // Curved cat whiskers!
    for (let w = 0; w < 2; w++) {
      const wy = -0.025 + w * 0.025;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.11, wy, 0.23),
        new THREE.Vector3(side * 0.21, wy + 0.005, 0.22),
        new THREE.Vector3(side * 0.29, wy - 0.015, 0.19),
      ]);
      const wm = new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.0032, 4, false), whiskerMat);
      headPivot.add(wm);
    }

    // Round golden glasses for Button the Calico!
    if (cfg.glasses) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.011, 8, 20), goldMat);
      frame.position.set(side * 0.112, 0.032, 0.275);
      headPivot.add(frame);
    }
  }

  if (cfg.glasses) {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.014, 0.012), goldMat);
    bridge.position.set(0, 0.036, 0.278);
    headPivot.add(bridge);
  }

  // Cute `:3` muzzle pillows & tiny pink triangle nose
  for (const side of [-1, 1]) {
    const mPad = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), variant === 'tuxedo' ? patchAMat : bodyMat);
    mPad.scale.set(1.1, 0.85, 0.7);
    mPad.position.set(side * 0.04, -0.048, 0.245);
    headPivot.add(mPad);
  }
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), noseMat);
  nose.scale.set(1.25, 0.82, 0.72);
  nose.position.set(0, -0.018, 0.268);
  headPivot.add(nose);

  let walkPhase = Math.random() * 6;
  let happyJumpTimer = 0;

  function triggerCelebrate() {
    happyJumpTimer = 1.25;
  }

  function update(dt, time, speed = 0) {
    if (happyJumpTimer > 0) happyJumpTimer = Math.max(0, happyJumpTimer - dt);
    const jumpY = happyJumpTimer > 0 ? Math.abs(Math.sin(time * 14)) * 0.32 * Math.min(1, happyJumpTimer) : 0;

    if (speed > 0.15) {
      walkPhase += dt * (8.5 + speed * 2.4);
      bodyPivot.position.y = 0.2 + Math.abs(Math.sin(walkPhase)) * 0.075 + jumpY;
      bodyPivot.rotation.z = Math.sin(walkPhase) * 0.07;
      feet.forEach((f) => {
        const s = Math.sin(walkPhase + (f.side > 0 ? 0 : Math.PI));
        f.mesh.position.z = 0.04 + s * 0.09;
        f.mesh.position.y = -0.14 + Math.max(0, s) * 0.06;
      });
      arms.forEach((a) => {
        a.mesh.rotation.x = Math.sin(walkPhase + (a.side > 0 ? Math.PI : 0)) * 0.45;
      });
    } else {
      bodyPivot.position.y = 0.2 + Math.sin(time * 2.5 + walkPhase) * 0.015 + jumpY;
      bodyPivot.rotation.z = 0;
      feet.forEach((f) => {
        f.mesh.position.z = 0.04;
        f.mesh.position.y = -0.14;
      });
      arms.forEach((a) => {
        a.mesh.rotation.z = happyJumpTimer > 0 ? a.side * (2.3 + Math.sin(time * 18) * 0.25) : a.side * 0.32;
        a.mesh.rotation.x = 0;
      });
    }

    tailPivot.rotation.y = Math.sin(time * (happyJumpTimer > 0 ? 12 : 3.2) + walkPhase) * 0.38;
    headPivot.rotation.z = Math.sin(time * 1.9 + walkPhase) * 0.06;
  }

  return {
    root,
    headPivot,
    triggerCelebrate,
    update,
  };
}
