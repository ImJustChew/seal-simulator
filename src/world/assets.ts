import {
  Color3,
  Mesh,
  MeshBuilder,
  PointLight,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  TransformNode,
  Vector3,
  VertexData,
} from '@babylonjs/core';
import { getPlasterTex, getShingleTex, getStoneWallTex, getWoodPlankTex, makePBRMat } from './textures.ts';
import type { TimeOfDaySystem } from '../systems/timeOfDay.ts';

/**
 * High-Craft Babylon.js Architectural, Maritime & Nature Asset Kit!
 */

export interface BuildingOpts {
  name: string;
  width: number;
  height: number;
  depth: number;
  ridgeHeight: number;
  wallHex: string;
  shingle: [string, string, string];
  shutterHex: string;
  awningHex: string;
  stories?: 1 | 2;
  hasChimney?: boolean;
  hasAwning?: boolean;
}

/**
 * Builds an exact triangular front + back gable wall prism matching width w, depth d, ridgeHeight rh.
 */
function createGableMesh(scene: Scene, name: string, w: number, d: number, rh: number): Mesh {
  const hw = w * 0.5;
  const hd = d * 0.5;
  const positions = [
    // Front triangle (facing -Z)
    -hw, 0, -hd,
    hw, 0, -hd,
    0, rh, -hd,
    // Back triangle (facing +Z)
    -hw, 0, hd,
    0, rh, hd,
    hw, 0, hd,
    // Left slope inner cap (facing -X/+Y)
    -hw, 0, hd,
    -hw, 0, -hd,
    0, rh, -hd,
    0, rh, hd,
    // Right slope inner cap (facing +X/+Y)
    hw, 0, -hd,
    hw, 0, hd,
    0, rh, hd,
    0, rh, -hd,
  ];
  const uvs = [
    0, 0, 1, 0, 0.5, 1,
    0, 0, 0.5, 1, 1, 0,
    0, 0, 1, 0, 1, 1, 0, 1,
    0, 0, 1, 0, 1, 1, 0, 1,
  ];
  const indices = [
    0, 1, 2, // front (-Z)
    3, 4, 5, // back (+Z)
    6, 7, 8, 6, 8, 9, // left slope
    10, 11, 12, 10, 12, 13, // right slope
  ];
  const normals: number[] = [];
  VertexData.ComputeNormals(positions, indices, normals);
  const vd = new VertexData();
  vd.positions = positions;
  vd.indices = indices;
  vd.normals = normals;
  vd.uvs = uvs;
  const mesh = new Mesh(name, scene);
  vd.applyToMesh(mesh);
  return mesh;
}

