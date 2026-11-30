import * as THREE from 'three';
import { makeGlossy, makeMatte } from './materials.js';

export const CAT_COATS = {
  calico: {
    base: 0xfff8ee,
    patchA: 0xe69553,
    patchB: 0x3f3835,
    earInner: 0xf7b2b5,
    nose: 0xf08c96,
    glasses: true,
    scarf: 0x62a39b,
  },
  tuxedo: {
    base: 0x35343a,
    patchA: 0xfffaf2,
    patchB: 0x26252b,
    earInner: 0xf2adb4,
    nose: 0xea8b99,
    glasses: false,
    scarf: 0xe87b64,
  },
  tabby: {
    base: 0xe6b57c,
    patchA: 0xc2874c,
    patchB: 0xfff6e8,
    earInner: 0xf4b3b0,
    nose: 0xd97d7d,
    glasses: false,
    scarf: 0x8fb398,
  },
  white: {
    base: 0xfcf9f5,
    patchA: 0xf5e5d8,
    patchB: 0xfffefc,
    earInner: 0xf7b9c0,
    nose: 0xf296a2,
    glasses: false,
    scarf: 0xc8bad8,
  },
};

/**
 * Reusable adorable 3D Storybook Cat rig ("One cat rig and one seal rig" — Proposal p. 8!)
 * Used for Button the bespectacled calico companion, the tuxedo tailor, Miso the tabby baker,
 * and Juniper the white florist!
 */
