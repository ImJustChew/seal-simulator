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
  hasChimney?: boolean;
  hasAwning?: boolean;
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
  wallMat.specularColor.set(0.05, 0.05, 0.05);

  const shingleMat = new StandardMaterial(`${opts.name}_shingle`, scene);
  shingleMat.diffuseTexture = getShingleTex(scene, opts.shingle[0], opts.shingle[1], opts.shingle[2], 3, 2);
  shingleMat.specularColor.set(0.08, 0.08, 0.08);

  const timberMat = makePBRMat(scene, `${opts.name}_timber`, '#5e402c');
  const doorMat = new StandardMaterial(`${opts.name}_door`, scene);
  doorMat.diffuseTexture = getWoodPlankTex(scene, '#8c5d3c', 1, 1);
  const shutterMat = makePBRMat(scene, `${opts.name}_shutter`, opts.shutterHex);
  const creamMat = makePBRMat(scene, `${opts.name}_cream`, '#fffaf0');
  const awningMat = makePBRMat(scene, `${opts.name}_awning`, opts.awningHex);

  const winMat = new StandardMaterial(`${opts.name}_win`, scene);
  winMat.diffuseColor = Color3.FromHexString('#ffebb8');
  winMat.emissiveColor = new Color3(0.4, 0.3, 0.16);
  tod.registerWindowMaterial(winMat);

  const cast = (m: Mesh) => {
    m.receiveShadows = true;
    shadowGen?.addShadowCaster(m);
    return m;
  };

  // Stone foundation plinth
  const plinth = cast(MeshBuilder.CreateBox(`${opts.name}_pl`, { width: w + 0.35, height: 0.45, depth: d + 0.35 }, scene));
  plinth.position.y = 0.22;
  plinth.material = stoneMat;
  plinth.parent = g;

  // Main stucco walls
  const body = cast(MeshBuilder.CreateBox(`${opts.name}_body`, { width: w, height: h, depth: d }, scene));
  body.position.y = 0.44 + h / 2;
  body.material = wallMat;
  body.parent = g;

  // Dark walnut half-timber corner & horizontal beams
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = MeshBuilder.CreateBox(`${opts.name}_p_${sx}_${sz}`, { width: 0.18, height: h + 0.06, depth: 0.18 }, scene);
      post.position.set(sx * (w / 2 - 0.02), 0.44 + h / 2, sz * (d / 2 - 0.02));
      post.material = timberMat;
      post.parent = g;
    }
  }
  const fBeam = MeshBuilder.CreateBox(`${opts.name}_fb`, { width: w + 0.08, height: 0.14, depth: 0.12 }, scene);
  fBeam.position.set(0, 0.44 + h - 0.06, -d / 2 - 0.02);
  fBeam.material = timberMat;
  fBeam.parent = g;

  // Overhanging shingled pitched gabled roof (Front faces -Z toward Harbor Bay!)
  const overW = w + 0.72;
  const overD = d + 0.68;
  const halfW = overW / 2;
  const slopeLen = Math.hypot(halfW, rh) + 0.16;
  const slopeAngle = Math.atan2(rh, halfW);

  for (const side of [-1, 1]) {
    const slope = cast(MeshBuilder.CreateBox(`${opts.name}_rf_${side}`, { width: slopeLen, height: 0.18, depth: overD }, scene));
    slope.position.set(side * (halfW * 0.5), 0.44 + h + rh * 0.5 + 0.06, 0);
    slope.rotation.z = side * -slopeAngle;
    slope.material = shingleMat;
    slope.parent = g;
  }

  // Triangular gable fills front & back
  const gablePrism = MeshBuilder.CreateCylinder(
    `${opts.name}_gable`,
    { diameter: w * 1.16, height: d - 0.05, tessellation: 3 },
    scene
  );
  gablePrism.rotation.x = Math.PI / 2;
  gablePrism.rotation.z = Math.PI / 6;
  gablePrism.scaling.set(1, 1, (rh * 2) / (w * 1.16));
  gablePrism.position.set(0, 0.44 + h + rh * 0.34, 0);
  gablePrism.material = wallMat;
  gablePrism.parent = g;

  const ridge = MeshBuilder.CreateCylinder(`${opts.name}_ridge`, { diameter: 0.24, height: overD + 0.12, tessellation: 8 }, scene);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.y = 0.44 + h + rh + 0.1;
  ridge.material = timberMat;
  ridge.parent = g;

  if (opts.hasChimney !== false) {
    const chim = cast(MeshBuilder.CreateBox(`${opts.name}_ch`, { width: 0.65, height: 1.5, depth: 0.65 }, scene));
    chim.position.set(w * 0.28, 0.44 + h + rh * 0.65, d * 0.18);
    chim.material = makePBRMat(scene, `${opts.name}_brick`, '#b86658');
    chim.parent = g;
  }

  // Paneled Entrance Door facing -Z + Stone Step + Warm Glowing Wall Lantern!
  const doorFrame = MeshBuilder.CreateBox(`${opts.name}_df`, { width: 1.35, height: 1.65, depth: 0.18 }, scene);
  doorFrame.position.set(0, 0.44 + 0.82, -d / 2 - 0.04);
  doorFrame.material = timberMat;
  doorFrame.parent = g;

  const doorLeaf = MeshBuilder.CreateBox(`${opts.name}_dl`, { width: 1.12, height: 1.52, depth: 0.1 }, scene);
  doorLeaf.position.set(0, 0.44 + 0.76, -d / 2 - 0.1);
  doorLeaf.material = doorMat;
  doorLeaf.parent = g;

  const step = MeshBuilder.CreateBox(`${opts.name}_st`, { width: 1.75, height: 0.22, depth: 0.72 }, scene);
  step.position.set(0, 0.11, -d / 2 - 0.36);
  step.material = stoneMat;
  step.parent = g;

  // Striped Awning over front door
  if (opts.hasAwning !== false) {
    const stripes = 6;
    const awW = Math.min(w - 0.6, 2.7);
    const sw = awW / stripes;
    for (let i = 0; i < stripes; i++) {
      const strip = MeshBuilder.CreateBox(`${opts.name}_aw_${i}`, { width: sw, height: 0.08, depth: 0.86 }, scene);
      strip.position.set(-awW / 2 + sw * (i + 0.5), 0.44 + 1.92, -d / 2 - 0.42);
      strip.rotation.x = -0.34;
      strip.material = i % 2 === 0 ? awningMat : creamMat;
      strip.parent = g;
    }
  }

  // Paned Glowing Windows with Pastel Shutters & Flowerboxes!
  const addWindow = (wx: number, wy: number, wz: number, rotY: number) => {
    const wg = new TransformNode(`${opts.name}_w_${wx}_${wz}`, scene);
    wg.position.set(wx, wy, wz);
    wg.rotation.y = rotY;
    wg.parent = g;

    const fr = MeshBuilder.CreateBox('wf', { width: 1.05, height: 1.05, depth: 0.1 }, scene);
    fr.material = creamMat;
    fr.parent = wg;
    const gl = MeshBuilder.CreateBox('wgl', { width: 0.88, height: 0.88, depth: 0.06 }, scene);
    gl.position.z = -0.04;
    gl.material = winMat;
    gl.parent = wg;

    for (const s of [-1, 1]) {
      const sh = MeshBuilder.CreateBox(`sh_${s}`, { width: 0.32, height: 1.05, depth: 0.07 }, scene);
      sh.position.set(s * 0.7, 0, -0.04);
      sh.material = shutterMat;
      sh.parent = wg;
    }
    const fbox = MeshBuilder.CreateBox('fbx', { width: 1.08, height: 0.2, depth: 0.22 }, scene);
    fbox.position.set(0, -0.62, -0.1);
    fbox.material = timberMat;
    fbox.parent = wg;
  };

  if (w >= 4.4) {
    addWindow(-w * 0.32, 0.44 + h * 0.56, -d / 2 - 0.04, 0);
    addWindow(w * 0.32, 0.44 + h * 0.56, -d / 2 - 0.04, 0);
  }
  addWindow(-w / 2 - 0.04, 0.44 + h * 0.56, 0, Math.PI / 2);
  addWindow(w / 2 + 0.04, 0.44 + h * 0.56, 0, -Math.PI / 2);

  return g;
}

