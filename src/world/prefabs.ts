import {
  Color3,
  Mesh,
  MeshBuilder,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  TransformNode,
  Vector3,
} from '@babylonjs/core';
import type { CollisionWorld } from '../systems/collisions.ts';
import type { TimeOfDaySystem } from '../systems/timeOfDay.ts';
import { getStoneWallTex, getWoodPlankTex, makePBRMat } from './textures.ts';
import { createTimberBuilding } from './assets.ts';

/**
 * PURE MODULAR PREFAB LIBRARY FOR SEAL MAIL ALPINE SKI RESORT & COURSE!
 * Every prefab is self-contained, parameterized, reusable, and automatically registers
 * its own solid colliders / walkable decks / ramps into `CollisionWorld`.
 */

export interface AlpineChaletPrefabOpts {
  name: string;
  x: number;
  y: number;
  z: number;
  rotY: number;
  width: number;
  height: number;
  depth: number;
  ridgeHeight: number;
  stories?: 1 | 2;
  wallHex?: string;
  shingle?: [string, string, string];
  awningHex?: string;
  hasDeck?: boolean;
}

/**
 * Prefab 1: Elevated Alpine Timber Chalet / Ski Lodge with Deep Stone Retaining Plinth
 * & Panoramic Timber Viewing Deck (guaranteed NEVER to sink or sit awkwardly low on slopes!).
 */
export function createAlpineChaletPrefab(
  scene: Scene,
  parent: TransformNode,
  collisions: CollisionWorld,
  tod: TimeOfDaySystem,
  opts: AlpineChaletPrefabOpts,
  shadowGen?: ShadowGenerator
): TransformNode {
  const root = new TransformNode(`prefab_chalet_${opts.name}`, scene);
  root.position.set(opts.x, opts.y, opts.z);
  root.rotation.y = opts.rotY;
  root.parent = parent;

  const stoneMat = new StandardMaterial(`ch_st_${opts.name}`, scene);
  stoneMat.diffuseTexture = getStoneWallTex(scene, 3, 2);
  stoneMat.specularColor.set(0.05, 0.05, 0.05);

  // Deep alpine masonry retaining foundation skirt extending 6m down into mountain slope!
  const skirtW = opts.width + 2.4;
  const skirtD = opts.depth + (opts.hasDeck ? 5.2 : 2.0);
  const skirtZ = opts.hasDeck ? -1.4 : 0;
  const skirt = MeshBuilder.CreateBox(`ch_sk_${opts.name}`, { width: skirtW, height: 6.4, depth: skirtD }, scene);
  skirt.position.set(0, -3.15, skirtZ);
  skirt.material = stoneMat;
  skirt.receiveShadows = true;
  skirt.parent = root;
  shadowGen?.addShadowCaster(skirt);

  // Main snow-dusted alpine timber building
  const bldg = createTimberBuilding(
    scene,
    {
      name: opts.name,
      width: opts.width,
      height: opts.height,
      depth: opts.depth,
      ridgeHeight: opts.ridgeHeight,
      wallHex: opts.wallHex ?? '#f5e7d0',
      shingle: opts.shingle ?? ['#4c5d6e', '#354352', '#eef5fc'],
      shutterHex: '#c9574e',
      awningHex: opts.awningHex ?? '#c9574e',
      stories: opts.stories ?? 2,
    },
    tod,
    shadowGen
  );
  bldg.parent = root;

  // Panoramic Front Timber Balcony Deck + Railings!
  if (opts.hasDeck) {
    const woodMat = new StandardMaterial(`ch_dk_${opts.name}`, scene);
    woodMat.diffuseTexture = getWoodPlankTex(scene, '#b88252', 3, 2);
    woodMat.specularColor.set(0.06, 0.06, 0.06);
    const deckD = 3.6;
    const deckZ = -opts.depth * 0.5 - deckD * 0.5;
    const deck = MeshBuilder.CreateBox(`ch_deck_${opts.name}`, { width: opts.width + 2.0, height: 0.28, depth: deckD }, scene);
    deck.position.set(0, 0.14, deckZ);
    deck.material = woodMat;
    deck.receiveShadows = true;
    deck.parent = root;

    // Front deck wooden safety rail
    const rail = MeshBuilder.CreateBox(`ch_rail_${opts.name}`, { width: opts.width + 1.8, height: 0.14, depth: 0.14 }, scene);
    rail.position.set(0, 1.05, deckZ - deckD * 0.5 + 0.15);
    rail.material = makePBRMat(scene, `ch_rlm_${opts.name}`, '#63412b');
    rail.parent = root;

    // Register walkable deck in world coordinates
    const deckWorldX = opts.x + Math.sin(opts.rotY) * deckZ;
    const deckWorldZ = opts.z + Math.cos(opts.rotY) * deckZ;
    collisions.addFlatDeck(deckWorldX, deckWorldZ, opts.width + 2.0, deckD, opts.y + 0.28, opts.rotY);
  }

  // Register solid building body collider
  collisions.addBox(
    opts.x,
    opts.z,
    opts.width + 0.6,
    opts.depth + 0.6,
    opts.rotY,
    opts.y - 3,
    opts.y + opts.height + opts.ridgeHeight + 2,
    opts.name
  );

  return root;
}

/**
 * Prefab 2: Surface-Tangent Ringing Alpine Downhill Ski Bell Gate!
 * Samples exact ground elevation under BOTH left & right posts and tilts the crossbar
 * tangent to the snow slope so posts NEVER float and rails match terrain angle cleanly.
 */