export function createCat(variant = 'calico') {
  const cfg = CAT_COATS[variant] || CAT_COATS.calico;
  const root = new THREE.Group();

  const bodyMat = makeMatte(cfg.base);
  const patchAMat = makeMatte(cfg.patchA);
  const patchBMat = makeMatte(cfg.patchB);
  const earInnerMat = makeMatte(cfg.earInner);
  const eyeMat = makeGlossy(0x181518, { roughness: 0.04 });
  const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const noseMat = makeGlossy(cfg.nose);
  const goldMat = makeGlossy(0xd8a94a);

  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.42;
  root.add(bodyPivot);

  // Plump pear-shaped cozy cat torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), bodyMat);
  torso.scale.set(0.95, 1.18, 0.92);
  torso.castShadow = true;
  torso.receiveShadow = true;
  bodyPivot.add(torso);

  // Bib / chest puff (white chest for tuxedo/tabby, calico patch for calico)
  const bib = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), patchAMat);
  bib.scale.set(0.92, 0.95, 0.65);
  bib.position.set(0, 0.04, 0.14);
  bodyPivot.add(bib);

  // Cute neck scarf / ribbon
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.045, 8, 20), makeMatte(cfg.scarf));
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 0.21;
  bodyPivot.add(scarf);

  // Little paws (4 adorable animated paws!)
  const paws = [];
  const pawCoords = [
    [-0.12, -0.28, 0.08],
    [0.12, -0.28, 0.08],
    [-0.12, -0.28, -0.1],
    [0.12, -0.28, -0.1],
  ];
  pawCoords.forEach(([px, py, pz], i) => {
    const paw = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.14, 6, 8), i < 2 ? patchAMat : bodyMat);
    paw.position.set(px, py, pz);
    paw.castShadow = true;
    bodyPivot.add(paw);
    paws.push({ mesh: paw, baseY: py, baseZ: pz, idx: i });
  });

  // Curled swishing cat tail!
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.08, -0.2);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0, 0.14, -0.18),
    new THREE.Vector3(0, 0.34, -0.22),
    new THREE.Vector3(0, 0.42, -0.12),
  ]);
  const tailMesh = new THREE.Mesh(
    new THREE.TubeGeometry(tailCurve, 12, 0.042, 8, false),
    variant === 'calico' ? patchBMat : bodyMat
  );
  tailMesh.castShadow = true;
  tailPivot.add(tailMesh);
  bodyPivot.add(tailPivot);

  // Round cute cat head!
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.37, 0.04);
  bodyPivot.add(headPivot);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.245, 22, 18), bodyMat);
  head.scale.set(1.08, 0.94, 0.98);
  head.castShadow = true;
  headPivot.add(head);

  // Calico ear patches!
  if (variant === 'calico') {
    const patchL = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), patchAMat);
    patchL.position.set(0.14, 0.12, 0.06);
    patchL.scale.set(0.9, 0.8, 0.7);
    const patchR = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), patchBMat);
    patchR.position.set(-0.15, 0.11, -0.02);
    patchR.scale.set(0.85, 0.8, 0.7);
    headPivot.add(patchL, patchR);
  }

  // Pointy triangular cat ears!
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(
      new THREE.ConeGeometry(0.088, 0.19, 4),
      variant === 'calico' ? (side > 0 ? patchAMat : patchBMat) : bodyMat
    );
    ear.position.set(side * 0.15, 0.24, 0.01);
    ear.rotation.z = side * -0.28;
    ear.rotation.y = side * 0.25;
    ear.castShadow = true;
    headPivot.add(ear);

    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.12, 4), earInnerMat);
    inner.position.set(side * 0.148, 0.23, 0.048);
    inner.rotation.z = side * -0.28;
    headPivot.add(inner);

    // Glossy eyes
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.042, 12, 10), eyeMat);
    eye.position.set(side * 0.1, 0.03, 0.21);
    headPivot.add(eye);

    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), highlightMat);
    hl.position.set(side * 0.1 - 0.012, 0.044, 0.245);
    headPivot.add(hl);

    // Round glasses for the bespectacled calico companion (Button)!
    if (cfg.glasses) {
      const frame = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.01, 8, 18), goldMat);
      frame.position.set(side * 0.1, 0.03, 0.248);
      headPivot.add(frame);
    }
  }

  if (cfg.glasses) {
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.014, 0.012), goldMat);
    bridge.position.set(0, 0.035, 0.25);
    headPivot.add(bridge);
  }

  // Tiny pink triangle nose
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), noseMat);
  nose.scale.set(1.2, 0.8, 0.7);
  nose.position.set(0, -0.02, 0.242);
  headPivot.add(nose);

  let walkPhase = Math.random() * 6;
  let happyJumpTimer = 0;

  function triggerCelebrate() {
    happyJumpTimer = 1.2;
  }

  function update(dt, time, speed = 0) {
    if (happyJumpTimer > 0) happyJumpTimer = Math.max(0, happyJumpTimer - dt);
    const jumpY = happyJumpTimer > 0 ? Math.abs(Math.sin(time * 14)) * 0.32 * Math.min(1, happyJumpTimer) : 0;

    if (speed > 0.15) {
      walkPhase += dt * (8 + speed * 2.5);
      bodyPivot.position.y = 0.42 + Math.abs(Math.sin(walkPhase)) * 0.08 + jumpY;
      bodyPivot.rotation.z = Math.sin(walkPhase) * 0.08;
      paws.forEach((p) => {
        const s = Math.sin(walkPhase + (p.idx % 2 === 0 ? 0 : Math.PI));
        p.mesh.position.z = p.baseZ + s * 0.08;
        p.mesh.position.y = p.baseY + Math.max(0, s) * 0.05;
      });
    } else {
      bodyPivot.position.y = 0.42 + Math.sin(time * 2.6 + walkPhase) * 0.018 + jumpY;
      bodyPivot.rotation.z = 0;
      paws.forEach((p) => {
        p.mesh.position.z = p.baseZ;
        p.mesh.position.y = p.baseY;
      });
    }

    // Swishing tail & curious head bob!
    tailPivot.rotation.y = Math.sin(time * (happyJumpTimer > 0 ? 12 : 3.2) + walkPhase) * 0.35;
    headPivot.rotation.z = Math.sin(time * 1.9 + walkPhase) * 0.06;
  }

  return {
    root,
    headPivot,
    triggerCelebrate,
    update,
  };
}