/**
 * Multi-puff sculpted oak, pine, or sakura tree!
 */
export function createSculptedTree(
  scene: Scene,
  variant: 'oak' | 'pine' | 'sakura' = 'oak',
  scale = 1.0,
  shadowGen?: ShadowGenerator
): TransformNode {
  const g = new TransformNode(`tree_${variant}`, scene);
  const barkMat = makePBRMat(scene, `bark_${variant}`, variant === 'sakura' ? '#6b4b3c' : '#7a573d');

  const trunk = MeshBuilder.CreateCylinder('tr_k', { diameterTop: 0.24, diameterBottom: 0.42, height: 2.2, tessellation: 8 }, scene);
  trunk.position.y = 1.1;
  trunk.material = barkMat;
  trunk.parent = g;
  shadowGen?.addShadowCaster(trunk);

  const palettes: Record<string, string[]> = {
    oak: ['#6d9e62', '#82b370', '#96c27b', '#5a8853'],
    pine: ['#457357', '#568868', '#689b78', '#f2f7fc'],
    sakura: ['#f7a8bd', '#fcc3d3', '#ffe0ea', '#e88ea8'],
  };
  const cols = palettes[variant];

  if (variant === 'pine') {
    for (let i = 0; i < 3; i++) {
      const cone = MeshBuilder.CreateCylinder(
        `pine_c_${i}`,
        { diameterTop: 0.1, diameterBottom: 2.6 - i * 0.55, height: 1.9, tessellation: 8 },
        scene
      );
      cone.position.y = 1.8 + i * 1.15;
      cone.material = makePBRMat(scene, `pine_m_${i}`, i === 2 ? '#e9f2f7' : cols[i]);
      cone.parent = g;
      shadowGen?.addShadowCaster(cone);
    }
  } else {
    const puffs: [number, number, number, number][] = [
      [0, 2.75, 0, 1.85],
      [0.85, 2.25, 0.35, 1.3],
      [-0.88, 2.28, -0.25, 1.35],
      [0.25, 2.32, -0.82, 1.25],
      [-0.28, 2.2, 0.78, 1.28],
    ];
    puffs.forEach(([x, y, z, d], i) => {
      const p = MeshBuilder.CreateIcoSphere(`tf_${i}`, { radius: d * 0.5, subdivisions: 2 }, scene);
      p.position.set(x, y, z);
      p.scaling.set(1.05, 0.84, 1.05);
      p.material = makePBRMat(scene, `tm_${variant}_${i}`, cols[i % cols.length]);
      p.parent = g;
      shadowGen?.addShadowCaster(p);
    });
  }

  g.scaling.setAll(scale);
  return g;
}