export function createSkiBellGatePrefab(
  scene: Scene,
  parent: TransformNode,
  collisions: CollisionWorld,
  x: number,
  z: number,
  rotY: number,
  idx: number,
  sampleY: (wx: number, wz: number) => number,
  width = 8.8
): { root: TransformNode; bell: Mesh; yMid: number } {
  const hw = width * 0.5;
  const lx = x - Math.cos(rotY) * hw;
  const lz = z + Math.sin(rotY) * hw;
  const rx = x + Math.cos(rotY) * hw;
  const rz = z - Math.sin(rotY) * hw;
  const yL = sampleY(lx, lz);
  const yR = sampleY(rx, rz);
  const yMid = (yL + yR) * 0.5;

  const root = new TransformNode(`prefab_bell_gate_${idx}`, scene);
  root.position.set(x, yMid, z);
  root.rotation.y = rotY;
  root.parent = parent;

  const redMat = makePBRMat(scene, `bg_r_${idx}`, '#d94e45');
  const creamMat = makePBRMat(scene, `bg_c_${idx}`, '#fff8eb');
  const goldMat = makePBRMat(scene, `bg_g_${idx}`, '#f4c74e', 0.22);

  const postH = 5.2;
  const barYOffset = 4.65;
  const tiltZ = Math.atan2(yR - yL, width);
  const spanLen = Math.hypot(width, yR - yL) + 0.5;

  for (const [side, py, wx, wz] of [
    [-1, yL, lx, lz],
    [1, yR, rx, rz],
  ] as [number, number, number, number][]) {
    const px = side * hw;
    const localBase = py - yMid;
    // Deep skirt (-1.2m into snow) so posts NEVER float even on steep cross-slopes!
    const pole = MeshBuilder.CreateCylinder(`bgp_${idx}_${side}`, { diameter: 0.32, height: postH + 1.4, tessellation: 10 }, scene);
    pole.position.set(px, localBase + postH * 0.5 - 0.7, 0);
    pole.material = redMat;
    pole.parent = root;

    const stripe = MeshBuilder.CreateCylinder(`bgps_${idx}_${side}`, { diameter: 0.36, height: 0.9, tessellation: 10 }, scene);
    stripe.position.set(px, localBase + 3.2, 0);
    stripe.material = creamMat;
    stripe.parent = root;

    collisions.addCircle(wx, wz, 0.35, py - 1.5, py + postH, `gate_post_${idx}`);
  }

  // Overhead crossbar tilted cleanly tangent to the snow cross-slope!
  const bar = MeshBuilder.CreateBox(`bgb_${idx}`, { width: spanLen, height: 0.36, depth: 0.24 }, scene);
  bar.position.y = barYOffset;
  bar.rotation.z = tiltZ;
  bar.material = creamMat;
  bar.parent = root;

  const bell = MeshBuilder.CreateCylinder(`bgbell_${idx}`, { diameterTop: 0.2, diameterBottom: 0.78, height: 0.78, tessellation: 14 }, scene);
  bell.position.y = barYOffset - 0.55;
  bell.material = goldMat;
  bell.parent = root;

  return { root, bell, yMid };
}

/**
 * Prefab 3: Grand Alpine Start / Finish Banner Arch!
 */
export function createStartFinishArchPrefab(
  scene: Scene,
  parent: TransformNode,
  collisions: CollisionWorld,
  x: number,
  y: number,
  z: number,
  rotY: number,
  kind: 'start' | 'finish'
): TransformNode {
  const root = new TransformNode(`prefab_arch_${kind}`, scene);
  root.position.set(x, y, z);
  root.rotation.y = rotY;
  root.parent = parent;

  const woodMat = makePBRMat(scene, `af_w_${kind}`, '#68452e');
  const accentMat = makePBRMat(scene, `af_a_${kind}`, kind === 'start' ? '#3d8f7e' : '#d95248');
  const goldMat = makePBRMat(scene, `af_g_${kind}`, '#f5cb56', 0.25);
  const span = 11.4;
  const hs = span * 0.5;

  for (const side of [-1, 1]) {
    const px = side * hs;
    const col = MeshBuilder.CreateBox(`afc_${kind}_${side}`, { width: 0.75, height: 6.4, depth: 0.75 }, scene);
    col.position.set(px, 3.2, 0);
    col.material = woodMat;
    col.parent = root;

    const wx = x + Math.cos(rotY) * px;
    const wz = z - Math.sin(rotY) * px;
    collisions.addCircle(wx, wz, 0.55, y - 1, y + 6.5, `arch_col_${kind}`);
  }

  const banner = MeshBuilder.CreateBox(`afb_${kind}`, { width: span + 1.2, height: 1.35, depth: 0.5 }, scene);
  banner.position.y = 5.95;
  banner.material = accentMat;
  banner.parent = root;

  const trim = MeshBuilder.CreateBox(`aft_${kind}`, { width: span + 1.6, height: 0.28, depth: 0.7 }, scene);
  trim.position.y = 6.72;
  trim.material = goldMat;
  trim.parent = root;

  return root;
}

/**
 * Prefab 4: Walkable Alpine Ski Jump Kicker Ramp (launches players smoothly into Big Air!).
 */
export function createSkiJumpRampPrefab(
  scene: Scene,
  parent: TransformNode,
  collisions: CollisionWorld,
  x: number,
  y: number,
  z: number,
  rotY: number,
  idx: number,
  width = 8.2,
  length = 11.0,
  rise = 3.2
): { root: TransformNode; launchX: number; launchZ: number; launchY: number; dirX: number; dirZ: number } {
  const root = new TransformNode(`prefab_ski_jump_${idx}`, scene);
  root.position.set(x, y, z);
  root.rotation.y = rotY;
  root.parent = parent;

  const snowMat = makePBRMat(scene, `sj_sn_${idx}`, '#f2f8ff', 0.85);
  const trimRed = makePBRMat(scene, `sj_rd_${idx}`, '#e0574d');
  const woodMat = makePBRMat(scene, `sj_wd_${idx}`, '#734f35');

  const slopeLen = Math.hypot(length, rise);
  const pitch = Math.atan2(rise, length);

  // Sloped snow deck climbing from local z = -length/2 (y=0) to local z = +length/2 (y=rise)!
  const deck = MeshBuilder.CreateBox(`sjd_${idx}`, { width, height: 0.45, depth: slopeLen }, scene);
  deck.position.set(0, rise * 0.5 - 0.12, 0);
  deck.rotation.x = -pitch;
  deck.material = snowMat;
  deck.receiveShadows = true;
  deck.parent = root;

  // Support crib under lip
  const crib = MeshBuilder.CreateBox(`sjc_${idx}`, { width: width - 0.3, height: rise + 1.0, depth: 2.2 }, scene);
  crib.position.set(0, (rise - 1.0) * 0.5, length * 0.5 - 1.1);
  crib.material = woodMat;
  crib.parent = root;

  // Bright red side guide strips so players spot the kicker from afar!
  for (const sx of [-width * 0.5 + 0.18, width * 0.5 - 0.18]) {
    const strip = MeshBuilder.CreateBox(`sjs_${idx}_${sx}`, { width: 0.34, height: 0.35, depth: slopeLen }, scene);
    strip.position.set(sx, rise * 0.5 + 0.12, 0);
    strip.rotation.x = -pitch;
    strip.material = trimRed;
    strip.parent = root;
  }

  // Register walkable sloped ramp in CollisionWorld!
  collisions.addRampZ(x, z, width, length, y, y + rise, rotY);

  // Lip world coords for automatic Big-Air launch boost!
  const dirX = Math.sin(rotY);
  const dirZ = Math.cos(rotY);
  const launchX = x + dirX * (length * 0.46);
  const launchZ = z + dirZ * (length * 0.46);

  return { root, launchX, launchZ, launchY: y + rise, dirX, dirZ };
}

