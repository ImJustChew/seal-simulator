import * as THREE from 'three';
import { PALETTE, makeClay, makeGlass, makeGlossy, makeRoundedBox } from './materials.js';
import {
  getPlasterTexture,
  getRoofShingleTexture,
  getStoneWallTexture,
  getWoodPlankTexture,
} from './textures.js';

/**
 * High-Craft Storybook 3D Architectural, Nature & Maritime Asset Library.
 * Replaces flat primitives with real timber-framed buildings, overhanging shingled roofs,
 * paned flowerbox windows, curved lofted boats, multi-layered trees, bunting & lamps.
 */

export function makeTexturedPBR(map, options = {}) {
  return new THREE.MeshStandardMaterial({
    map,
    roughness: 0.86,
    metalness: 0.02,
    ...options,
  });
}

/**
 * Proper pitched gabled roof with overhanging eaves, shingle texture,
 * wooden fascia trim boards, and ridge beam!
 */
export function makeGabledRoof(width, ridgeHeight, depth, shingleColors, trimColor = 0x5d412d) {
  const g = new THREE.Group();
  const overhangX = 0.34;
  const overhangZ = 0.32;
  const w = width + overhangX * 2;
  const d = depth + overhangZ * 2;

  const shingleMat = makeTexturedPBR(
    getRoofShingleTexture(shingleColors[0], shingleColors[1], shingleColors[2], 3, 2),
    { roughness: 0.82 }
  );
  const trimMat = makeClay(trimColor, { roughness: 0.88 });
  const gableWallMat = makeTexturedPBR(getPlasterTexture('#fff5e4', 1, 1));

  // Triangular gable end wall fill
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-width / 2, 0);
  gableShape.lineTo(width / 2, 0);
  gableShape.lineTo(0, ridgeHeight);
  gableShape.closePath();

  const gableGeom = new THREE.ExtrudeGeometry(gableShape, {
    depth: depth - 0.04,
    bevelEnabled: false,
  });
  gableGeom.center();
  const gableMesh = new THREE.Mesh(gableGeom, gableWallMat);
  gableMesh.position.y = ridgeHeight / 2;
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  g.add(gableMesh);

  // Two angled overhanging shingled roof slopes!
  const halfW = w / 2;
  const slopeLen = Math.hypot(halfW, ridgeHeight) + 0.14;
  const slopeAngle = Math.atan2(ridgeHeight, halfW);

  for (const side of [-1, 1]) {
    const slope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.16, d), shingleMat);
    slope.position.set(side * (halfW * 0.5), ridgeHeight * 0.5 + 0.06, 0);
    slope.rotation.z = side * -slopeAngle;
    slope.castShadow = true;
    slope.receiveShadow = true;
    g.add(slope);

    // Crisp bargeboard trim along front and back eaves!
    for (const zSide of [-1, 1]) {
      const barge = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.04, 0.19, 0.08), trimMat);
      barge.position.set(side * (halfW * 0.5), ridgeHeight * 0.5 + 0.05, zSide * (d / 2 - 0.02));
      barge.rotation.z = side * -slopeAngle;
      g.add(barge);
    }
  }

  // Timber ridge cap beam along peak
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, d + 0.1, 8), trimMat);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.y = ridgeHeight + 0.1;
  ridge.castShadow = true;
  g.add(ridge);

  return g;
}

/**
 * Recessed warm-glowing storybook window with white mullions, pastel shutters,
 * sill, and a wooden flowerbox overflowing with blooms!
 */