export function createTimberBuilding(
  scene: Scene,
  opts: BuildingOpts,
  tod: TimeOfDaySystem,
  shadowGen?: ShadowGenerator
): TransformNode {
  const g = new TransformNode(opts.name, scene);
  const { width: w, height: h, depth: d, ridgeHeight: rh } = opts;

  const stoneMat = new StandardMaterial(`${opts.name}_stone`, scene);
  stoneMat.diffuseTexture = getStoneWallTex(scene, 2, 1);
  stoneMat.specularColor.set(0.05, 0.05, 0.05);

  const wallMat = new StandardMaterial(`${opts.name}_wall`, scene);
  wallMat.diffuseTexture = getPlasterTex(scene, opts.wallHex);
  wallMat.specularColor.set(0.04, 0.04, 0.04);

  const shingleMat = new StandardMaterial(`${opts.name}_shingle`, scene);
  shingleMat.diffuseTexture = getShingleTex(scene, opts.shingle[0], opts.shingle[1], opts.shingle[2], 3, 2);
  shingleMat.specularColor.set(0.08, 0.08, 0.08);

  const timberMat = makePBRMat(scene, `${opts.name}_timber`, '#5b3c28');
  const doorMat = new StandardMaterial(`${opts.name}_door`, scene);
  doorMat.diffuseTexture = getWoodPlankTex(scene, '#8c5d3c', 1, 1);
  doorMat.specularColor.set(0.08, 0.08, 0.08);
  const shutterMat = makePBRMat(scene, `${opts.name}_shutter`, opts.shutterHex);
  const creamMat = makePBRMat(scene, `${opts.name}_cream`, '#fffaf0');
  const awningMat = makePBRMat(scene, `${opts.name}_awning`, opts.awningHex);
  const brassMat = makePBRMat(scene, `${opts.name}_brass`, '#e5be5c', 0.25);
  const leafMat = makePBRMat(scene, `${opts.name}_leaf`, '#5a9456');
  const flowerColors = ['#f47f8a', '#ffd56b', '#ff9e7d', '#fff6e0'];

  const winMat = new StandardMaterial(`${opts.name}_win`, scene);
  winMat.diffuseColor = Color3.FromHexString('#ffebb8');
  winMat.emissiveColor = new Color3(0.35, 0.26, 0.14);
  tod.registerWindowMaterial(winMat);

  const cast = (m: Mesh) => {
    m.receiveShadows = true;
    shadowGen?.addShadowCaster(m);
    return m;
  };

  // 1. Stone foundation plinth with ground skirt so buildings NEVER float on subtle slopes
  const plinth = cast(MeshBuilder.CreateBox(`${opts.name}_pl`, { width: w + 0.42, height: 0.95, depth: d + 0.42 }, scene));
  plinth.position.y = 0.04;
  plinth.material = stoneMat;
  plinth.parent = g;

  const baseY = 0.5;

  // 2. Main stucco walls
  const body = cast(MeshBuilder.CreateBox(`${opts.name}_body`, { width: w, height: h, depth: d }, scene));
  body.position.y = baseY + h / 2;
  body.material = wallMat;
  body.parent = g;

  // 3. Dark walnut half-timber corner posts, sill & eave beams
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = MeshBuilder.CreateBox(`${opts.name}_p_${sx}_${sz}`, { width: 0.2, height: h + 0.08, depth: 0.2 }, scene);
      post.position.set(sx * (w / 2 - 0.02), baseY + h / 2, sz * (d / 2 - 0.02));
      post.material = timberMat;
      post.parent = g;
    }
  }
  for (const sz of [-1, 1]) {
    const eaveBeam = MeshBuilder.CreateBox(`${opts.name}_eb_${sz}`, { width: w + 0.14, height: 0.15, depth: 0.14 }, scene);
    eaveBeam.position.set(0, baseY + h - 0.04, sz * (d / 2 + 0.01));
    eaveBeam.material = timberMat;
    eaveBeam.parent = g;
  }

  // 4. Exact triangular gable fill (ZERO cylinder artifacts!)
  const gable = cast(createGableMesh(scene, `${opts.name}_gable`, w - 0.02, d - 0.02, rh));
  gable.position.y = baseY + h;
  gable.material = wallMat;
  gable.parent = g;

  // Charming round attic loft window in front gable!
  const atticRim = MeshBuilder.CreateTorus(`${opts.name}_arim`, { diameter: 0.72, thickness: 0.09, tessellation: 18 }, scene);
  atticRim.rotation.x = Math.PI / 2;
  atticRim.position.set(0, baseY + h + rh * 0.42, -d / 2 - 0.03);
  atticRim.material = creamMat;
  atticRim.parent = g;
  const atticGlass = MeshBuilder.CreateCylinder(`${opts.name}_agl`, { diameter: 0.64, height: 0.05, tessellation: 16 }, scene);
  atticGlass.rotation.x = Math.PI / 2;
  atticGlass.position.set(0, baseY + h + rh * 0.42, -d / 2 - 0.02);
  atticGlass.material = winMat;
  atticGlass.parent = g;

  // 5. Overhanging shingled pitched roof + walnut bargeboard trim!
  const overW = w + 0.86;
  const overD = d + 0.84;
  const halfW = overW / 2;
  const slopeLen = Math.hypot(halfW, rh) + 0.2;
  const slopeAngle = Math.atan2(rh, halfW);
  const peakY = baseY + h + rh + 0.12;

  for (const side of [-1, 1]) {
    const slope = cast(MeshBuilder.CreateBox(`${opts.name}_rf_${side}`, { width: slopeLen, height: 0.2, depth: overD }, scene));
    slope.position.set(side * (halfW * 0.5), baseY + h + rh * 0.5 + 0.08, 0);
    slope.rotation.z = side * -slopeAngle;
    slope.material = shingleMat;
    slope.parent = g;

    // Front & back decorative timber bargeboards under the eaves
    for (const sz of [-1, 1]) {
      const barge = MeshBuilder.CreateBox(`${opts.name}_bg_${side}_${sz}`, { width: slopeLen + 0.06, height: 0.14, depth: 0.12 }, scene);
      barge.position.set(side * (halfW * 0.5), baseY + h + rh * 0.5 - 0.02, sz * (overD / 2 - 0.05));
      barge.rotation.z = side * -slopeAngle;
      barge.material = timberMat;
      barge.parent = g;
    }
  }

  // Timber ridge beam along roof peak
  const ridge = MeshBuilder.CreateBox(`${opts.name}_ridge`, { width: 0.24, height: 0.22, depth: overD + 0.16 }, scene);
  ridge.position.y = peakY;
  ridge.material = timberMat;
  ridge.parent = g;

  // 6. Brick Chimney + Chimney Pot
  if (opts.hasChimney !== false) {
    const brickMat = makePBRMat(scene, `${opts.name}_brick`, '#b86354');
    const chim = cast(MeshBuilder.CreateBox(`${opts.name}_ch`, { width: 0.7, height: 1.75, depth: 0.7 }, scene));
    chim.position.set(w * 0.27, baseY + h + rh * 0.65, d * 0.16);
    chim.material = brickMat;
    chim.parent = g;

    const chimCap = MeshBuilder.CreateBox(`${opts.name}_chc`, { width: 0.86, height: 0.16, depth: 0.86 }, scene);
    chimCap.position.set(w * 0.27, baseY + h + rh * 0.65 + 0.92, d * 0.16);
    chimCap.material = stoneMat;
    chimCap.parent = g;

    const pot = MeshBuilder.CreateCylinder(`${opts.name}_chp`, { diameterTop: 0.34, diameterBottom: 0.4, height: 0.34, tessellation: 10 }, scene);
    pot.position.set(w * 0.27, baseY + h + rh * 0.65 + 1.15, d * 0.16);
    pot.material = makePBRMat(scene, `${opts.name}_pot`, '#c9785c');
    pot.parent = g;
  }

  // 7. Paneled Front Entrance Door + Brass Knob + Double Stone Steps + Warm Porch Lantern!
  const doorFrame = MeshBuilder.CreateBox(`${opts.name}_df`, { width: 1.4, height: 1.72, depth: 0.2 }, scene);
  doorFrame.position.set(0, baseY + 0.86, -d / 2 - 0.04);
  doorFrame.material = timberMat;
  doorFrame.parent = g;

  const doorLeaf = MeshBuilder.CreateBox(`${opts.name}_dl`, { width: 1.14, height: 1.58, depth: 0.12 }, scene);
  doorLeaf.position.set(0, baseY + 0.79, -d / 2 - 0.1);
  doorLeaf.material = doorMat;
  doorLeaf.parent = g;

  // Brass doorknob & tiny door window
  const knob = MeshBuilder.CreateSphere(`${opts.name}_knob`, { diameter: 0.1, segments: 8 }, scene);
  knob.position.set(0.38, baseY + 0.78, -d / 2 - 0.18);
  knob.material = brassMat;
  knob.parent = g;

  const dWin = MeshBuilder.CreateBox(`${opts.name}_dwin`, { width: 0.44, height: 0.42, depth: 0.06 }, scene);
  dWin.position.set(0, baseY + 1.2, -d / 2 - 0.15);
  dWin.material = winMat;
  dWin.parent = g;

  const step1 = MeshBuilder.CreateBox(`${opts.name}_st1`, { width: 1.9, height: 0.28, depth: 0.78 }, scene);
  step1.position.set(0, 0.34, -d / 2 - 0.38);
  step1.material = stoneMat;
  step1.parent = g;

  const step2 = MeshBuilder.CreateBox(`${opts.name}_st2`, { width: 2.25, height: 0.22, depth: 1.15 }, scene);
  step2.position.set(0, 0.11, -d / 2 - 0.56);
  step2.material = stoneMat;
  step2.parent = g;

  // Cozy Brass Wall Lantern beside the door
  const sconce = MeshBuilder.CreateSphere(`${opts.name}_sc`, { diameter: 0.22, segments: 10 }, scene);
  sconce.position.set(0.92, baseY + 1.48, -d / 2 - 0.2);
  sconce.material = winMat;
  sconce.parent = g;

  // Striped Awning over front door with scalloped edge
  if (opts.hasAwning !== false) {
    const stripes = 6;
    const awW = Math.min(w - 0.8, 2.75);
    const sw = awW / stripes;
    for (let i = 0; i < stripes; i++) {
      const strip = MeshBuilder.CreateBox(`${opts.name}_aw_${i}`, { width: sw, height: 0.08, depth: 0.92 }, scene);
      strip.position.set(-awW / 2 + sw * (i + 0.5), baseY + 1.96, -d / 2 - 0.44);
      strip.rotation.x = -0.36;
      strip.material = i % 2 === 0 ? awningMat : creamMat;
      strip.parent = g;
    }
  }

  // 8. Multi-Pane Glowing Windows with Cross-Mullions, Shutters & Blooming Flowerboxes!
  const addWindow = (wx: number, wy: number, wz: number, rotY: number, idx: number) => {
    const wg = new TransformNode(`${opts.name}_w_${idx}`, scene);
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    wg.parent = g;

    const fr = MeshBuilder.CreateBox('wf', { width: 1.12, height: 1.12, depth: 0.12 }, scene);
    fr.material = creamMat;
    fr.parent = wg;
    const gl = MeshBuilder.CreateBox('wgl', { width: 0.92, height: 0.92, depth: 0.08 }, scene);
    gl.position.z = -0.04;
    gl.material = winMat;
    gl.parent = wg;

    // Crisp white cross-mullions
    const mv = MeshBuilder.CreateBox('wmv', { width: 0.06, height: 0.94, depth: 0.06 }, scene);
    mv.position.z = -0.07;
    mv.material = creamMat;
    mv.parent = wg;
    const mh = MeshBuilder.CreateBox('wmh', { width: 0.94, height: 0.06, depth: 0.06 }, scene);
    mh.position.z = -0.07;
    mh.material = creamMat;
    mh.parent = wg;

    for (const s of [-1, 1]) {
      const sh = MeshBuilder.CreateBox(`sh_${s}`, { width: 0.34, height: 1.12, depth: 0.08 }, scene);
      sh.position.set(s * 0.73, 0, -0.04);
      sh.material = shutterMat;
      sh.parent = wg;
    }

    // Window flowerbox with overflowing green leaves & blossoms!
    const fbox = MeshBuilder.CreateBox('fbx', { width: 1.18, height: 0.22, depth: 0.26 }, scene);
    fbox.position.set(0, -0.66, -0.14);
    fbox.material = timberMat;
    fbox.parent = wg;

    const foliage = MeshBuilder.CreateSphere('fblf', { diameter: 0.36, segments: 8 }, scene);
    foliage.scaling.set(2.8, 0.55, 0.72);
    foliage.position.set(0, -0.5, -0.16);
    foliage.material = leafMat;
    foliage.parent = wg;

    for (let f = 0; f < 4; f++) {
      const fl = MeshBuilder.CreateSphere(`fl_${f}`, { diameter: 0.14, segments: 6 }, scene);
      fl.position.set(-0.36 + f * 0.24, -0.44 + (f % 2) * 0.05, -0.2);
      fl.material = makePBRMat(scene, `${opts.name}_flm_${f}`, flowerColors[(idx + f) % flowerColors.length]);
      fl.parent = wg;
    }
  };

  const stories = opts.stories ?? (h >= 5.0 ? 2 : 1);
  const gWinY = stories === 2 ? baseY + h * 0.27 : baseY + h * 0.56;

  if (w >= 4.4) {
    addWindow(-w * 0.32, gWinY, -d / 2 - 0.04, 0, 0);
    addWindow(w * 0.32, gWinY, -d / 2 - 0.04, 0, 1);
  }
  addWindow(-w / 2 - 0.04, gWinY, 0, Math.PI / 2, 2);
  addWindow(w / 2 + 0.04, gWinY, 0, -Math.PI / 2, 3);

  // Second story timber belt course + full upper row of glowing windows!
  if (stories === 2) {
    const beltY = baseY + h * 0.52;
    const belt = MeshBuilder.CreateBox(`${opts.name}_belt`, { width: w + 0.22, height: 0.18, depth: d + 0.22 }, scene);
    belt.position.y = beltY;
    belt.material = timberMat;
    belt.parent = g;

    const uWinY = baseY + h * 0.76;
    addWindow(0, uWinY, -d / 2 - 0.04, 0, 4);
    if (w >= 7.5) {
      addWindow(-w * 0.32, uWinY, -d / 2 - 0.04, 0, 5);
      addWindow(w * 0.32, uWinY, -d / 2 - 0.04, 0, 6);
    }
    addWindow(-w / 2 - 0.04, uWinY, 0, Math.PI / 2, 7);
    addWindow(w / 2 + 0.04, uWinY, 0, -Math.PI / 2, 8);
  }

  return g;
}

