import * as THREE from 'three';
import { PALETTE, makeGlossy, makeMatte } from './materials.js';

/**
 * Builds crisp 3D wearable meshes for the Button & Flipper Tailor Catalog
 * plus nose-balanced sushi plates & mail parcels for Seal Mail!
 */
export function buildOutfitMesh(itemId) {
  const g = new THREE.Group();

  // ================= EYEWEAR =================
  if (itemId === 'honey_sunglasses') {
    const frameMat = makeGlossy(0xd99b42);
    const lensMat = new THREE.MeshStandardMaterial({ color: 0xe6a139, transparent: true, opacity: 0.72, roughness: 0.1 });
    for (const side of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.014, 8, 20), frameMat);
      f.position.set(side * 0.145, 0, 0);
      f.rotation.y = side * 0.24;
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.075, 16), lensMat);
      l.position.set(side * 0.145, 0, 0.005);
      l.rotation.y = side * 0.24;
      g.add(f, l);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.016), frameMat);
    bridge.position.set(0, 0.01, 0.02);
    g.add(bridge);
    return g;
  }

  if (itemId === 'heart_sunglasses') {
    const pinkMat = makeGlossy(0xf47b9c);
    const lensMat = new THREE.MeshStandardMaterial({ color: 0xffb3c8, transparent: true, opacity: 0.7, roughness: 0.1 });
    const shape = new THREE.Shape();
    shape.moveTo(0, 0.03);
    shape.bezierCurveTo(0, 0.08, -0.075, 0.08, -0.075, 0.02);
    shape.bezierCurveTo(-0.075, -0.03, 0, -0.075, 0, -0.095);
    shape.bezierCurveTo(0, -0.075, 0.075, -0.03, 0.075, 0.02);
    shape.bezierCurveTo(0.075, 0.08, 0, 0.08, 0, 0.03);
    const hGeom = new THREE.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 });
    hGeom.center();
    for (const side of [-1, 1]) {
      const h = new THREE.Mesh(hGeom, pinkMat);
      h.position.set(side * 0.145, 0, 0.01);
      h.rotation.y = side * 0.24;
      const inner = new THREE.Mesh(hGeom, lensMat);
      inner.scale.set(0.76, 0.76, 1.15);
      inner.position.set(side * 0.145, 0, 0.012);
      inner.rotation.y = side * 0.24;
      g.add(h, inner);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.015), pinkMat);
    bridge.position.set(0, 0.015, 0.022);
    g.add(bridge);
    return g;
  }

  if (itemId === 'starfish_sunglasses') {
    const goldMat = makeGlossy(0xffcc42);
    for (const side of [-1, 1]) {
      const star = new THREE.Group();
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + Math.PI / 2;
        const pt = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.09, 4), goldMat);
        pt.position.set(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0);
        pt.rotation.z = a - Math.PI / 2;
        star.add(pt);
      }
      star.position.set(side * 0.148, 0, 0.015);
      star.rotation.y = side * 0.24;
      g.add(star);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.018, 0.014), goldMat);
    bridge.position.set(0, 0.01, 0.022);
    g.add(bridge);
    return g;
  }

  if (itemId === 'shell_half_rims') {
    const rimMat = makeGlossy(0x52453e);
    const pearlMat = makeGlossy(0xfff4e0);
    for (const side of [-1, 1]) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.011, 8, 18, Math.PI), rimMat);
      arc.rotation.z = Math.PI;
      arc.position.set(side * 0.145, 0.015, 0.01);
      arc.rotation.y = side * 0.24;
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pearlMat);
      shell.position.set(side * 0.22, 0.015, -0.01);
      g.add(arc, shell);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.014, 0.012), rimMat);
    bridge.position.set(0, 0.015, 0.022);
    g.add(bridge);
    return g;
  }

  // ================= HATS =================
  if (itemId === 'paper_boat_hat') {
    const paperMat = makeMatte(0xfffaf0);
    const fold = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.19, 4), paperMat);
    fold.scale.set(0.7, 1.0, 1.35);
    fold.position.y = 0.11;
    fold.rotation.y = Math.PI / 4;
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.075, 4), makeMatte(0xe9edf2));
    brim.scale.set(0.75, 1.0, 1.45);
    brim.position.y = 0.04;
    brim.rotation.y = Math.PI / 4;
    g.add(fold, brim);
    return g;
  }

  if (itemId === 'rolled_towel_hat') {
    const towel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 0.17), makeMatte(0xfff9ee));
    towel.position.y = 0.04;
    const foldTop = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.23, 10), makeMatte(0xf2e4cf));
    foldTop.rotation.z = Math.PI / 2;
    foldTop.position.set(0, 0.08, 0.03);
    g.add(towel, foldTop);
    return g;
  }

  if (itemId === 'tin_bell_sailor') {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.17, 0.11, 16), makeMatte(PALETTE.cream));
    top.position.y = 0.09;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.05, 16), makeMatte(0x3a6491));
    band.position.y = 0.03;
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), makeGlossy(PALETTE.brass));
    bell.position.set(0, 0.05, 0.18);
    g.add(top, band, bell);
    return g;
  }

  if (itemId === 'cat_ear_baker') {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 12), makeMatte(0xfff9f0));
    puff.scale.set(1.1, 0.78, 1.05);
    puff.position.y = 0.14;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.175, 0.08, 16), makeMatte(0xf6ebd9));
    band.position.y = 0.04;
    for (const side of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.11, 4), makeMatte(0xfff9f0));
      ear.position.set(side * 0.11, 0.27, 0.02);
      ear.rotation.z = side * -0.25;
      g.add(ear);
    }
    g.add(puff, band);
    return g;
  }

  if (itemId === 'blueberry_beret') {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), makeMatte(0x6c90c2));
    cap.scale.set(1.12, 0.48, 1.12);
    cap.position.set(0.02, 0.08, -0.02);
    cap.rotation.z = -0.18;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 6), makeMatte(0x4b6a94));
    stem.position.set(0.04, 0.19, -0.02);
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), makeMatte(PALETTE.sage));
    leaf.scale.set(1.3, 0.3, 0.7);
    leaf.position.set(0.09, 0.18, 0.02);
    g.add(cap, stem, leaf);
    return g;
  }

  if (itemId === 'lemon_sun_hat') {
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.38, 0.036, 20), makeMatte(0xf2cf74));
    brim.position.y = 0.03;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.21, 0.15, 16), makeMatte(0xf2cf74));
    crown.position.y = 0.11;
    const ribbon = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.205, 0.05, 16), makeMatte(0xf7e359));
    ribbon.position.y = 0.075;
    const lemon = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.02, 12), makeMatte(0xffe14d));
    lemon.rotation.x = Math.PI / 2;
    lemon.position.set(0.16, 0.09, 0.15);
    g.add(brim, crown, ribbon, lemon);
    return g;
  }

  if (itemId === 'royal_crown') {
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.15, 0.13, 10, 1, true),
      makeMatte(PALETTE.crownGold, { side: THREE.DoubleSide })
    );
    ring.position.y = 0.07;
    g.add(ring);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.13, 4), makeMatte(PALETTE.crownGold));
      spike.position.set(Math.cos(a) * 0.155, 0.18, Math.sin(a) * 0.155);
      const gem = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), makeGlossy(i % 2 === 0 ? PALETTE.coral : PALETTE.skyBlue));
      gem.position.set(Math.cos(a) * 0.175, 0.08, Math.sin(a) * 0.175);
      g.add(spike, gem);
    }
    return g;
  }

  // ================= NECKWEAR =================
  if (itemId === 'gingerbread_bow' || itemId === 'fish_bow_tie') {
    const col = itemId === 'gingerbread_bow' ? 0xb57548 : 0xeab949;
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), makeMatte(col));
    const leftW = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 4), makeMatte(col));
    leftW.rotation.z = -Math.PI / 2;
    leftW.position.x = -0.075;
    const rightW = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 4), makeMatte(col));
    rightW.rotation.z = Math.PI / 2;
    rightW.position.x = 0.075;
    g.add(knot, leftW, rightW);
    return g;
  }

  if (itemId === 'hot_cocoa_scarf') {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.065, 10, 24), makeMatte(0x8c5942));
    wrap.rotation.x = Math.PI / 2;
    wrap.position.set(0, 0.05, -0.18);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.05), makeMatte(0xf2e4d5));
    tail.position.set(0.1, -0.08, 0.1);
    tail.rotation.z = 0.2;
    g.add(wrap, tail);
    return g;
  }

  return g;
}

/**
 * Builds a nose-balanced sushi plate or wax-sealed mail parcel!
 */
export function buildNoseCargoMesh(kind, accentColor = 0xf48c6b) {
  const g = new THREE.Group();
  if (kind === 'sushi') {
    const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.2, 0.035, 18), makeGlossy(0xfffaf2));
    plate.castShadow = true;
    const rice = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.12, 6, 10), makeMatte(0xffffff));
    rice.rotation.z = Math.PI / 2;
    rice.position.y = 0.07;
    const topping = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.045, 0.14), makeMatte(accentColor));
    topping.position.y = 0.125;
    const nori = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.11, 0.16), makeMatte(0x2d332d));
    nori.position.y = 0.09;
    g.add(plate, rice, topping, nori);
    return g;
  }

  // Wax-sealed mail envelope / parcel!
  const env = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.055, 0.24), makeMatte(0xfff8e8));
  env.castShadow = true;
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.02, 12), makeGlossy(0xe35d52));
  wax.position.y = 0.032;
  g.add(env, wax);
  return g;
}