export function makeStorybookWindow(w = 0.85, h = 0.9, shutterHex = 0x7ba38f, hasFlowerbox = true) {
  const g = new THREE.Group();
  const frameMat = makeClay(0xfffaf0, { roughness: 0.8 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xffebb8,
    emissive: 0xffc66d,
    emissiveIntensity: 0.42,
    roughness: 0.15,
  });
  const shutterMat = makeClay(shutterHex, { roughness: 0.86 });

  // Outer white frame & glowing glass pane
  const outer = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.09), frameMat);
  const pane = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, h - 0.04, 0.05), glassMat);
  pane.position.z = 0.03;
  g.add(outer, pane);

  // Cross mullions
  const vMul = new THREE.Mesh(new THREE.BoxGeometry(0.05, h, 0.07), frameMat);
  vMul.position.z = 0.045;
  const hMul = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, 0.07), frameMat);
  hMul.position.z = 0.045;
  g.add(vMul, hMul);

  // Pastel wooden shutters flanking window
  const shW = w * 0.34;
  for (const side of [-1, 1]) {
    const sh = new THREE.Mesh(makeRoundedBox(shW, h + 0.06, 0.06, 0.015), shutterMat);
    sh.position.set(side * (w / 2 + shW / 2 + 0.06), 0, 0.04);
    sh.castShadow = true;
    g.add(sh);
  }

  // Sill & overflowing flowerbox!
  const sill = new THREE.Mesh(makeRoundedBox(w + 0.24, 0.09, 0.18, 0.02), frameMat);
  sill.position.set(0, -h / 2 - 0.06, 0.06);
  g.add(sill);

  if (hasFlowerbox) {
    const box = new THREE.Mesh(makeRoundedBox(w + 0.04, 0.19, 0.2, 0.025), makeClay(0x9a6b46));
    box.position.set(0, -h / 2 - 0.16, 0.11);
    g.add(box);

    const bloomCols = [0xf27d8b, 0xffd76b, 0xffffff, 0xf49d73];
    for (let i = 0; i < 6; i++) {
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.075, 7, 6), makeClay(0x6e9d68));
      leaf.position.set(-w * 0.38 + (i / 5) * w * 0.76, -h / 2 - 0.05, 0.13 + (i % 2) * 0.04);
      const flower = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 7, 6),
        makeClay(bloomCols[i % bloomCols.length])
      );
      flower.position.set(leaf.position.x, leaf.position.y + 0.055, leaf.position.z + 0.02);
      g.add(leaf, flower);
    }
  }

  return g;
}

/**
 * Full storybook half-timbered coastal building base with stone foundation,
 * plaster walls, dark timber framing beams, overhanging shingled roof, brick chimney,
 * arched/paneled front door, awning, flowerbox windows, and warm porch lantern!
 */