/**
 * Grand Clock Square Stone Clock Tower (right behind Seal Fountain, matching Page 1 Concept Art!)
 */
export function createClockTower(scene: Scene, tod: TimeOfDaySystem, shadowGen?: ShadowGenerator): TransformNode {
  const g = new TransformNode('clock_square_tower', scene);
  const stoneMat = new StandardMaterial('ct_stone', scene);
  stoneMat.diffuseTexture = getStoneWallTex(scene, 2, 3);
  stoneMat.specularColor.set(0.06, 0.06, 0.06);
  const creamMat = makePBRMat(scene, 'ct_cream', '#f6ecda');
  const roofMat = makePBRMat(scene, 'ct_roof', '#547b8c');
  const brassMat = makePBRMat(scene, 'ct_brass', '#e6bd57', 0.25);
  const faceMat = new StandardMaterial('ct_face', scene);
  faceMat.diffuseColor = Color3.FromHexString('#fff4cc');
  faceMat.emissiveColor = new Color3(0.42, 0.34, 0.18);
  tod.registerWindowMaterial(faceMat);

  const cast = (m: Mesh) => {
    m.receiveShadows = true;
    shadowGen?.addShadowCaster(m);
    return m;
  };

  const base = cast(MeshBuilder.CreateBox('ct_b', { width: 3.1, height: 1.6, depth: 3.1 }, scene));
  base.position.y = 0.8;
  base.material = stoneMat;
  base.parent = g;

  const shaft = cast(MeshBuilder.CreateBox('ct_s', { width: 2.4, height: 5.2, depth: 2.4 }, scene));
  shaft.position.y = 4.2;
  shaft.material = creamMat;
  shaft.parent = g;

  const belfry = cast(MeshBuilder.CreateBox('ct_bf', { width: 2.75, height: 1.8, depth: 2.75 }, scene));
  belfry.position.y = 7.4;
  belfry.material = stoneMat;
  belfry.parent = g;

  // 4 glowing clock dials on all sides!
  for (let side = 0; side < 4; side++) {
    const a = (side * Math.PI) / 2;
    const dial = MeshBuilder.CreateCylinder(`ct_d_${side}`, { diameter: 1.45, height: 0.12, tessellation: 20 }, scene);
    dial.rotation.x = Math.PI / 2;
    dial.rotation.y = a;
    dial.position.set(Math.sin(a) * 1.38, 7.4, Math.cos(a) * 1.38);
    dial.material = faceMat;
    dial.parent = g;

    const rim = MeshBuilder.CreateTorus(`ct_r_${side}`, { diameter: 1.5, thickness: 0.12, tessellation: 20 }, scene);
    rim.rotation.x = Math.PI / 2;
    rim.rotation.y = a;
    rim.position.set(Math.sin(a) * 1.42, 7.4, Math.cos(a) * 1.42);
    rim.material = brassMat;
    rim.parent = g;
  }

  const spire = cast(MeshBuilder.CreateCylinder('ct_sp', { diameterTop: 0.14, diameterBottom: 3.4, height: 2.6, tessellation: 4 }, scene));
  spire.rotation.y = Math.PI / 4;
  spire.position.y = 9.6;
  spire.material = roofMat;
  spire.parent = g;

  const finial = MeshBuilder.CreateSphere('ct_fin', { diameter: 0.42, segments: 10 }, scene);
  finial.position.y = 11.05;
  finial.material = brassMat;
  finial.parent = g;

  return g;
}