/**
 * Prefab 5: Elevated Timber & Snow Alpine Ravine Bridge (spans deep snow gorge cleanly!).
 */
export function createSnowBridgePrefab(
  scene: Scene,
  parent: TransformNode,
  collisions: CollisionWorld,
  cx: number,
  cz: number,
  spanX: number,
  widthZ: number,
  yWest: number,
  yEast: number,
  archRise: number,
  shadowGen?: ShadowGenerator
): TransformNode {
  const root = new TransformNode('prefab_ravine_snow_bridge', scene);
  const baseY = (yWest + yEast) * 0.5;
  root.position.set(cx, baseY, cz);
  root.parent = parent;

  const woodMat = new StandardMaterial('sb_wood', scene);
  woodMat.diffuseTexture = getWoodPlankTex(scene, '#9c6b42', 4, 2);
  woodMat.specularColor.set(0.05, 0.05, 0.05);
  const snowMat = makePBRMat(scene, 'sb_snow', '#f2f7fc', 0.9);
  const postMat = makePBRMat(scene, 'sb_post', '#5c3c27');

  const segs = 12;
  const hw = spanX * 0.5;
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const u0 = -1 + t0 * 2;
    const u1 = -1 + t1 * 2;
    const x0 = u0 * hw;
    const x1 = u1 * hw;
    const y0 = yWest + (yEast - yWest) * t0 + archRise * (1 - u0 * u0) - baseY;
    const y1 = yWest + (yEast - yWest) * t1 + archRise * (1 - u1 * u1) - baseY;
    const len = Math.hypot(x1 - x0, y1 - y0) + 0.15;
    const tilt = Math.atan2(y1 - y0, x1 - x0);

    const deck = MeshBuilder.CreateBox(`sbd_${i}`, { width: len, height: 0.5, depth: widthZ }, scene);
    deck.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 - 0.25, 0);
    deck.rotation.z = tilt;
    deck.material = woodMat;
    deck.receiveShadows = true;
    deck.parent = root;
    shadowGen?.addShadowCaster(deck);

    // Packed snow top layer along center so skiing stays smooth!
    const snowCap = MeshBuilder.CreateBox(`sbs_${i}`, { width: len, height: 0.14, depth: widthZ - 1.2 }, scene);
    snowCap.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.02, 0);
    snowCap.rotation.z = tilt;
    snowCap.material = snowMat;
    snowCap.receiveShadows = true;
    snowCap.parent = root;

    // Sturdy timber railings on both sides
    for (const sz of [-1, 1]) {
      const rail = MeshBuilder.CreateBox(`sbr_${i}_${sz}`, { width: len + 0.1, height: 0.95, depth: 0.35 }, scene);
      rail.position.set((x0 + x1) * 0.5, (y0 + y1) * 0.5 + 0.45, sz * (widthZ * 0.5 - 0.2));
      rail.rotation.z = tilt;
      rail.material = postMat;
      rail.parent = root;
    }
  }

  // Tall timber trestle bents reaching deep into the snow gorge
  for (const bx of [-hw * 0.65, 0, hw * 0.65]) {
    for (const bz of [-widthZ * 0.4, widthZ * 0.4]) {
      const leg = MeshBuilder.CreateCylinder(`sbl_${bx}_${bz}`, { diameter: 0.55, height: 14 }, scene);
      leg.position.set(bx, -6.5, bz);
      leg.material = postMat;
      leg.parent = root;
    }
  }

  // Register exact sloped + arched walkable surface + solid side railing colliders!
  collisions.surfaces.push({
    cx,
    cz,
    halfW: hw + 1.2,
    halfD: widthZ * 0.5 - 0.2,
    cosR: 1,
    sinR: 0,
    evalY: (lx) => {
      const u = Math.max(-1, Math.min(1, lx / hw));
      const t = (u + 1) * 0.5;
      return yWest + (yEast - yWest) * t + archRise * (1 - u * u) + 0.08;
    },
  });
  collisions.addBox(cx, cz + widthZ * 0.5 - 0.15, spanX, 0.5, 0, baseY - 2, baseY + 5, 'snow_bridge_rail_n');
  collisions.addBox(cx, cz - widthZ * 0.5 + 0.15, spanX, 0.5, 0, baseY - 2, baseY + 5, 'snow_bridge_rail_s');

  return root;
}

/**
 * Prefab 6: Snow-Capped Alpine Boulder Hazard (technical obstacle to carve around!).
 */