export function makeTimberBuilding({
  width = 4.6,
  height = 2.4,
  depth = 3.4,
  ridgeHeight = 1.55,
  wallHex = '#fff5e4',
  shingleColors = ['#c95f56', '#a84740', '#de786e'],
  shutterHex = 0x6f9e88,
  awningHex = 0xe87b64,
  hasChimney = true,
  hasAwning = true,
  windowCountFront = 2,
}) {
  const g = new THREE.Group();

  const stoneMat = makeTexturedPBR(getStoneWallTexture(2, 1), { roughness: 0.92 });
  const plasterMat = makeTexturedPBR(getPlasterTexture(wallHex, 2, 2), { roughness: 0.9 });
  const timberMat = makeClay(0x634531, { roughness: 0.88 });
  const doorMat = makeTexturedPBR(getWoodPlankTexture('#8c5d3c', 1, 1));

  // 1) Stone foundation plinth
  const plinth = new THREE.Mesh(makeRoundedBox(width + 0.24, 0.38, depth + 0.24, 0.05), stoneMat);
  plinth.position.y = 0.19;
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  g.add(plinth);

  // 2) Textured plaster walls
  const body = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), plasterMat);
  body.position.y = 0.36 + height / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // 3) Exposed dark-walnut half-timber corner posts & crossbeams!
  const beamT = 0.15;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(beamT, height + 0.04, beamT), timberMat);
      post.position.set(sx * (width / 2 - 0.02), 0.36 + height / 2, sz * (depth / 2 - 0.02));
      post.castShadow = true;
      g.add(post);
    }
  }
  // Horizontal top & mid trim beams
  for (const bh of [0.38 + height - 0.06, 0.38 + height * 0.56]) {
    const fBeam = new THREE.Mesh(new THREE.BoxGeometry(width + 0.06, 0.12, 0.1), timberMat);
    fBeam.position.set(0, bh, depth / 2 + 0.01);
    const sBeamL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, depth + 0.06), timberMat);
    sBeamL.position.set(-width / 2 - 0.01, bh, 0);
    const sBeamR = sBeamL.clone();
    sBeamR.position.x = width / 2 + 0.01;
    g.add(fBeam, sBeamL, sBeamR);
  }

  // 4) Overhanging shingled gabled roof!
  const roof = makeGabledRoof(width, ridgeHeight, depth, shingleColors);
  roof.position.y = 0.36 + height;
  g.add(roof);

  // 5) Brick chimney with terracotta cap
  if (hasChimney) {
    const chim = new THREE.Mesh(makeRoundedBox(0.55, 1.35, 0.55, 0.04), makeClay(0xb86658));
    chim.position.set(width * 0.28, 0.36 + height + ridgeHeight * 0.65, -depth * 0.18);
    chim.castShadow = true;
    const chimCap = new THREE.Mesh(makeRoundedBox(0.68, 0.12, 0.68, 0.03), makeClay(0x8c4c42));
    chimCap.position.set(chim.position.x, chim.position.y + 0.7, chim.position.z);
    g.add(chim, chimCap);
  }

  // 6) Paneled wooden entrance door + stone steps + warm wall lantern!
  const doorFrame = new THREE.Mesh(makeRoundedBox(1.18, 1.48, 0.14, 0.04), timberMat);
  doorFrame.position.set(0, 0.36 + 0.74, depth / 2 + 0.03);
  const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.96, 1.36, 0.08), doorMat);
  doorLeaf.position.set(0, 0.36 + 0.7, depth / 2 + 0.08);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), makeGlossy(PALETTE.brass));
  knob.position.set(0.32, 0.36 + 0.68, depth / 2 + 0.14);
  const step = new THREE.Mesh(makeRoundedBox(1.48, 0.18, 0.58, 0.04), stoneMat);
  step.position.set(0, 0.09, depth / 2 + 0.3);
  step.receiveShadow = true;
  g.add(doorFrame, doorLeaf, knob, step);

  // Warm glowing porch wall lantern!
  const lanternBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe69c, emissive: 0xffb347, emissiveIntensity: 1.1 })
  );
  lanternBulb.position.set(0.75, 0.36 + 1.32, depth / 2 + 0.22);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.12, 6), timberMat);
  lanternCap.position.set(0.75, 0.36 + 1.44, depth / 2 + 0.22);
  g.add(lanternBulb, lanternCap);

  // Striped fabric awning over door/shopfront
  if (hasAwning) {
    const awW = Math.min(width - 0.5, 2.4);
    const stripes = 6;
    const sw = awW / stripes;
    for (let i = 0; i < stripes; i++) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(sw, 0.07, 0.72),
        makeClay(i % 2 === 0 ? awningHex : 0xfff8eb)
      );
      strip.position.set(-awW / 2 + sw * (i + 0.5), 0.36 + 1.72, depth / 2 + 0.36);
      strip.rotation.x = 0.34;
      strip.castShadow = true;
      g.add(strip);
    }
  }

  // 7) Flowerbox windows on front & sides!
  if (windowCountFront >= 2 && width >= 4.2) {
    for (const side of [-1, 1]) {
      const win = makeStorybookWindow(0.82, 0.85, shutterHex, true);
      win.position.set(side * (width * 0.32), 0.36 + height * 0.54, depth / 2 + 0.04);
      g.add(win);
    }
  }
  // Side windows
  for (const side of [-1, 1]) {
    const swin = makeStorybookWindow(0.82, 0.85, shutterHex, true);
    swin.rotation.y = side * (Math.PI / 2);
    swin.position.set(side * (width / 2 + 0.04), 0.36 + height * 0.54, 0);
    g.add(swin);
  }

  return g;
}

/**
 * Multi-layered organic sculpted storybook tree (NO stick-and-ball lollipops!).
 * Variants: 'oak' (lush sunlit greens), 'autumn' (golden coral), 'sakura' (fluffy pink blossoms!)
 */