/**
 * Curved Stone Arch Pedestrian Bridge spanning the Harbor Canal between Market Street & Bath Lane!
 */
export function createStoneArchBridge(
  scene: Scene,
  spanX: number,
  widthZ: number,
  archRise: number,
  shadowGen?: ShadowGenerator
): TransformNode {
  const g = new TransformNode('canal_stone_bridge', scene);
  const stoneMat = new StandardMaterial('br_stone', scene);
  stoneMat.diffuseTexture = getStoneWallTex(scene, 4, 1);
  stoneMat.specularColor.set(0.06, 0.06, 0.06);
  const cobbleMat = makePBRMat(scene, 'br_cob', '#e6d6bc');
  const lampMat = new StandardMaterial('br_lamp', scene);
  lampMat.emissiveColor = Color3.FromHexString('#ffd980');

  const segs = 12;
  const hw = spanX * 0.5;
  for (let i = 0; i < segs; i++) {
    const u0 = -1 + (i / segs) * 2;
    const u1 = -1 + ((i + 1) / segs) * 2;
    const um = (u0 + u1) * 0.5;
    const x0 = u0 * hw;
    const x1 = u1 * hw;
    const y0 = archRise * (1 - u0 * u0);
    const y1 = archRise * (1 - u1 * u1);
    const ym = (y0 + y1) * 0.5;
    const len = Math.hypot(x1 - x0, y1 - y0) + 0.15;
    const tilt = Math.atan2(y1 - y0, x1 - x0);

    // Roadway slab
    const slab = MeshBuilder.CreateBox(`br_sl_${i}`, { width: len, height: 0.55, depth: widthZ }, scene);
    slab.position.set(um * hw, ym - 0.25, 0);
    slab.rotation.z = tilt;
    slab.material = cobbleMat;
    slab.receiveShadows = true;
    slab.parent = g;
    shadowGen?.addShadowCaster(slab);

    // Stone masonry side parapets
    for (const sz of [-1, 1]) {
      const wall = MeshBuilder.CreateBox(`br_pw_${i}_${sz}`, { width: len + 0.08, height: 1.05, depth: 0.45 }, scene);
      wall.position.set(um * hw, ym + 0.42, sz * (widthZ * 0.5 - 0.22));
      wall.rotation.z = tilt;
      wall.material = stoneMat;
      wall.receiveShadows = true;
      wall.parent = g;
      shadowGen?.addShadowCaster(wall);
    }
  }

  // Bridge stone piers anchoring both ends into the canal banks
  for (const sx of [-1, 1]) {
    const pier = MeshBuilder.CreateBox(`br_ab_${sx}`, { width: 3.2, height: 7.5, depth: widthZ + 0.6 }, scene);
    pier.position.set(sx * (hw - 0.8), -3.8, 0);
    pier.material = stoneMat;
    pier.parent = g;
  }

  // Warm stone bollards at the crest
  for (const sz of [-1, 1]) {
    const l = MeshBuilder.CreateSphere(`br_lp_${sz}`, { diameter: 0.45, segments: 10 }, scene);
    l.position.set(0, archRise + 1.25, sz * (widthZ * 0.5 - 0.22));
    l.material = lampMat;
    l.parent = g;
  }

  return g;
}