export function createBoulderObstaclePrefab(
  scene: Scene,
  parent: TransformNode,
  collisions: CollisionWorld,
  x: number,
  y: number,
  z: number,
  radius: number,
  idx: number,
  shadowGen?: ShadowGenerator
): TransformNode {
  const root = new TransformNode(`prefab_boulder_${idx}`, scene);
  root.position.set(x, y, z);
  root.parent = parent;

  const rock = MeshBuilder.CreateIcoSphere(`br_${idx}`, { radius, subdivisions: 2 }, scene);
  rock.scaling.set(1.2, 0.85, 1.05);
  rock.position.y = radius * 0.48;
  rock.material = makePBRMat(scene, `brm_${idx}`, '#7e838a', 0.92);
  rock.receiveShadows = true;
  rock.parent = root;
  shadowGen?.addShadowCaster(rock);

  const snowCap = MeshBuilder.CreateSphere(`bsc_${idx}`, { diameter: radius * 1.55, segments: 10 }, scene);
  snowCap.scaling.set(1.05, 0.35, 0.95);
  snowCap.position.y = radius * 0.96;
  snowCap.material = makePBRMat(scene, `bscm_${idx}`, '#f4f9ff', 0.88);
  snowCap.parent = root;

  collisions.addCircle(x, z, radius * 1.05, y - 1, y + radius * 1.3, `ski_boulder_${idx}`);
  return root;
}

/**
 * Prefab 7: Red / Blue Technical Slalom Carving Flag Pole!
 */
export function createSlalomFlagPrefab(
  scene: Scene,
  parent: TransformNode,
  x: number,
  y: number,
  z: number,
  color: 'red' | 'blue',
  idx: number
): TransformNode {
  const root = new TransformNode(`prefab_slalom_${idx}`, scene);
  root.position.set(x, y, z);
  root.parent = parent;

  const mat = makePBRMat(scene, `slf_${idx}`, color === 'red' ? '#e35249' : '#3a86c9');
  const pole = MeshBuilder.CreateCylinder(`slp_${idx}`, { diameter: 0.14, height: 2.8, tessellation: 8 }, scene);
  pole.position.y = 1.4;
  pole.material = mat;
  pole.parent = root;

  const flag = MeshBuilder.CreateBox(`slfl_${idx}`, { width: 1.05, height: 0.72, depth: 0.08 }, scene);
  flag.position.set(0.54, 2.35, 0);
  flag.material = mat;
  flag.parent = root;

  return root;
}

/**
 * Prefab 8: Alpine Red Safety Fence Section along Hairpin Drops!
 */
export function createSkiFenceSectionPrefab(
  scene: Scene,
  parent: TransformNode,
  collisions: CollisionWorld,
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  idx: number
): TransformNode {
  const root = new TransformNode(`prefab_fence_${idx}`, scene);
  const mx = (x0 + x1) * 0.5;
  const my = (y0 + y1) * 0.5;
  const mz = (z0 + z1) * 0.5;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const dz = z1 - z0;
  const horizLen = Math.hypot(dx, dz);
  const totalLen = Math.hypot(horizLen, dy);
  const yaw = Math.atan2(dx, dz);
  const pitch = -Math.atan2(dy, horizLen);

  root.position.set(mx, my, mz);
  root.rotation.y = yaw;
  root.parent = parent;

  const redMat = makePBRMat(scene, `fn_r_${idx}`, '#d94d45');
  const woodMat = makePBRMat(scene, `fn_w_${idx}`, '#69462f');

  const net = MeshBuilder.CreateBox(`fnet_${idx}`, { width: 0.14, height: 1.05, depth: totalLen }, scene);
  net.position.y = 0.72;
  net.rotation.x = pitch;
  net.material = redMat;
  net.parent = root;

  for (const pz of [-horizLen * 0.45, 0, horizLen * 0.45]) {
    const post = MeshBuilder.CreateCylinder(`fpo_${idx}_${pz}`, { diameter: 0.18, height: 1.5, tessellation: 6 }, scene);
    post.position.set(0, 0.7 + (pz / Math.max(1, horizLen)) * dy, pz);
    post.material = woodMat;
    post.parent = root;
  }

  // Solid outer safety fence collider so carving hard at hairpins keeps you on the course!
  collisions.addBox(mx, mz, 0.55, horizLen, yaw, Math.min(y0, y1) - 1, Math.max(y0, y1) + 2.2, `ski_fence_${idx}`);
  return root;
}

/**
 * Prefab 9: Steel Alpine Ski-Lift Pylon Tower + Overhead Crossarm & Hanging Chair!
 */
export function createSkiLiftPylonPrefab(
  scene: Scene,
  parent: TransformNode,
  collisions: CollisionWorld,
  x: number,
  y: number,
  z: number,
  rotY: number,
  idx: number
): Vector3 {
  const root = new TransformNode(`prefab_lift_pylon_${idx}`, scene);
  root.position.set(x, y, z);
  root.rotation.y = rotY;
  root.parent = parent;

  const steel = makePBRMat(scene, `lp_st_${idx}`, '#44525c', 0.4);
  const red = makePBRMat(scene, `lp_rd_${idx}`, '#d94e45');

  const mast = MeshBuilder.CreateCylinder(`lpm_${idx}`, { diameterTop: 0.42, diameterBottom: 0.68, height: 9.0, tessellation: 10 }, scene);
  mast.position.y = 4.5;
  mast.material = steel;
  mast.parent = root;

  const arm = MeshBuilder.CreateBox(`lpa_${idx}`, { width: 4.8, height: 0.36, depth: 0.36 }, scene);
  arm.position.y = 8.6;
  arm.material = steel;
  arm.parent = root;

  // Cute hanging ski-lift chair suspended from one side!
  const rod = MeshBuilder.CreateCylinder(`lpr_${idx}`, { diameter: 0.08, height: 2.1 }, scene);
  rod.position.set(1.9, 7.5, 0);
  rod.material = steel;
  rod.parent = root;
  const seat = MeshBuilder.CreateBox(`lps_${idx}`, { width: 1.5, height: 0.22, depth: 0.85 }, scene);
  seat.position.set(1.9, 6.45, 0);
  seat.material = red;
  seat.parent = root;

  collisions.addCircle(x, z, 0.6, y - 1, y + 9, `lift_pylon_${idx}`);
  return new Vector3(x, y + 8.6, z);
}

/**
 * Prefab 10: High-Speed Blue Ice-Gliding Strip Pad!
 */