export function makeSculptedTree(variant = 'oak', scale = 1.0) {
  const g = new THREE.Group();
  const barkMat = makeClay(variant === 'sakura' ? 0x6b4b3c : 0x7a573d, { roughness: 0.94 });

  // Organic curved trunk via TubeGeometry!
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.65, 0.04),
    new THREE.Vector3(-0.05, 1.35, -0.04),
    new THREE.Vector3(0.04, 1.9, 0.02),
  ]);
  const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 8, 0.16, 8, false), barkMat);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Flared root buttresses
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const root = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.42, 6), barkMat);
    root.position.set(Math.cos(a) * 0.14, 0.14, Math.sin(a) * 0.14);
    root.rotation.z = -Math.cos(a) * 0.45;
    root.rotation.x = Math.sin(a) * 0.45;
    g.add(root);
  }

  // Two reaching upper limbs
  for (const side of [-1, 1]) {
    const limb = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.09, 0.85, 6), barkMat);
    limb.position.set(side * 0.32, 1.68, side * 0.1);
    limb.rotation.z = side * -0.58;
    g.add(limb);
  }

  const palettes = {
    oak: [0x6e9d63, 0x82b270, 0x99c47c, 0x5c8a54],
    sakura: [0xf7a8bd, 0xfcc3d3, 0xffe0ea, 0xe88ea8],
    pine: [0x4c7c5f, 0x5d9070, 0x72a680, 0x3f6b51],
  };
  const cols = palettes[variant] || palettes.oak;

  // 7 lush sculpted overlapping foliage puffs (soft faceted clay style!)
  const puffs = [
    [0, 2.38, 0, 0.92, 0.78, 0.92],
    [0.62, 2.02, 0.25, 0.68, 0.58, 0.68],
    [-0.65, 2.05, -0.18, 0.72, 0.6, 0.68],
    [0.18, 2.08, -0.62, 0.64, 0.55, 0.64],
    [-0.22, 1.98, 0.58, 0.66, 0.54, 0.66],
    [0.42, 2.52, -0.22, 0.56, 0.5, 0.56],
    [-0.36, 2.55, 0.28, 0.52, 0.48, 0.52],
  ];
  puffs.forEach(([x, y, z, rx, ry, rz], i) => {
    const puff = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.0, 2),
      makeClay(cols[i % cols.length], { roughness: 0.9 })
    );
    puff.position.set(x, y, z);
    puff.scale.set(rx, ry, rz);
    puff.rotation.set(i * 0.6, i * 1.1, 0);
    puff.castShadow = true;
    puff.receiveShadow = true;
    g.add(puff);
  });

  g.scale.setScalar(scale);
  return g;
}

/**
 * Cozy flowering shrub cluster for softening building corners & roadsides!
 */
export function makeFloweringBush(bloomHex = 0xf7b2be, scale = 1.0) {
  const g = new THREE.Group();
  const greenA = makeClay(0x6c9c64);
  const greenB = makeClay(0x83b376);
  const bloomMat = makeClay(bloomHex);

  const puffs = [
    [0, 0.28, 0, 0.38],
    [0.28, 0.22, 0.12, 0.28],
    [-0.26, 0.22, -0.1, 0.3],
    [0.05, 0.24, -0.25, 0.26],
  ];
  puffs.forEach(([x, y, z, r], i) => {
    const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), i % 2 === 0 ? greenA : greenB);
    m.position.set(x, y, z);
    m.scale.set(1.1, 0.85, 1.1);
    m.castShadow = true;
    g.add(m);
  });

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 7, 6), bloomMat);
    fl.position.set(Math.cos(a) * 0.32, 0.36 + (i % 2) * 0.12, Math.sin(a) * 0.28);
    g.add(fl);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * Vintage coastal harbor lamp post with curved iron arm & glowing warm glass lantern!
 */
export function makeVintageLampPost() {
  const g = new THREE.Group();
  const ironMat = makeClay(0x3a474f, { roughness: 0.65, metalness: 0.25 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.35, 10), ironMat);
  base.position.y = 0.175;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.075, 2.35, 10), ironMat);
  pole.position.y = 1.35;
  pole.castShadow = true;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.08, 0.12, 8), ironMat);
  collar.position.y = 2.48;

  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.12, 0.34, 6),
    new THREE.MeshStandardMaterial({
      color: 0xffe8a6,
      emissive: 0xffb84d,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  glass.position.y = 2.68;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 6), ironMat);
  roof.position.y = 2.94;

  g.add(base, pole, collar, glass, roof);
  return g;
}