/**
 * Grand Cream-and-Teal Waterfront Water Bus Transfer Pavilion (straight from Page 1 Concept Art!)
 */
export function createWaterBusStation(scene: Scene, tod: TimeOfDaySystem, shadowGen?: ShadowGenerator): TransformNode {
  const g = new TransformNode('water_bus_station', scene);
  const creamMat = makePBRMat(scene, 'wbs_cream', '#fff6e6');
  const tealMat = makePBRMat(scene, 'wbs_teal', '#3c858f');
  const woodMat = makePBRMat(scene, 'wbs_wood', '#6e4c35');
  const glassMat = new StandardMaterial('wbs_glass', scene);
  glassMat.diffuseColor = Color3.FromHexString('#ffe9b2');
  glassMat.emissiveColor = new Color3(0.45, 0.36, 0.2);
  tod.registerWindowMaterial(glassMat);

  const cast = (m: Mesh) => {
    m.receiveShadows = true;
    shadowGen?.addShadowCaster(m);
    return m;
  };

  // Central arched terminal hall (open pass-through arcade along Z!)
  for (const sx of [-3.6, 3.6]) {
    const pillar = cast(MeshBuilder.CreateBox(`wbs_p_${sx}`, { width: 1.6, height: 4.4, depth: 4.8 }, scene));
    pillar.position.set(sx, 2.2, 0);
    pillar.material = creamMat;
    pillar.parent = g;
  }
  const archRoof = cast(MeshBuilder.CreateCylinder('wbs_arch', { diameter: 8.6, height: 5.4, tessellation: 20, arc: 0.5 }, scene));
  archRoof.rotation.x = Math.PI / 2;
  archRoof.position.set(0, 4.2, 0);
  archRoof.material = tealMat;
  archRoof.parent = g;

  const frontClock = MeshBuilder.CreateCylinder('wbs_clk', { diameter: 1.6, height: 0.2, tessellation: 18 }, scene);
  frontClock.rotation.x = Math.PI / 2;
  frontClock.position.set(0, 5.4, -2.75);
  frontClock.material = glassMat;
  frontClock.parent = g;

  // Flanking open teal roof colonnade wings!
  for (const side of [-1, 1]) {
    const wingRoof = cast(MeshBuilder.CreateBox(`wbs_wr_${side}`, { width: 7.2, height: 0.45, depth: 4.4 }, scene));
    wingRoof.position.set(side * 7.8, 3.6, 0);
    wingRoof.material = tealMat;
    wingRoof.parent = g;

    for (const px of [5.4, 8.2, 10.8]) {
      const col = MeshBuilder.CreateCylinder(`wbs_c_${side}_${px}`, { diameter: 0.26, height: 3.5 }, scene);
      col.position.set(side * px, 1.75, -1.7);
      col.material = woodMat;
      col.parent = g;
    }
  }
  return g;
}

/**
 * Sculpted Coastal Cliff Rock Boulder!
 */
export function createCoastalBoulder(scene: Scene, radius: number, shadowGen?: ShadowGenerator): Mesh {
  const rock = MeshBuilder.CreateIcoSphere(`rock_${Math.random()}`, { radius, subdivisions: 2 }, scene);
  rock.scaling.set(1.25, 0.78, 1.05);
  rock.material = makePBRMat(scene, 'coastal_rock_m', '#8d877f', 0.94);
  rock.receiveShadows = true;
  shadowGen?.addShadowCaster(rock);
  return rock;
}

/**
 * Clock Square Centerpiece: Tiered Stone Fountain with Carved Baby Seal Statue & Animated Water Jets!
 */