export function createIceBoostPadPrefab(
  scene: Scene,
  parent: TransformNode,
  x: number,
  y: number,
  z: number,
  rotY: number,
  length: number,
  width: number,
  idx: number
): TransformNode {
  const root = new TransformNode(`prefab_ice_chute_${idx}`, scene);
  root.position.set(x, y + 0.08, z);
  root.rotation.y = rotY;
  root.parent = parent;

  const mat = new StandardMaterial(`ice_m_${idx}`, scene);
  mat.diffuseColor = Color3.FromHexString('#96e0f8');
  mat.emissiveColor = new Color3(0.14, 0.28, 0.38);
  mat.specularColor = new Color3(0.75, 0.88, 0.95);
  mat.alpha = 0.72;

  const pad = MeshBuilder.CreateBox(`icp_${idx}`, { width, height: 0.12, depth: length }, scene);
  pad.material = mat;
  pad.parent = root;

  return root;
}

/**
 * Prefab 11: Steaming Stone-Rimmed Alpine Hot Spring Onsen Pool!
 */
export function createHotSpringPoolPrefab(
  scene: Scene,
  parent: TransformNode,
  x: number,
  y: number,
  z: number,
  diameter = 9.0
): { root: TransformNode; steamPuffs: { mesh: Mesh; baseX: number; baseY: number; phase: number }[] } {
  const root = new TransformNode('prefab_onsen_pool', scene);
  root.position.set(x, y, z);
  root.parent = parent;

  const rockMat = makePBRMat(scene, 'ons_rock', '#7f7c78', 0.92);
  const rim = MeshBuilder.CreateTorus('ons_rim', { diameter, thickness: 1.35, tessellation: 24 }, scene);
  rim.position.y = 0.35;
  rim.material = rockMat;
  rim.parent = root;

  const water = MeshBuilder.CreateCylinder('ons_wat', { diameter: diameter - 0.6, height: 0.26, tessellation: 24 }, scene);
  water.position.y = 0.32;
  const owMat = makePBRMat(scene, 'ons_wm', '#82e0e3', 0.14);
  owMat.emissiveColor = new Color3(0.14, 0.34, 0.38);
  water.material = owMat;
  water.parent = root;

  const steamMat = new StandardMaterial('ons_steam', scene);
  steamMat.diffuseColor = Color3.White();
  steamMat.alpha = 0.34;
  const steamPuffs: { mesh: Mesh; baseX: number; baseY: number; phase: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const sp = MeshBuilder.CreateSphere(`ons_st_${i}`, { diameter: 1.25 }, scene);
    const ang = (i / 8) * Math.PI * 2;
    const rad = diameter * 0.24;
    const bx = x + Math.cos(ang) * rad;
    const bz = z + Math.sin(ang) * rad;
    const by = y + 0.8;
    sp.position.set(bx, by, bz);
    sp.material = steamMat;
    sp.parent = parent;
    steamPuffs.push({ mesh: sp, baseX: bx, baseY: by, phase: i * 0.85 });
  }

  return { root, steamPuffs };
}

/**
 * Prefab 12: Walkable Harbor / Station Timber & Stone Staircase (with stepped treads, side walls & RampZ collider!).
 * Climbs cleanly from local z = -depth/2 (yLow) to local z = +depth/2 (yHigh)!
 */
export function createStaircasePrefab(
  scene: Scene,
  parent: TransformNode,
  collisions: CollisionWorld,
  name: string,
  cx: number,
  cz: number,
  rotY: number,
  width: number,
  depth: number,
  yLow: number,
  yHigh: number,
  style: 'stone' | 'wood' = 'wood',
  shadowGen?: ShadowGenerator
): TransformNode {
  const root = new TransformNode(`prefab_stairs_${name}`, scene);
  root.position.set(cx, 0, cz);
  root.rotation.y = rotY;
  root.parent = parent;

  const mat = new StandardMaterial(`st_m_${name}`, scene);
  mat.diffuseTexture = style === 'stone' ? getStoneWallTex(scene, 2, 2) : getWoodPlankTex(scene, '#b58050', 2, 2);
  mat.specularColor.set(0.05, 0.05, 0.05);
  const railMat = makePBRMat(scene, `st_r_${name}`, style === 'stone' ? '#b8afa2' : '#63412b');

  const steps = Math.max(5, Math.round(Math.abs(yHigh - yLow) * 2.5));
  const stepD = depth / steps;
  const rise = yHigh - yLow;
  const slopeLen = Math.hypot(depth, rise);
  const pitch = Math.atan2(rise, depth);

  // Under-carriage solid ramp body so stairs never look paper-thin from the side
  const spine = MeshBuilder.CreateBox(`st_sp_${name}`, { width, height: 0.45, depth: slopeLen }, scene);
  spine.position.set(0, (yLow + yHigh) * 0.5 - 0.25, 0);
  spine.rotation.x = -pitch;
  spine.material = mat;
  spine.receiveShadows = true;
  spine.parent = root;
  shadowGen?.addShadowCaster(spine);

  // Individual visible stair treads!
  for (let i = 0; i < steps; i++) {
    const t = (i + 0.5) / steps;
    const sy = yLow + rise * t;
    const sz = -depth * 0.5 + stepD * (i + 0.5);
    const tread = MeshBuilder.CreateBox(`st_tr_${name}_${i}`, { width: width - 0.16, height: 0.18, depth: stepD + 0.08 }, scene);
    tread.position.set(0, sy - 0.08, sz);
    tread.material = mat;
    tread.receiveShadows = true;
    tread.parent = root;
  }

  // Side handrails / stone cheek walls!
  for (const side of [-1, 1]) {
    const railH = style === 'stone' ? 0.58 : 0.86;
    const rail = MeshBuilder.CreateBox(`st_rl_${name}_${side}`, { width: 0.24, height: railH, depth: slopeLen }, scene);
    rail.position.set(side * (width * 0.5 - 0.12), (yLow + yHigh) * 0.5 + railH * 0.45, 0);
    rail.rotation.x = -pitch;
    rail.material = railMat;
    rail.parent = root;

    // Solid side rail collider
    const offX = side * (width * 0.5 - 0.08);
    const wx = cx + Math.cos(rotY) * offX;
    const wz = cz - Math.sin(rotY) * offX;
    collisions.addBox(wx, wz, 0.32, depth, rotY, Math.min(yLow, yHigh) - 0.5, Math.max(yLow, yHigh) + 1.5, `stair_rail_${name}`);
  }

  // Walkable smooth ramp surface in CollisionWorld!
  collisions.addRampZ(cx, cz, width - 0.15, depth + 0.6, yLow, yHigh, rotY);
  return root;
}