/**
 * Vintage coastal harbor lamp post with automatic dusk/night PointLight!
 */
export function createLampPost(scene: Scene, tod: TimeOfDaySystem, pos: Vector3): TransformNode {
  const g = new TransformNode('lamp_post', scene);
  g.position.copyFrom(pos);

  const iron = makePBRMat(scene, 'iron_mat', '#3a474f', 0.6);
  const pole = MeshBuilder.CreateCylinder('lp_p', { diameterTop: 0.11, diameterBottom: 0.18, height: 3.1, tessellation: 8 }, scene);
  pole.position.y = 1.55;
  pole.material = iron;
  pole.parent = g;

  const bulbMat = new StandardMaterial(`lp_b_${pos.x}_${pos.z}`, scene);
  bulbMat.diffuseColor = Color3.FromHexString('#ffe8a6');
  bulbMat.emissiveColor = new Color3(0.4, 0.3, 0.1);
  tod.registerWindowMaterial(bulbMat);

  const lantern = MeshBuilder.CreateCylinder('lp_g', { diameterTop: 0.38, diameterBottom: 0.26, height: 0.42, tessellation: 6 }, scene);
  lantern.position.y = 3.25;
  lantern.material = bulbMat;
  lantern.parent = g;

  const cap = MeshBuilder.CreateCylinder('lp_cap', { diameterTop: 0.04, diameterBottom: 0.55, height: 0.24, tessellation: 6 }, scene);
  cap.position.y = 3.56;
  cap.material = iron;
  cap.parent = g;

  const light = new PointLight(`lp_l_${pos.x}_${pos.z}`, new Vector3(0, 3.2, 0), scene);
  light.parent = g;
  light.diffuse = Color3.FromHexString('#ffc168');
  light.range = 16;
  light.intensity = 0;
  tod.registerNightLight(light);

  return g;
}