export function createSealFountain(
  scene: Scene,
  shadowGen?: ShadowGenerator
): { root: TransformNode; droplets: Mesh[] } {
  const root = new TransformNode('clock_square_fountain', scene);
  const stoneMat = new StandardMaterial('f_stone_m', scene);
  stoneMat.diffuseTexture = getStoneWallTex(scene, 4, 1);
  stoneMat.specularColor.set(0.08, 0.08, 0.08);
  const marbleMat = makePBRMat(scene, 'f_marble', '#ece4d8', 0.45);
  const bronzeSealMat = makePBRMat(scene, 'f_seal_statue', '#799993', 0.32);
  const pearlMat = makePBRMat(scene, 'f_pearl', '#f8d778', 0.2);
  const waterMat = makePBRMat(scene, 'f_water', '#5ed3e3', 0.12);
  waterMat.alpha = 0.84;

  const cast = (m: Mesh) => {
    m.receiveShadows = true;
    shadowGen?.addShadowCaster(m);
    return m;
  };

  // Outer carved stone curb + rim torus
  const base = cast(MeshBuilder.CreateCylinder('f_base', { diameter: 4.5, height: 0.72, tessellation: 28 }, scene));
  base.position.y = 0.36;
  base.material = stoneMat;
  base.parent = root;

  const rim = cast(MeshBuilder.CreateTorus('f_rim', { diameter: 4.3, thickness: 0.36, tessellation: 28 }, scene));
  rim.position.y = 0.74;
  rim.material = marbleMat;
  rim.parent = root;

  // Sparkling basin water nestled cleanly inside marble rim (above stone base y=0.72!)
  const pool = MeshBuilder.CreateCylinder('f_pool', { diameter: 4.05, height: 0.08, tessellation: 28 }, scene);
  pool.position.y = 0.74;
  pool.material = waterMat;
  pool.parent = root;

  // Central sculpted pedestal & upper bowl
  const ped = cast(MeshBuilder.CreateCylinder('f_ped', { diameterTop: 0.8, diameterBottom: 1.25, height: 1.35, tessellation: 18 }, scene));
  ped.position.y = 1.1;
  ped.material = marbleMat;
  ped.parent = root;

  const upperBowl = cast(MeshBuilder.CreateCylinder('f_ubowl', { diameterTop: 2.0, diameterBottom: 0.9, height: 0.42, tessellation: 20 }, scene));
  upperBowl.position.y = 1.85;
  upperBowl.material = marbleMat;
  upperBowl.parent = root;

  const upperWater = MeshBuilder.CreateCylinder('f_uwat', { diameter: 1.75, height: 0.08, tessellation: 20 }, scene);
  upperWater.position.y = 2.04;
  upperWater.material = waterMat;
  upperWater.parent = root;

  // Adorable Carved Seafoam-Bronze Baby Seal Statue perched on top balancing a golden pearl!
  const statNode = new TransformNode('f_seal_statue_node', scene);
  statNode.position.y = 2.06;
  statNode.parent = root;

  const sBody = cast(MeshBuilder.CreateSphere('fs_body', { diameter: 0.92, segments: 16 }, scene));
  sBody.scaling.set(0.85, 1.05, 1.15);
  sBody.position.set(0, 0.36, -0.04);
  sBody.material = bronzeSealMat;
  sBody.parent = statNode;

  const sHead = cast(MeshBuilder.CreateSphere('fs_head', { diameter: 0.58, segments: 14 }, scene));
  sHead.position.set(0, 0.88, 0.14);
  sHead.material = bronzeSealMat;
  sHead.parent = statNode;

  const sTail = cast(MeshBuilder.CreateSphere('fs_tail', { diameter: 0.42, segments: 12 }, scene));
  sTail.scaling.set(1.2, 0.45, 0.95);
  sTail.position.set(0, 0.25, -0.62);
  sTail.rotation.x = 0.55;
  sTail.material = bronzeSealMat;
  sTail.parent = statNode;

  for (const side of [-1, 1]) {
    const fl = MeshBuilder.CreateSphere(`fs_fl_${side}`, { diameter: 0.32, segments: 10 }, scene);
    fl.scaling.set(1.3, 0.32, 0.75);
    fl.position.set(side * 0.42, 0.35, 0.12);
    fl.rotation.z = side * -0.4;
    fl.material = bronzeSealMat;
    fl.parent = statNode;
  }

  const pearl = cast(MeshBuilder.CreateSphere('fs_pearl', { diameter: 0.34, segments: 12 }, scene));
  pearl.position.set(0, 1.32, 0.25);
  pearl.material = pearlMat;
  pearl.parent = statNode;

  // Animated water jet droplets arching from upper bowl into main basin!
  const dropMat = new StandardMaterial('f_drop_m', scene);
  dropMat.diffuseColor = Color3.FromHexString('#c4f6ff');
  dropMat.emissiveColor = new Color3(0.35, 0.55, 0.65);
  dropMat.alpha = 0.8;
  const droplets: Mesh[] = [];
  for (let i = 0; i < 16; i++) {
    const d = MeshBuilder.CreateSphere(`f_drop_${i}`, { diameter: 0.16, segments: 6 }, scene);
    d.material = dropMat;
    d.parent = root;
    droplets.push(d);
  }

  return { root, droplets };
}

/**
 * Lush Multi-Puff Sculpted Oak, Alpine Pine, or Sakura Tree!
 */