/**
 * Prefab 13: Elevated Bell Loop Train Station with Walkable Platform, Timber Canopy, Ticket Booth & Full Staircase!
 */
export function createTrainStationPrefab(
  scene: Scene,
  parent: TransformNode,
  collisions: CollisionWorld,
  tod: TimeOfDaySystem,
  name: string,
  x: number,
  groundY: number,
  platformY: number,
  z: number,
  rotY: number,
  shadowGen?: ShadowGenerator
): TransformNode {
  const root = new TransformNode(`prefab_train_station_${name}`, scene);
  root.position.set(x, 0, z);
  root.rotation.y = rotY;
  root.parent = parent;

  const stoneMat = new StandardMaterial(`ts_st_${name}`, scene);
  stoneMat.diffuseTexture = getStoneWallTex(scene, 3, 2);
  stoneMat.specularColor.set(0.05, 0.05, 0.05);
  const deckMat = new StandardMaterial(`ts_dk_${name}`, scene);
  deckMat.diffuseTexture = getWoodPlankTex(scene, '#c49362', 4, 2);
  deckMat.specularColor.set(0.05, 0.05, 0.05);
  const roofMat = makePBRMat(scene, `ts_rf_${name}`, '#3f838c');
  const woodMat = makePBRMat(scene, `ts_wd_${name}`, '#5e3d28');
  const winMat = new StandardMaterial(`ts_wm_${name}`, scene);
  winMat.diffuseColor = Color3.FromHexString('#ffebb8');
  winMat.emissiveColor = new Color3(0.4, 0.3, 0.15);
  tod.registerWindowMaterial(winMat);

  const platW = 13.0;
  const platD = 4.6;
  const h = Math.max(2.0, platformY - groundY);

  // Masonry support arches/base + wooden boarding deck
  const base = MeshBuilder.CreateBox(`ts_bs_${name}`, { width: platW - 0.6, height: h, depth: platD - 0.6 }, scene);
  base.position.set(0, groundY + h * 0.5, 0);
  base.material = stoneMat;
  base.receiveShadows = true;
  base.parent = root;
  shadowGen?.addShadowCaster(base);

  const deck = MeshBuilder.CreateBox(`ts_d_${name}`, { width: platW, height: 0.34, depth: platD }, scene);
  deck.position.set(0, platformY - 0.17, 0);
  deck.material = deckMat;
  deck.receiveShadows = true;
  deck.parent = root;

  // Shaded station canopy & posts
  const roof = MeshBuilder.CreateBox(`ts_r_${name}`, { width: platW + 0.8, height: 0.32, depth: platD + 0.4 }, scene);
  roof.position.set(0, platformY + 3.45, 0);
  roof.material = roofMat;
  roof.parent = root;
  shadowGen?.addShadowCaster(roof);

  for (const px of [-5.2, 0, 5.2]) {
    const col = MeshBuilder.CreateCylinder(`ts_c_${name}_${px}`, { diameter: 0.24, height: 3.4 }, scene);
    col.position.set(px, platformY + 1.7, -platD * 0.38);
    col.material = woodMat;
    col.parent = root;
  }

  // Cute glowing ticket kiosk on one end of the platform
  const booth = MeshBuilder.CreateBox(`ts_bt_${name}`, { width: 2.4, height: 2.4, depth: 2.0 }, scene);
  booth.position.set(-4.4, platformY + 1.2, -0.6);
  booth.material = makePBRMat(scene, `ts_btm_${name}`, '#fff5e4');
  booth.parent = root;
  const bWin = MeshBuilder.CreateBox(`ts_bw_${name}`, { width: 1.4, height: 1.0, depth: 0.1 }, scene);
  bWin.position.set(-4.4, platformY + 1.45, 0.42);
  bWin.material = winMat;
  bWin.parent = root;

  // Register walkable station platform + under-platform base collider (clear of top stair step!)
  collisions.addFlatDeck(x, z, platW, platD, platformY, rotY);
  collisions.addBox(x, z, platW - 0.5, platD - 0.5, rotY, groundY - 1, platformY - 0.95, `station_base_${name}`);

  // Walkable wooden staircase descending cleanly from platform (-Z side) down to street level!
  const stairDepth = Math.max(5.5, h * 1.45);
  const localStairZ = -(platD * 0.5 + stairDepth * 0.5 - 0.2);
  const stairWorldX = x + Math.sin(rotY) * localStairZ;
  const stairWorldZ = z + Math.cos(rotY) * localStairZ;
  createStaircasePrefab(
    scene,
    parent,
    collisions,
    `train_st_${name}`,
    stairWorldX,
    stairWorldZ,
    rotY,
    3.4,
    stairDepth,
    groundY,
    platformY,
    'wood',
    shadowGen
  );

  return root;
}

/**
 * Prefab 14: Alpine Ski Lift Boarding / Unloading Station (with Raised Platform, Walkable Stairs, Bullwheel & Canopy!).
 */