/**
 * Classic plump red vintage Harbor Town postbox!
 */
export function makeRedPostbox() {
  const g = new THREE.Group();
  const redMat = makeGlossy(0xd64f47, { roughness: 0.35 });
  const darkMat = makeClay(0x3b3532);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.16, 14), darkMat);
  plinth.position.y = 0.08;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.72, 16), redMat);
  body.position.y = 0.5;
  body.castShadow = true;
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), redMat);
  dome.position.y = 0.85;
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 16), redMat);
  brim.position.y = 0.86;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.05, 0.05), darkMat);
  slot.position.set(0, 0.72, 0.19);
  g.add(plinth, body, dome, brim, slot);
  return g;
}

/**
 * Festive coastal harbor bunting flags draped along a graceful catenary curve!
 */
export function makeHarborBunting(p1, p2, count = 9) {
  const g = new THREE.Group();
  const mid = p1.clone().lerp(p2, 0.5);
  mid.y -= 0.45;
  const curve = new THREE.QuadraticBezierCurve3(p1, mid, p2);

  const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.015, 5, false), makeClay(0x5d4a3a));
  g.add(rope);

  const flagCols = [0xe87b64, 0xf4cc5e, 0x7cb6d9, 0xfff8ec, 0x8fb398];
  for (let i = 1; i < count; i++) {
    const t = i / count;
    const pt = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const flag = new THREE.Mesh(
      new THREE.ConeGeometry(0.12, 0.24, 3),
      makeClay(flagCols[i % flagCols.length])
    );
    flag.rotation.x = Math.PI;
    flag.rotation.y = Math.atan2(tangent.x, tangent.z);
    flag.position.set(pt.x, pt.y - 0.11, pt.z);
    g.add(flag);
  }
  return g;
}

/**
 * Sculpted coastal granite boulder cluster for shorelines & Button Island!
 */
export function makeCoastalRocks(scale = 1.0) {
  const g = new THREE.Group();
  const cols = [0xb3aaa0, 0xc7bfb5, 0x9c948b];
  const specs = [
    [0, 0.24, 0, 0.65, 0.45, 0.55],
    [0.52, 0.18, 0.22, 0.42, 0.34, 0.44],
    [-0.45, 0.16, -0.2, 0.46, 0.3, 0.38],
  ];
  specs.forEach(([x, y, z, rx, ry, rz], i) => {
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), makeClay(cols[i % cols.length], { roughness: 0.94 }));
    rock.position.set(x, y, z);
    rock.scale.set(rx, ry, rz);
    rock.rotation.set(i * 0.4, i * 1.2, 0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    g.add(rock);
  });
  g.scale.setScalar(scale);
  return g;
}

/**
 * Proper curved-hull 3-Slot Harbor Freight Cargo Boat ("Puddle Post")!
 * Built with extruded pointed-bow boat hull, cream gunwale rim, wood plank deck,
 * glass wheelhouse with folded-envelope canopy roof, life rings, bow lantern & 3 cargo bays!
 */