export function createSculptedTree(
  scene: Scene,
  variant: 'oak' | 'pine' | 'sakura' = 'oak',
  scale = 1.0,
  shadowGen?: ShadowGenerator
): TransformNode {
  const g = new TransformNode(`tree_${variant}`, scene);
  const barkMat = makePBRMat(scene, `bark_${variant}`, variant === 'sakura' ? '#6b493b' : '#7a553a');

  const trunk = MeshBuilder.CreateCylinder('tr_k', { diameterTop: 0.26, diameterBottom: 0.52, height: 2.3, tessellation: 10 }, scene);
  trunk.position.y = 1.05;
  trunk.material = barkMat;
  trunk.parent = g;
  shadowGen?.addShadowCaster(trunk);

  const palettes: Record<string, string[]> = {
    oak: ['#5f9454', '#76ab63', '#8cbf72', '#52824b'],
    pine: ['#3f6c52', '#4f7f62', '#629373', '#eef5fa'],
    sakura: ['#f59cb4', '#fbbcd0', '#ffdbe7', '#e583a0'],
  };
  const cols = palettes[variant];

  if (variant === 'pine') {
    for (let i = 0; i < 4; i++) {
      const cone = MeshBuilder.CreateCylinder(
        `pine_c_${i}`,
        { diameterTop: 0.16, diameterBottom: 3.0 - i * 0.55, height: 1.85, tessellation: 12 },
        scene
      );
      cone.position.y = 1.65 + i * 1.05;
      cone.material = makePBRMat(scene, `pine_m_${i}`, i === 3 ? '#eaf3fa' : cols[i % 3]);
      cone.parent = g;
      cone.receiveShadows = true;
      shadowGen?.addShadowCaster(cone);
    }
  } else {
    const puffs: [number, number, number, number][] = [
      [0, 3.05, 0, 2.05],
      [0.95, 2.5, 0.35, 1.55],
      [-0.98, 2.55, -0.28, 1.58],
      [0.32, 2.6, -0.92, 1.5],
      [-0.36, 2.48, 0.88, 1.52],
      [0.65, 3.15, -0.45, 1.25],
      [-0.62, 3.1, 0.42, 1.28],
    ];
    puffs.forEach(([x, y, z, d], i) => {
      const p = MeshBuilder.CreateSphere(`tf_${i}`, { diameter: d, segments: 12 }, scene);
      p.position.set(x, y, z);
      p.scaling.set(1.06, 0.82, 1.06);
      p.material = makePBRMat(scene, `tm_${variant}_${i}`, cols[i % cols.length]);
      p.parent = g;
      p.receiveShadows = true;
      shadowGen?.addShadowCaster(p);
    });
  }

  g.scaling.setAll(scale);
  return g;
}

/**
 * Cozy wooden harbor park bench with wrought-iron legs!
 */
export function createParkBench(scene: Scene, shadowGen?: ShadowGenerator): TransformNode {
  const g = new TransformNode('park_bench', scene);
  const wood = new StandardMaterial('bench_wood', scene);
  wood.diffuseTexture = getWoodPlankTex(scene, '#b87d4b', 1, 1);
  const iron = makePBRMat(scene, 'bench_iron', '#36424a', 0.55);

  const seat = MeshBuilder.CreateBox('b_seat', { width: 2.0, height: 0.1, depth: 0.62 }, scene);
  seat.position.set(0, 0.52, 0);
  seat.material = wood;
  seat.parent = g;
  shadowGen?.addShadowCaster(seat);

  const back = MeshBuilder.CreateBox('b_back', { width: 2.0, height: 0.44, depth: 0.08 }, scene);
  back.position.set(0, 0.88, 0.28);
  back.rotation.x = -0.18;
  back.material = wood;
  back.parent = g;
  shadowGen?.addShadowCaster(back);

  for (const sx of [-0.78, 0.78]) {
    const leg = MeshBuilder.CreateBox(`b_leg_${sx}`, { width: 0.1, height: 0.52, depth: 0.58 }, scene);
    leg.position.set(sx, 0.26, 0);
    leg.material = iron;
    leg.parent = g;
  }
  return g;
}

/**
 * Flowering village hedge / bush cluster!
 */
export function createFloweringBush(scene: Scene, hasFlowers = true): TransformNode {
  const g = new TransformNode('bush', scene);
  const g1 = makePBRMat(scene, 'bush_g1', '#619957');
  const g2 = makePBRMat(scene, 'bush_g2', '#78b068');
  const flCols = ['#ffb4c2', '#ffe082', '#fff7e8'];
  for (const [x, y, z, d, i] of [
    [0, 0.42, 0, 0.95, 0],
    [0.42, 0.34, 0.15, 0.72, 1],
    [-0.4, 0.32, -0.12, 0.68, 2],
  ] as [number, number, number, number, number][]) {
    const p = MeshBuilder.CreateSphere(`bp_${i}`, { diameter: d, segments: 10 }, scene);
    p.position.set(x, y, z);
    p.scaling.set(1.1, 0.85, 1.05);
    p.material = i % 2 === 0 ? g1 : g2;
    p.parent = g;
  }
  if (hasFlowers) {
    for (let f = 0; f < 5; f++) {
      const a = (f / 5) * Math.PI * 2;
      const fl = MeshBuilder.CreateSphere(`bfl_${f}`, { diameter: 0.14, segments: 6 }, scene);
      fl.position.set(Math.cos(a) * 0.45, 0.58 + (f % 2) * 0.12, Math.sin(a) * 0.36);
      fl.material = makePBRMat(scene, `bfl_m_${f}`, flCols[f % flCols.length]);
      fl.parent = g;
    }
  }
  return g;
}

/**
 * Vintage coastal harbor lamp post with automatic dusk/night PointLight!
 */