export function createSkiLiftStationPrefab(
  scene: Scene,
  parent: TransformNode,
  collisions: CollisionWorld,
  name: string,
  x: number,
  y: number,
  z: number,
  rotY: number,
  shadowGen?: ShadowGenerator
): { root: TransformNode; bullwheel: Mesh; cableAnchor: Vector3 } {
  const root = new TransformNode(`prefab_lift_station_${name}`, scene);
  root.position.set(x, y, z);
  root.rotation.y = rotY;
  root.parent = parent;

  const stoneMat = new StandardMaterial(`ls_st_${name}`, scene);
  stoneMat.diffuseTexture = getStoneWallTex(scene, 2, 1);
  const woodMat = new StandardMaterial(`ls_wd_${name}`, scene);
  woodMat.diffuseTexture = getWoodPlankTex(scene, '#b88252', 3, 2);
  woodMat.specularColor.set(0.05, 0.05, 0.05);
  const redMat = makePBRMat(scene, `ls_rd_${name}`, '#d94e45');
  const darkWood = makePBRMat(scene, `ls_dw_${name}`, '#5c3c26');
  const steelMat = makePBRMat(scene, `ls_stl_${name}`, '#425059', 0.35);

  const platH = 1.65;
  const platW = 7.2;
  const platD = 6.2;

  // Deep stone foundation skirt + elevated boarding deck
  const base = MeshBuilder.CreateBox(`ls_b_${name}`, { width: platW, height: platH + 3.0, depth: platD }, scene);
  base.position.y = platH * 0.5 - 1.5;
  base.material = stoneMat;
  base.receiveShadows = true;
  base.parent = root;

  const deck = MeshBuilder.CreateBox(`ls_d_${name}`, { width: platW + 0.3, height: 0.25, depth: platD + 0.3 }, scene);
  deck.position.y = platH;
  deck.material = woodMat;
  deck.receiveShadows = true;
  deck.parent = root;

  // Heavy alpine gable shelter & rotating overhead bullwheel!
  for (const sx of [-3.0, 3.0]) {
    for (const sz of [-2.4, 2.4]) {
      const post = MeshBuilder.CreateCylinder(`lsp_${name}_${sx}_${sz}`, { diameter: 0.34, height: 4.6 }, scene);
      post.position.set(sx, platH + 2.3, sz);
      post.material = darkWood;
      post.parent = root;
      shadowGen?.addShadowCaster(post);
    }
  }
  const roof = MeshBuilder.CreateBox(`lsr_${name}`, { width: platW + 1.4, height: 0.45, depth: platD + 1.2 }, scene);
  roof.position.y = platH + 4.75;
  roof.material = redMat;
  roof.parent = root;
  shadowGen?.addShadowCaster(roof);

  const bullwheel = MeshBuilder.CreateTorus(`lsbw_${name}`, { diameter: 3.4, thickness: 0.34, tessellation: 24 }, scene);
  bullwheel.position.set(0, platH + 3.9, 0.5);
  bullwheel.material = steelMat;
  bullwheel.parent = root;

  // Walkable platform + stairs descending cleanly from front (-Z) of boarding deck!
  collisions.addFlatDeck(x, z, platW + 0.3, platD + 0.3, y + platH + 0.12, rotY);
  const stairDepth = 3.8;
  const localStairZ = -(platD * 0.5 + stairDepth * 0.5 - 0.1);
  const sx = x + Math.sin(rotY) * localStairZ;
  const sz = z + Math.cos(rotY) * localStairZ;
  createStaircasePrefab(scene, parent, collisions, `lift_${name}`, sx, sz, rotY, 3.4, stairDepth, y, y + platH + 0.12, 'wood', shadowGen);

  return { root, bullwheel, cableAnchor: new Vector3(x, y + platH + 3.9, z) };
}

/**
 * Prefab 15: FULLY PLAYABLE Wooden Pirate Boat Playground with Walkable Climb Stairs,
 * Elevated Lookout Deck, Spinning Ship Wheel & Working Turquoise Belly-Slide Chute!!
 */