export function makePuddlePostBoat() {
  const g = new THREE.Group();

  // Pointed curved boat planform shape (bow at +Z, stern at -Z)
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 1.85); // pointed bow!
  hullShape.bezierCurveTo(0.85, 1.45, 1.02, 0.4, 0.92, -1.45);
  hullShape.lineTo(0.74, -1.65);
  hullShape.lineTo(-0.74, -1.65);
  hullShape.lineTo(-0.92, -1.45);
  hullShape.bezierCurveTo(-1.02, 0.4, -0.85, 1.45, 0, 1.85);

  const hullGeom = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.54,
    bevelEnabled: true,
    bevelSegments: 3,
    bevelSize: 0.08,
    bevelThickness: 0.08,
  });
  hullGeom.rotateX(Math.PI / 2);

  // Teal lower hull
  const hull = new THREE.Mesh(hullGeom, makeClay(0x46929b, { roughness: 0.72 }));
  hull.position.y = 0.32;
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  // Cream upper gunwale trim band
  const trimGeom = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.12,
    bevelEnabled: true,
    bevelSegments: 2,
    bevelSize: 0.04,
    bevelThickness: 0.04,
  });
  trimGeom.rotateX(Math.PI / 2);
  const gunwale = new THREE.Mesh(trimGeom, makeClay(0xfff5e4, { roughness: 0.78 }));
  gunwale.scale.set(1.03, 1, 1.02);
  gunwale.position.y = 0.42;
  g.add(gunwale);

  // Warm planked timber deck
  const deckGeom = new THREE.ExtrudeGeometry(hullShape, { depth: 0.06, bevelEnabled: false });
  deckGeom.rotateX(Math.PI / 2);
  const deck = new THREE.Mesh(
    deckGeom,
    makeTexturedPBR(getWoodPlankTexture('#d7ab79', 2, 2))
  );
  deck.scale.set(0.88, 1, 0.9);
  deck.position.y = 0.41;
  deck.receiveShadow = true;
  g.add(deck);

  // Cozy open-side wooden wheelhouse cabin with glass windscreen & folded-envelope peaked roof!
  const woodMat = makeClay(0xfff4df, { roughness: 0.82 });
  const trimWood = makeClay(0x7c5439, { roughness: 0.85 });

  for (const px of [-0.66, 0.66]) {
    for (const pz of [-0.35, 0.82]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 1.12, 8), woodMat);
      post.position.set(px, 0.96, pz);
      post.castShadow = true;
      g.add(post);
    }
  }

  // Front glass windscreen frame
  const screen = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.56, 0.05), makeGlass(0xdcf6ff, 0.42));
  screen.position.set(0, 1.15, 0.82);
  const dash = new THREE.Mesh(makeRoundedBox(1.3, 0.42, 0.34, 0.05), trimWood);
  dash.position.set(0, 0.62, 0.76);
  g.add(screen, dash);

  // Folded-envelope peaked canopy roof!
  const roof = makeGabledRoof(1.42, 0.42, 1.48, ['#fff6e4', '#e5d6be', '#ffffff'], 0xc95f56);
  roof.position.set(0, 1.5, 0.24);
  g.add(roof);

  // Red wax seal medallion on front gable of boat roof!
  const boatSeal = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 12), makeGlossy(0xd94e48));
  boatSeal.rotation.x = Math.PI / 2;
  boatSeal.position.set(0, 1.72, 1.12);
  g.add(boatSeal);

  // Ship's wooden helm wheel with spokes
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.03, 8, 16), trimWood);
  wheel.position.set(0, 0.86, 0.56);
  g.add(wheel);

  // Glowing brass bow lantern!
  const bowLamp = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xffe594, emissive: 0xffb342, emissiveIntensity: 1.0 })
  );
  bowLamp.position.set(0, 0.68, 1.65);
  g.add(bowLamp);

  // Red & white striped life buoys mounted on hull sides!
  for (const side of [-1, 1]) {
    const buoy = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.065, 10, 18), makeClay(PALETTE.coral));
    buoy.rotation.y = Math.PI / 2;
    buoy.position.set(side * 0.96, 0.24, 0.1);
    g.add(buoy);
  }

  // 3 visible slatted wooden cargo crate bays on aft deck!
  const crateMat = makeTexturedPBR(getWoodPlankTexture('#dfb06e', 1, 1));
  const cargoMeshes = [];
  for (let i = 0; i < 3; i++) {
    const cGroup = new THREE.Group();
    const box = new THREE.Mesh(makeRoundedBox(0.46, 0.42, 0.46, 0.03), crateMat);
    box.castShadow = true;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.48), makeClay(0x6e4f38));
    cGroup.add(box, strap);
    cGroup.position.set((i - 1) * 0.49, 0.62, -0.98);
    cGroup.visible = false;
    g.add(cGroup);
    cargoMeshes.push(cGroup);
  }

  return { group: g, cargoMeshes };
}