export function createLampPost(scene: Scene, tod: TimeOfDaySystem, pos: Vector3): TransformNode {
  const g = new TransformNode('lamp_post', scene);
  g.position.copyFrom(pos);

  const iron = makePBRMat(scene, 'iron_mat', '#3a474f', 0.55);
  const plinth = MeshBuilder.CreateCylinder('lp_pl', { diameterTop: 0.24, diameterBottom: 0.36, height: 0.45, tessellation: 8 }, scene);
  plinth.position.y = 0.22;
  plinth.material = iron;
  plinth.parent = g;

  const pole = MeshBuilder.CreateCylinder('lp_p', { diameterTop: 0.11, diameterBottom: 0.18, height: 3.1, tessellation: 10 }, scene);
  pole.position.y = 1.65;
  pole.material = iron;
  pole.parent = g;

  const bulbMat = new StandardMaterial(`lp_b_${pos.x}_${pos.z}`, scene);
  bulbMat.diffuseColor = Color3.FromHexString('#ffe8a6');
  bulbMat.emissiveColor = new Color3(0.35, 0.26, 0.1);
  tod.registerWindowMaterial(bulbMat);

  const lantern = MeshBuilder.CreateCylinder('lp_g', { diameterTop: 0.42, diameterBottom: 0.28, height: 0.46, tessellation: 6 }, scene);
  lantern.position.y = 3.35;
  lantern.material = bulbMat;
  lantern.parent = g;

  const cap = MeshBuilder.CreateCylinder('lp_cap', { diameterTop: 0.04, diameterBottom: 0.58, height: 0.26, tessellation: 6 }, scene);
  cap.position.y = 3.68;
  cap.material = iron;
  cap.parent = g;

  const light = new PointLight(`lp_l_${pos.x}_${pos.z}`, new Vector3(0, 3.3, 0), scene);
  light.parent = g;
  light.diffuse = Color3.FromHexString('#ffc168');
  light.range = 15;
  light.intensity = 0;
  tod.registerNightLight(light);

  return g;
}

/**
 * Curved-hull 3-Slot Harbor Freight Cargo Boat ("Puddle Post")!
 */
export function createPuddlePostBoat(scene: Scene, shadowGen?: ShadowGenerator): { root: TransformNode; cargoMeshes: Mesh[] } {
  const g = new TransformNode('puddle_post_boat', scene);

  const hullMat = makePBRMat(scene, 'boat_hull', '#43909b', 0.65);
  const creamMat = makePBRMat(scene, 'boat_cream', '#fff6e5', 0.78);
  const deckMat = new StandardMaterial('boat_deck', scene);
  deckMat.diffuseTexture = getWoodPlankTex(scene, '#d6a976', 2, 2);
  const coralMat = makePBRMat(scene, 'boat_coral', '#e87b64');
  const woodDark = makePBRMat(scene, 'boat_wdark', '#6e4d35');

  // Sculpted rounded boat hull (smooth tapered cylinder/sphere + flat deck gunwale cleanly above hull!)
  const hull = MeshBuilder.CreateSphere('b_hull', { diameter: 2.35, segments: 20 }, scene);
  hull.scaling.set(1.0, 0.36, 2.25);
  hull.position.set(0, 0.12, 0.25);
  hull.material = hullMat;
  hull.parent = g;
  shadowGen?.addShadowCaster(hull);

  const trim = MeshBuilder.CreateTorus('b_trim', { diameter: 2.3, thickness: 0.14, tessellation: 24 }, scene);
  trim.scaling.set(1.0, 1.0, 2.15);
  trim.position.set(0, 0.56, 0.25);
  trim.material = creamMat;
  trim.parent = g;

  const deck = MeshBuilder.CreateCylinder('b_deck', { diameter: 2.12, height: 0.12, tessellation: 24 }, scene);
  deck.scaling.set(1.0, 1.0, 2.06);
  deck.position.set(0, 0.54, 0.25);
  deck.material = deckMat;
  deck.parent = g;

  // Canopy posts + Folded-Envelope Cabin Roof!
  for (const px of [-0.82, 0.82]) {
    for (const pz of [-0.25, 1.15]) {
      const post = MeshBuilder.CreateCylinder(`bp_${px}_${pz}`, { diameter: 0.09, height: 1.35 }, scene);
      post.position.set(px, 1.2, pz);
      post.material = creamMat;
      post.parent = g;
    }
  }
  const roof = MeshBuilder.CreateBox('b_roof', { width: 2.1, height: 0.18, depth: 1.8 }, scene);
  roof.position.set(0, 1.92, 0.45);
  roof.material = creamMat;
  roof.parent = g;
  shadowGen?.addShadowCaster(roof);

  const wax = MeshBuilder.CreateCylinder('b_wax', { diameter: 0.34, height: 0.08 }, scene);
  wax.rotation.x = Math.PI / 2;
  wax.position.set(0, 1.92, 1.37);
  wax.material = coralMat;
  wax.parent = g;

  // Life rings on hull sides
  for (const side of [-1, 1]) {
    const buoy = MeshBuilder.CreateTorus(`b_buoy_${side}`, { diameter: 0.52, thickness: 0.14 }, scene);
    buoy.rotation.z = Math.PI / 2;
    buoy.position.set(side * 1.18, 0.42, 0.2);
    buoy.material = coralMat;
    buoy.parent = g;
  }

  // Ship helm wheel
  const wheel = MeshBuilder.CreateTorus('b_wheel', { diameter: 0.46, thickness: 0.065 }, scene);
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(0, 1.12, 0.92);
  wheel.material = woodDark;
  wheel.parent = g;

  // 3 Visible Aft Cargo Crate Slots!
  const crateMat = new StandardMaterial('b_crate_mat', scene);
  crateMat.diffuseTexture = getWoodPlankTex(scene, '#dfb06e', 1, 1);
  const cargoMeshes: Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const cr = MeshBuilder.CreateBox(`b_crate_${i}`, { width: 0.54, height: 0.5, depth: 0.54 }, scene);
    cr.position.set((i - 1) * 0.58, 0.84, -1.05);
    cr.material = crateMat;
    cr.setEnabled(false);
    cr.parent = g;
    cargoMeshes.push(cr);
  }

  return { root: g, cargoMeshes };
}