export function createPlayableBoatPlaygroundPrefab(
  scene: Scene,
  parent: TransformNode,
  collisions: CollisionWorld,
  x: number,
  y: number,
  z: number,
  rotY: number,
  shadowGen?: ShadowGenerator
): { root: TransformNode; slideZone: { cx: number; cz: number; radius: number; dirX: number; dirZ: number } } {
  const root = new TransformNode('prefab_playable_boat_playground', scene);
  root.position.set(x, y, z);
  root.rotation.y = rotY;
  root.parent = parent;

  const hullMat = new StandardMaterial('pg_hull_m', scene);
  hullMat.diffuseTexture = getWoodPlankTex(scene, '#a66a3c', 3, 2);
  hullMat.specularColor.set(0.05, 0.05, 0.05);
  const deckMat = new StandardMaterial('pg_deck_m', scene);
  deckMat.diffuseTexture = getWoodPlankTex(scene, '#d4a16c', 3, 2);
  deckMat.specularColor.set(0.05, 0.05, 0.05);
  const darkWood = makePBRMat(scene, 'pg_dw', '#5c3c24');
  const slideMat = makePBRMat(scene, 'pg_slide', '#49b8c9', 0.2);
  const sailMat = makePBRMat(scene, 'pg_sail', '#fff7e8');
  const redMat = makePBRMat(scene, 'pg_red', '#e0574d');

  const deckH = 2.6;
  const boatW = 5.4;
  const boatL = 8.4;

  // Solid lower wooden boat hull
  const hull = MeshBuilder.CreateBox('pg_hull', { width: boatW, height: deckH, depth: boatL }, scene);
  hull.position.y = deckH * 0.5;
  hull.material = hullMat;
  hull.receiveShadows = true;
  hull.parent = root;
  shadowGen?.addShadowCaster(hull);

  // Elevated walkable timber ship deck!
  const deck = MeshBuilder.CreateBox('pg_deck', { width: boatW + 0.3, height: 0.24, depth: boatL + 0.3 }, scene);
  deck.position.y = deckH;
  deck.material = deckMat;
  deck.receiveShadows = true;
  deck.parent = root;

  // Ship mast, crow's nest, billowy sail & helm wheel on the upper deck!
  const mast = MeshBuilder.CreateCylinder('pg_mast', { diameter: 0.34, height: 6.2 }, scene);
  mast.position.set(0, deckH + 3.1, 0.8);
  mast.material = darkWood;
  mast.parent = root;
  shadowGen?.addShadowCaster(mast);

  const sail = MeshBuilder.CreateBox('pg_sail', { width: 4.0, height: 2.8, depth: 0.14 }, scene);
  sail.position.set(0, deckH + 4.0, 1.0);
  sail.material = sailMat;
  sail.parent = root;

  const pennant = MeshBuilder.CreateCylinder('pg_pen', { diameterTop: 0.04, diameterBottom: 0.7, height: 1.4, tessellation: 3 }, scene);
  pennant.rotation.z = -Math.PI / 2;
  pennant.position.set(0.7, deckH + 6.0, 0.8);
  pennant.material = redMat;
  pennant.parent = root;

  const wheel = MeshBuilder.CreateTorus('pg_wheel', { diameter: 0.95, thickness: 0.11, tessellation: 18 }, scene);
  wheel.rotation.x = Math.PI / 2;
  wheel.position.set(0, deckH + 1.05, 3.0);
  wheel.material = darkWood;
  wheel.parent = root;

  // Left & Right wooden ship railings (keeping front slide + rear stairs open!)
  for (const sx of [-boatW * 0.5 + 0.14, boatW * 0.5 - 0.14]) {
    const rail = MeshBuilder.CreateBox(`pg_rl_${sx}`, { width: 0.24, height: 0.85, depth: boatL }, scene);
    rail.position.set(sx, deckH + 0.5, 0);
    rail.material = darkWood;
    rail.parent = root;

    const wx = x + Math.cos(rotY) * sx;
    const wz = z - Math.sin(rotY) * sx;
    collisions.addBox(wx, wz, 0.32, boatL, rotY, y + deckH - 0.2, y + deckH + 1.5, 'pg_ship_rail');
  }

  // Register walkable ship deck + solid under-hull collider (clear of top stair/slide lip!)
  collisions.addFlatDeck(x, z, boatW + 0.2, boatL + 0.2, y + deckH + 0.12, rotY);
  collisions.addBox(x, z, boatW - 0.3, boatL - 0.3, rotY, y - 0.5, y + deckH - 0.95, 'pg_hull_body');

  // 1) Walkable Climbing Stairs up the Rear (-Z) of the Boat!
  const stairD = 4.6;
  const stairLocalZ = -(boatL * 0.5 + stairD * 0.5 - 0.15);
  const stX = x + Math.sin(rotY) * stairLocalZ;
  const stZ = z + Math.cos(rotY) * stairLocalZ;
  createStaircasePrefab(scene, parent, collisions, 'boat_pg_stairs', stX, stZ, rotY, 2.8, stairD, y, y + deckH + 0.12, 'wood', shadowGen);

  // 2) Playable Turquoise Belly-Slide Chute descending down the Bow (+Z) of the Boat!
  const slideLen = 6.2;
  const slideLocalZ = boatL * 0.5 + slideLen * 0.5 - 0.2;
  const slideSlope = Math.hypot(slideLen, deckH);
  const slidePitch = Math.atan2(deckH, slideLen);

  const chute = MeshBuilder.CreateBox('pg_chute', { width: 2.3, height: 0.22, depth: slideSlope }, scene);
  chute.position.set(0, deckH * 0.5, slideLocalZ);
  chute.rotation.x = slidePitch;
  chute.material = slideMat;
  chute.parent = root;
  for (const sx of [-1.2, 1.2]) {
    const lip = MeshBuilder.CreateBox(`pg_clip_${sx}`, { width: 0.2, height: 0.45, depth: slideSlope }, scene);
    lip.position.set(sx, deckH * 0.5 + 0.18, slideLocalZ);
    lip.rotation.x = slidePitch;
    lip.material = redMat;
    lip.parent = root;
  }

  const slWorldX = x + Math.sin(rotY) * slideLocalZ;
  const slWorldZ = z + Math.cos(rotY) * slideLocalZ;
  // Walkable descending ramp along +Z (from y + deckH at -halfD down to y at +halfD)!
  collisions.addRampZ(slWorldX, slWorldZ, 2.4, slideLen + 0.6, y + deckH + 0.12, y, rotY);

  return {
    root,
    slideZone: {
      cx: slWorldX,
      cz: slWorldZ,
      radius: 3.4,
      dirX: Math.sin(rotY),
      dirZ: Math.cos(rotY),
    },
  };
}

/**
 * Prefab 16: Animated Swinging Alpine Chairlift Chair (glides along the twin lift cable between Base & Summit!).
 */
export function createLiftChairPrefab(scene: Scene, parent: TransformNode, idx: number): TransformNode {
  const root = new TransformNode(`prefab_lift_chair_${idx}`, scene);
  root.parent = parent;

  const steel = makePBRMat(scene, `lc_st_${idx}`, '#3e4b54', 0.4);
  const red = makePBRMat(scene, `lc_rd_${idx}`, '#d94e45');
  const wood = makePBRMat(scene, `lc_wd_${idx}`, '#c48f5a');

  // Cable grip clamp & vertical hanger rod
  const clamp = MeshBuilder.CreateBox(`lcc_${idx}`, { width: 0.35, height: 0.35, depth: 0.45 }, scene);
  clamp.material = steel;
  clamp.parent = root;

  const rod = MeshBuilder.CreateCylinder(`lcr_${idx}`, { diameter: 0.1, height: 2.5 }, scene);
  rod.position.y = -1.25;
  rod.material = steel;
  rod.parent = root;

  // 2-Seater wooden bench & red alpine backrest (room for Seal + Button Cat!)
  const seat = MeshBuilder.CreateBox(`lcs_${idx}`, { width: 2.15, height: 0.2, depth: 1.05 }, scene);
  seat.position.set(0, -2.55, 0.1);
  seat.material = wood;
  seat.parent = root;

  const back = MeshBuilder.CreateBox(`lcb_${idx}`, { width: 2.15, height: 1.1, depth: 0.16 }, scene);
  back.position.set(0, -2.0, -0.38);
  back.material = red;
  back.parent = root;

  // Side armrests
  for (const sx of [-1.02, 1.02]) {
    const arm = MeshBuilder.CreateBox(`lca_${idx}_${sx}`, { width: 0.12, height: 0.14, depth: 0.95 }, scene);
    arm.position.set(sx, -2.18, 0.08);
    arm.material = steel;
    arm.parent = root;
  }

  return root;
}