/**
 * Curved-hull 3-Slot Harbor Freight Cargo Boat ("Puddle Post")!
 */
export function createPuddlePostBoat(scene: Scene, shadowGen?: ShadowGenerator): { root: TransformNode; cargoMeshes: Mesh[] } {
  const g = new TransformNode('puddle_post_boat', scene);

  const hullMat = makePBRMat(scene, 'boat_hull', '#43909b', 0.68);
  const creamMat = makePBRMat(scene, 'boat_cream', '#fff6e5', 0.78);
  const deckMat = new StandardMaterial('boat_deck', scene);
  deckMat.diffuseTexture = getWoodPlankTex(scene, '#d6a976', 2, 2);
  const coralMat = makePBRMat(scene, 'boat_coral', '#e87b64');
  const woodDark = makePBRMat(scene, 'boat_wdark', '#6e4d35');

  const hull = MeshBuilder.CreateBox('b_hull', { width: 2.2, height: 0.68, depth: 3.6 }, scene);
  hull.position.y = 0.22;
  hull.material = hullMat;
  hull.parent = g;
  shadowGen?.addShadowCaster(hull);

  // Tapered pointed bow prow (+Z)
  const prow = MeshBuilder.CreateCylinder('b_prow', { diameterTop: 0.1, diameterBottom: 2.15, height: 1.5, tessellation: 4 }, scene);
  prow.rotation.x = Math.PI / 2;
  prow.rotation.y = Math.PI / 4;
  prow.scaling.set(0.72, 1, 0.34);
  prow.position.set(0, 0.22, 2.45);
  prow.material = hullMat;
  prow.parent = g;

  const deck = MeshBuilder.CreateBox('b_deck', { width: 1.98, height: 0.12, depth: 3.4 }, scene);
  deck.position.y = 0.56;
  deck.material = deckMat;
  deck.parent = g;

  // Canopy posts + Folded-Envelope Cabin Roof!
  for (const px of [-0.85, 0.85]) {
    for (const pz of [-0.25, 1.15]) {
      const post = MeshBuilder.CreateCylinder(`bp_${px}_${pz}`, { diameter: 0.09, height: 1.35 }, scene);
      post.position.set(px, 1.24, pz);
      post.material = creamMat;
      post.parent = g;
    }
  }
  const roof = MeshBuilder.CreateBox('b_roof', { width: 2.15, height: 0.18, depth: 1.85 }, scene);
  roof.position.set(0, 1.95, 0.45);
  roof.material = creamMat;
  roof.parent = g;
  shadowGen?.addShadowCaster(roof);

  const wax = MeshBuilder.CreateCylinder('b_wax', { diameter: 0.32, height: 0.08 }, scene);
  wax.rotation.x = Math.PI / 2;
  wax.position.set(0, 1.95, 1.4);
  wax.material = coralMat;
  wax.parent = g;

  // Life rings on hull sides
  for (const side of [-1, 1]) {
    const buoy = MeshBuilder.CreateTorus(`b_buoy_${side}`, { diameter: 0.52, thickness: 0.14 }, scene);
    buoy.rotation.z = Math.PI / 2;
    buoy.position.set(side * 1.16, 0.34, 0.2);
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
    const cr = MeshBuilder.CreateBox(`b_crate_${i}`, { width: 0.56, height: 0.52, depth: 0.56 }, scene);
    cr.position.set((i - 1) * 0.62, 0.88, -1.15);
    cr.material = crateMat;
    cr.setEnabled(false);
    cr.parent = g;
    cargoMeshes.push(cr);
  }

  return { root: g, cargoMeshes };
}
