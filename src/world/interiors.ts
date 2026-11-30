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
import { VENUE_MENUS } from '../data/catalog.ts';
import type { EconomyManager } from '../systems/economy.ts';
import { getPlasterTex, getWoodPlankTex, makePBRMat } from './textures.ts';
import { getTerrainHeight } from './terrain.ts';
import { SealEntity } from '../entities/seal.ts';
import { CatEntity } from '../entities/cat.ts';
import type { DoorPortal } from './harborWorld.ts';

export interface InteriorInteractable {
  type: string;
  label: string;
}

export interface InteriorInstance {
  id: DoorPortal['id'];
  name: string;
  root: TransformNode;
  exitDoor: DoorPortal;
  floorY: number;
  halfW: number;
  halfD: number;
  getSpawnWorldPos: () => Vector3;
  clampWorldPos: (wx: number, wz: number) => { x: number; z: number };
  findInteractable: (wx: number, wz: number) => InteriorInteractable | null;
  update: (dt: number, time: number) => void;
  dispose: () => void;
}

/**
 * 6 Exact-Footprint Seamless Dollhouse Cutaway Interiors!
 * Placed directly at each building's real Harbor Town address, rotation, and exact width x depth
 * so entering a building is an instant crisp camera cut-in with ZERO black fade transition!
 */
export function buildDetailedInterior(
  scene: Scene,
  door: DoorPortal,
  economy: EconomyManager,
  shadowGen: ShadowGenerator
): InteriorInstance {
  const worldAnchor = new TransformNode(`interior_anchor_${door.id}`, scene);
  const rearTerrainY = getTerrainHeight(door.bldgX, door.bldgZ + Math.cos(door.bldgRotY) * (door.depth * 0.45));
  const floorY = Math.max(door.bldgY, rearTerrainY) + 0.55;
  worldAnchor.position.set(door.bldgX, floorY, door.bldgZ);
  worldAnchor.rotation.y = door.bldgRotY;

  const halfW = 6.8;
  const halfD = 5.8;
  const h = 4.8;
  const scaleX = door.width / (halfW * 2);
  const scaleZ = door.depth / (halfD * 2);
  const scaleY = Math.min(1.12, Math.max(0.84, door.height / h));

  const root = new TransformNode(`interior_${door.id}`, scene);
  root.parent = worldAnchor;
  root.scaling.set(scaleX, scaleY, scaleZ);

  const floorHex =
    door.id === 'cottage'
      ? '#dbb282'
      : door.id === 'post_office'
        ? '#b88454'
        : door.id === 'tailor'
          ? '#e4c8a2'
          : '#cca072';
  const wallHex = door.wallHex || '#fff5e4';

  const floorMat = new StandardMaterial(`int_fl_${door.id}`, scene);
  floorMat.diffuseTexture = getWoodPlankTex(scene, floorHex, 5, 4);
  floorMat.specularColor.set(0.03, 0.03, 0.03);

  const wallMat = new StandardMaterial(`int_wl_${door.id}`, scene);
  wallMat.diffuseTexture = getPlasterTex(scene, wallHex);
  wallMat.specularColor.set(0.04, 0.04, 0.04);

  const trimMat = makePBRMat(scene, `int_tr_${door.id}`, '#6e4c35');
  const creamMat = makePBRMat(scene, `int_cr_${door.id}`, '#fffaf0');
  const brassMat = makePBRMat(scene, `int_br_${door.id}`, '#e2b857', 0.25);
  const plinthMat = makePBRMat(scene, `int_pl_${door.id}`, '#9e9588');

  const cast = (m: Mesh) => {
    m.receiveShadows = true;
    shadowGen.addShadowCaster(m);
    return m;
  };

  // Stone foundation skirt + hardwood floor matching exact exterior building footprint!
  const skirt = MeshBuilder.CreateBox('int_skirt', { width: halfW * 2 + 0.5, height: 1.0, depth: halfD * 2 + 0.5 }, scene);
  skirt.position.y = -0.65;
  skirt.material = plinthMat;
  skirt.parent = root;

  const floor = MeshBuilder.CreateBox('int_floor', { width: halfW * 2 + 0.3, height: 0.36, depth: halfD * 2 + 0.3 }, scene);
  floor.position.y = -0.18;
  floor.material = floorMat;
  floor.receiveShadows = true;
  floor.parent = root;

  const backWall = MeshBuilder.CreateBox('int_bw', { width: halfW * 2 + 0.6, height: h, depth: 0.32 }, scene);
  backWall.position.set(0, h / 2, halfD + 0.14);
  backWall.material = wallMat;
  backWall.receiveShadows = true;
  backWall.parent = root;

  const leftWall = MeshBuilder.CreateBox('int_lw', { width: 0.32, height: h, depth: halfD * 2 + 0.4 }, scene);
  leftWall.position.set(-halfW - 0.14, h / 2, 0);
  leftWall.material = wallMat;
  leftWall.parent = root;

  const rightWall = MeshBuilder.CreateBox('int_rw', { width: 0.32, height: h, depth: halfD * 2 + 0.4 }, scene);
  rightWall.position.set(halfW + 0.14, h / 2, 0);
  rightWall.material = wallMat;
  rightWall.parent = root;

  // Wainscoting paneling & crown molding along back, left & right walls!
  const wainscot = MeshBuilder.CreateBox('int_wain', { width: halfW * 2, height: 1.15, depth: 0.12 }, scene);
  wainscot.position.set(0, 0.58, halfD - 0.04);
  wainscot.material = trimMat;
  wainscot.parent = root;

  for (const sx of [-1, 1]) {
    const sw = MeshBuilder.CreateBox(`int_swain_${sx}`, { width: 0.12, height: 1.15, depth: halfD * 2 }, scene);
    sw.position.set(sx * (halfW - 0.04), 0.58, 0);
    sw.material = trimMat;
    sw.parent = root;
  }

  const crown = MeshBuilder.CreateBox('int_crown', { width: halfW * 2 + 0.4, height: 0.22, depth: 0.24 }, scene);
  crown.position.set(0, h - 0.12, halfD - 0.05);
  crown.material = trimMat;
  crown.parent = root;

  // Exposed overhead timber ceiling rafters (framing the back wall cleanly!) & hanging warm pendant lamps!
  for (const rx of [-4.4, 4.4]) {
    const beam = MeshBuilder.CreateBox(`raf_${rx}`, { width: 0.26, height: 0.28, depth: halfD * 2 }, scene);
    beam.position.set(rx, h - 0.15, 0);
    beam.material = trimMat;
    beam.parent = root;
  }

  for (const lx of [-2.8, 2.8]) {
    const cord = MeshBuilder.CreateCylinder(`pc_${lx}`, { diameter: 0.04, height: 1.1 }, scene);
    cord.position.set(lx, h - 0.65, 0.2);
    cord.material = trimMat;
    cord.parent = root;
    const shade = MeshBuilder.CreateCylinder(`ps_${lx}`, { diameterTop: 0.3, diameterBottom: 0.78, height: 0.4 }, scene);
    shade.position.set(lx, h - 1.25, 0.2);
    shade.material = makePBRMat(scene, `psm_${lx}`, '#e8c472');
    shade.parent = root;
    const pl = new PointLight(`ipl_${lx}`, new Vector3(lx, h - 1.45, 0.2), scene);
    pl.diffuse = Color3.FromHexString('#ffdca0');
    pl.intensity = 0.36;
    pl.range = 15;
    pl.parent = root;
  }

  // Two large multi-pane curtained sunlit windows on back wall!
  const skyPaneMat = new StandardMaterial('int_sky_p', scene);
  skyPaneMat.diffuseColor = Color3.FromHexString('#b8e4fa');
  skyPaneMat.emissiveColor = new Color3(0.45, 0.62, 0.72);
  for (const wx of [-3.6, 3.6]) {
    const wf = MeshBuilder.CreateBox(`iwf_${wx}`, { width: 2.4, height: 1.85, depth: 0.14 }, scene);
    wf.position.set(wx, 2.65, halfD - 0.04);
    wf.material = creamMat;
    wf.parent = root;
    const wg = MeshBuilder.CreatePlane(`iwg_${wx}`, { width: 2.1, height: 1.58 }, scene);
    wg.position.set(wx, 2.65, halfD - 0.13);
    wg.material = skyPaneMat;
    wg.parent = root;
    const mv = MeshBuilder.CreateBox(`iwmv_${wx}`, { width: 0.08, height: 1.62, depth: 0.08 }, scene);
    mv.position.set(wx, 2.65, halfD - 0.14);
    mv.material = creamMat;
    mv.parent = root;
    const mh = MeshBuilder.CreateBox(`iwmh_${wx}`, { width: 2.14, height: 0.08, depth: 0.08 }, scene);
    mh.position.set(wx, 2.65, halfD - 0.14);
    mh.material = creamMat;
    mh.parent = root;
    for (const cs of [-1, 1]) {
      const curt = MeshBuilder.CreateBox(`ic_${wx}_${cs}`, { width: 0.48, height: 2.15, depth: 0.16 }, scene);
      curt.position.set(wx + cs * 1.15, 2.55, halfD - 0.14);
      curt.material = makePBRMat(scene, `icm_${wx}_${cs}`, door.id === 'sushi' ? '#4a7a82' : '#e6b85c');
      curt.parent = root;
    }
  }

  // Helper: Potted Cozy Houseplant!
  const addPottedPlant = (px: number, pz: number, idx: number) => {
    const pot = cast(MeshBuilder.CreateCylinder(`ip_p_${idx}`, { diameterTop: 0.62, diameterBottom: 0.44, height: 0.58, tessellation: 12 }, scene));
    pot.position.set(px, 0.29, pz);
    pot.material = makePBRMat(scene, `ip_pm_${idx}`, '#b86c52');
    pot.parent = root;
    const gMat = makePBRMat(scene, `ip_lm_${idx}`, '#5e9658');
    for (let l = 0; l < 5; l++) {
      const a = (l / 5) * Math.PI * 2;
      const leaf = MeshBuilder.CreateSphere(`ip_l_${idx}_${l}`, { diameter: 0.48, segments: 8 }, scene);
      leaf.scaling.set(0.65, 1.45, 0.35);
      leaf.position.set(px + Math.cos(a) * 0.22, 0.85 + (l % 2) * 0.12, pz + Math.sin(a) * 0.22);
      leaf.rotation.y = -a;
      leaf.rotation.z = 0.35;
      leaf.material = gMat;
      leaf.parent = root;
    }
  };
  addPottedPlant(-halfW + 0.8, -halfD + 0.9, 0);
  addPottedPlant(halfW - 0.8, -halfD + 0.9, 1);

  // Layered woven patterned central rug (warm muted storybook colors — ZERO glare!)
  const rugA = MeshBuilder.CreateCylinder('rug_a', { diameter: 5.2, height: 0.04, tessellation: 32 }, scene);
  rugA.position.set(0, 0.02, -0.35);
  rugA.material = makePBRMat(scene, 'rug_am', door.id === 'sushi' ? '#48767d' : '#c9785f');
  rugA.parent = root;
  const rugB = MeshBuilder.CreateCylinder('rug_b', { diameter: 3.8, height: 0.05, tessellation: 32 }, scene);
  rugB.position.set(0, 0.025, -0.35);
  rugB.material = makePBRMat(scene, 'rug_bm', door.id === 'sushi' ? '#87aba8' : '#e6c89e');
  rugB.parent = root;
  const rugC = MeshBuilder.CreateCylinder('rug_c', { diameter: 2.1, height: 0.055, tessellation: 32 }, scene);
  rugC.position.set(0, 0.03, -0.35);
  rugC.material = makePBRMat(scene, 'rug_cm', door.id === 'sushi' ? '#d9b578' : '#7ea186');
  rugC.parent = root;

  // Glowing Exit Doormat at z = -halfD + 0.85!
  const exitZ = -halfD + 0.85;
  const doormat = MeshBuilder.CreateBox('exit_mat', { width: 2.2, height: 0.06, depth: 1.05 }, scene);
  doormat.position.set(0, 0.03, exitZ);
  doormat.material = makePBRMat(scene, 'em_m', '#c78f5c');
  doormat.parent = root;
  const exitRing = MeshBuilder.CreateTorus('exit_ring', { diameter: 1.45, thickness: 0.1, tessellation: 24 }, scene);
  exitRing.position.set(0, 0.08, exitZ);
  const erMat = new StandardMaterial('er_m', scene);
  erMat.emissiveColor = Color3.FromHexString('#ffdf78');
  erMat.disableLighting = true;
  exitRing.material = erMat;
  exitRing.parent = root;

  const updaters: ((dt: number, time: number) => void)[] = [];
  let customFinder: (x: number, z: number) => InteriorInteractable | null = () => null;

  // =========================================================
  // VENUE-SPECIFIC DENSE FURNITURE, PROPS & ANIMATED NPCs!
  // =========================================================
  if (door.id === 'cottage') {
    // Cozy Slatted Bed + Wooden Headboard + Quilted Duvet + Nightstand Lamp (Back-Right)
    const bed = new TransformNode('cot_bed', scene);
    bed.position.set(4.1, 0, 2.8);
    bed.parent = root;
    const bHead = cast(MeshBuilder.CreateBox('cb_hb', { width: 3.5, height: 1.7, depth: 0.2 }, scene));
    bHead.position.set(0, 0.85, 1.85);
    bHead.material = trimMat;
    bHead.parent = bed;
    const bFr = cast(MeshBuilder.CreateBox('cb_fr', { width: 3.4, height: 0.5, depth: 3.8 }, scene));
    bFr.position.y = 0.35;
    bFr.material = trimMat;
    bFr.parent = bed;
    const bMat = cast(MeshBuilder.CreateBox('cb_m', { width: 3.2, height: 0.42, depth: 3.55 }, scene));
    bMat.position.y = 0.72;
    bMat.material = creamMat;
    bMat.parent = bed;
    const bDuv = cast(MeshBuilder.CreateBox('cb_d', { width: 3.3, height: 0.32, depth: 2.3 }, scene));
    bDuv.position.set(0, 0.86, -0.55);
    bDuv.material = makePBRMat(scene, 'cbd_m', '#d96d59');
    bDuv.parent = bed;
    for (const px of [-0.75, 0.75]) {
      const pil = cast(MeshBuilder.CreateSphere(`cb_p_${px}`, { diameter: 1.05, segments: 12 }, scene));
      pil.scaling.set(1.15, 0.38, 0.72);
      pil.position.set(px, 1.04, 1.18);
      pil.material = makePBRMat(scene, `cbp_${px}`, px < 0 ? '#8db5a2' : '#ebc56c');
      pil.parent = bed;
    }

    // Warm Brick Hearth Fireplace + Dark Recessed Firebox + Mantel + Framed Harbor Painting!
    const hearth = cast(MeshBuilder.CreateBox('hearth', { width: 2.4, height: 2.3, depth: 0.9 }, scene));
    hearth.position.set(0, 1.15, halfD - 0.48);
    hearth.material = makePBRMat(scene, 'hr_m', '#b56352');
    hearth.parent = root;
    const chimney = cast(MeshBuilder.CreateBox('hearth_ch', { width: 1.5, height: 2.6, depth: 0.65 }, scene));
    chimney.position.set(0, 3.45, halfD - 0.38);
    chimney.material = makePBRMat(scene, 'hrc_m', '#b56352');
    chimney.parent = root;
    const mantel = cast(MeshBuilder.CreateBox('hearth_mn', { width: 2.75, height: 0.2, depth: 1.12 }, scene));
    mantel.position.set(0, 2.34, halfD - 0.56);
    mantel.material = trimMat;
    mantel.parent = root;
    const firebox = MeshBuilder.CreateBox('hearth_fb', { width: 1.32, height: 1.05, depth: 0.25 }, scene);
    firebox.position.set(0, 0.54, halfD - 0.86);
    firebox.material = makePBRMat(scene, 'hrfb_m', '#2b1f1c');
    firebox.parent = root;
    const fire = MeshBuilder.CreateSphere('hearth_fire', { diameter: 0.68, segments: 10 }, scene);
    fire.scaling.set(1.1, 1.25, 0.6);
    fire.position.set(0, 0.48, halfD - 0.9);
    const fMat = new StandardMaterial('fire_m', scene);
    fMat.emissiveColor = Color3.FromHexString('#ff9c38');
    fMat.disableLighting = true;
    fire.material = fMat;
    fire.parent = root;

    // Framed Harbor Landscape Painting above Fireplace Mantel!
    const pFrame = MeshBuilder.CreateBox('cot_pfr', { width: 1.32, height: 0.95, depth: 0.08 }, scene);
    pFrame.position.set(0, 3.18, halfD - 0.72);
    pFrame.material = brassMat;
    pFrame.parent = root;
    const pArt = MeshBuilder.CreateBox('cot_part', { width: 1.12, height: 0.76, depth: 0.09 }, scene);
    pArt.position.set(0, 3.18, halfD - 0.73);
    pArt.material = makePBRMat(scene, 'cot_pam', '#5daac2');
    pArt.parent = root;

    // Stuffed Bookshelf (Back-Left)
    const shelf = cast(MeshBuilder.CreateBox('cot_shelf', { width: 2.1, height: 2.8, depth: 0.65 }, scene));
    shelf.position.set(-4.6, 1.4, halfD - 0.45);
    shelf.material = trimMat;
    shelf.parent = root;
    const bkCols = ['#e87b64', '#8fb398', '#f2c96b', '#7cb6d9', '#c8bad8'];
    for (let row = 0; row < 3; row++) {
      for (let b = 0; b < 5; b++) {
        const bk = MeshBuilder.CreateBox(`bk_${row}_${b}`, { width: 0.24, height: 0.42, depth: 0.45 }, scene);
        bk.position.set(-5.25 + b * 0.32, 0.75 + row * 0.75, halfD - 0.58);
        bk.material = makePBRMat(scene, `bkm_${row}_${b}`, bkCols[(row + b) % bkCols.length]);
        bk.parent = root;
      }
    }

    // Writing Desk + Open Postie Letter + Brass Desk Lamp (Left Wall)
    const desk = cast(MeshBuilder.CreateBox('cot_desk', { width: 1.25, height: 0.92, depth: 2.5 }, scene));
    desk.position.set(-5.85, 0.46, 0.2);
    desk.material = trimMat;
    desk.parent = root;
    const letterPaper = MeshBuilder.CreateBox('cot_ltr', { width: 0.55, height: 0.03, depth: 0.72 }, scene);
    letterPaper.position.set(-5.78, 0.94, 0.2);
    letterPaper.material = creamMat;
    letterPaper.parent = root;
    const dLamp = MeshBuilder.CreateCylinder('cot_dl', { diameterTop: 0.24, diameterBottom: 0.44, height: 0.48 }, scene);
    dLamp.position.set(-5.9, 1.18, 1.0);
    dLamp.material = makePBRMat(scene, 'cot_dlm', '#ebc86c');
    dLamp.parent = root;

    // Cozy Round Tea Table + Two Chairs + Ceramic Teapot (Right Side!)
    const tTop = cast(MeshBuilder.CreateCylinder('cot_tt', { diameter: 1.65, height: 0.12, tessellation: 20 }, scene));
    tTop.position.set(4.3, 0.86, -1.6);
    tTop.material = makePBRMat(scene, 'cot_ttm', '#b57b4a');
    tTop.parent = root;
    const tLeg = MeshBuilder.CreateCylinder('cot_tl', { diameter: 0.24, height: 0.84 }, scene);
    tLeg.position.set(4.3, 0.42, -1.6);
    tLeg.material = trimMat;
    tLeg.parent = root;
    const teapot = MeshBuilder.CreateSphere('cot_tp', { diameter: 0.36, segments: 10 }, scene);
    teapot.position.set(4.3, 1.08, -1.6);
    teapot.material = makePBRMat(scene, 'cot_tpm', '#599ca6');
    teapot.parent = root;
    for (const cs of [-1, 1]) {
      const ch = cast(MeshBuilder.CreateCylinder(`cot_ch_${cs}`, { diameter: 0.62, height: 0.5, tessellation: 14 }, scene));
      ch.position.set(4.3 + cs * 1.15, 0.25, -1.6);
      ch.material = makePBRMat(scene, `cot_chm_${cs}`, '#d99e66');
      ch.parent = root;
    }

    customFinder = (x, z) => {
      if (Math.hypot(x - 3.8, z - 2.2) < 2.8) return { type: 'sleep_bed', label: '[F] Sleep until Morning (grows watered crops!) 🌅' };
      if (Math.hypot(x + 5.2, z - 0.2) < 2.1) return { type: 'open_board', label: '[F] Open Postie Letter Journal 📮' };
      if (Math.hypot(x + 4.4, z - 4.5) < 2.1) return { type: 'cycle_coat', label: '[F] Admire & switch Fur Coat 🎨' };
      return null;
    };
  } else if (door.id === 'post_office') {
    // 32-Slot Mahogany Mail Sorting Wall packed with rolled letters & parcels!
    const wallUnit = cast(MeshBuilder.CreateBox('po_cubbies', { width: 8.4, height: 3.1, depth: 0.75 }, scene));
    wallUnit.position.set(0, 1.55, halfD - 0.45);
    wallUnit.material = trimMat;
    wallUnit.parent = root;
    const darkSlot = makePBRMat(scene, 'po_sl', '#3d281a');
    for (let r = 0; r < 4; r++) {
      for (let c = -4; c <= 4; c++) {
        const sl = MeshBuilder.CreateBox(`psl_${r}_${c}`, { width: 0.72, height: 0.52, depth: 0.16 }, scene);
        sl.position.set(c * 0.86, 0.65 + r * 0.68, halfD - 0.82);
        sl.material = darkSlot;
        sl.parent = root;
        if ((r + c) % 2 === 0) {
          const ltr = MeshBuilder.CreateBox(`pltr_${r}_${c}`, { width: 0.44, height: 0.24, depth: 0.25 }, scene);
          ltr.position.set(c * 0.86, 0.54 + r * 0.68, halfD - 0.9);
          ltr.material = creamMat;
          ltr.parent = root;
        }
      }
    }

    // Curved Mahogany Service Counter + Brass Balance Scale + Twine Parcels!
    const counter = cast(MeshBuilder.CreateBox('po_cnt', { width: 7.8, height: 1.05, depth: 1.25 }, scene));
    counter.position.set(0, 0.52, 2.2);
    counter.material = makePBRMat(scene, 'poc_m', '#8e5e3b');
    counter.parent = root;

    const scale = MeshBuilder.CreateCylinder('po_scale', { diameter: 0.6, height: 0.35 }, scene);
    scale.position.set(-2.4, 1.22, 2.2);
    scale.material = brassMat;
    scale.parent = root;

    for (let i = 0; i < 3; i++) {
      const cr = cast(MeshBuilder.CreateBox(`po_cr_${i}`, { width: 0.72, height: 0.58, depth: 0.62 }, scene));
      cr.position.set(2.3 + (i % 2) * 0.78, 1.32 + Math.floor(i / 2) * 0.6, 2.2);
      cr.material = makePBRMat(scene, `pcr_${i}`, '#d8a66a');
      cr.parent = root;
    }

    const clerk = new CatEntity(scene, 'calico', shadowGen);
    clerk.x = 0;
    clerk.z = 3.5;
    clerk.y = 0;
    clerk.yaw = Math.PI;
    clerk.root.parent = root;
    updaters.push((dt, t) => clerk.updateAnimation(dt, t, 0));

    customFinder = (x, z) => {
      if (Math.hypot(x, z - 1.2) < 3.4) return { type: 'open_board', label: '[F] Open Mail Board & 10 Story Letters 📮' };
      return null;
    };
  } else if (door.id === 'sushi') {
    // L-Shaped Hinoki Cedar Sushi Bar + Glass Refrigerated Fish Case + 3 Dining Booths!
    const bar = cast(MeshBuilder.CreateBox('su_bar', { width: 7.6, height: 0.98, depth: 1.25 }, scene));
    bar.position.set(0, 0.49, 2.1);
    bar.material = makePBRMat(scene, 'sub_m', '#cf9d68');
    bar.parent = root;

    // Glass refrigerated fish display case showing salmon, tuna & cucumber!
    const glassCase = MeshBuilder.CreateBox('su_case', { width: 3.4, height: 0.56, depth: 0.68 }, scene);
    glassCase.position.set(0, 1.26, 2.25);
    const gcMat = makePBRMat(scene, 'gc_m', '#e0f7ff', 0.1);
    gcMat.alpha = 0.4;
    glassCase.material = gcMat;
    glassCase.parent = root;

    const fishCols = ['#f48c6b', '#d65f5a', '#7eb885', '#f5cf62'];
    fishCols.forEach((col, i) => {
      const f = MeshBuilder.CreateBox(`sf_${i}`, { width: 0.58, height: 0.16, depth: 0.36 }, scene);
      f.position.set(-1.1 + i * 0.74, 1.08, 2.25);
      f.material = makePBRMat(scene, `sfm_${i}`, col);
      f.parent = root;
    });

    // 5 Round Hinoki Bar Stools lined up along the sushi bar + Tea Cups & Bamboo Plates!
    for (let s = -2; s <= 2; s++) {
      const sx = s * 1.45;
      const stTop = cast(MeshBuilder.CreateCylinder(`su_st_${s}`, { diameter: 0.62, height: 0.1, tessellation: 14 }, scene));
      stTop.position.set(sx, 0.62, 1.05);
      stTop.material = makePBRMat(scene, `sustm_${s}`, '#c99660');
      stTop.parent = root;
      const stLeg = MeshBuilder.CreateCylinder(`su_sl_${s}`, { diameter: 0.16, height: 0.6 }, scene);
      stLeg.position.set(sx, 0.3, 1.05);
      stLeg.material = trimMat;
      stLeg.parent = root;

      const cup = MeshBuilder.CreateCylinder(`su_cup_${s}`, { diameter: 0.16, height: 0.18 }, scene);
      cup.position.set(sx + 0.2, 1.08, 1.72);
      cup.material = makePBRMat(scene, `sucm_${s}`, '#709c76');
      cup.parent = root;
    }

    // Overhead Indigo Noren Cloth Curtains & Hanging Red Chochin Lanterns!
    const norenMat = makePBRMat(scene, 'su_noren', '#36566e');
    for (let n = -2; n <= 2; n++) {
      const noren = MeshBuilder.CreateBox(`su_nr_${n}`, { width: 1.25, height: 0.85, depth: 0.05 }, scene);
      noren.position.set(n * 1.42, 3.35, 3.8);
      noren.material = norenMat;
      noren.parent = root;
    }
    for (const lx of [-3.4, 0, 3.4]) {
      const ch = MeshBuilder.CreateSphere(`cho_${lx}`, { diameter: 0.56, segments: 12 }, scene);
      ch.scaling.set(0.95, 1.32, 0.95);
      ch.position.set(lx, 2.85, 2.1);
      const cm = new StandardMaterial(`chm_${lx}`, scene);
      cm.diffuseColor = Color3.FromHexString('#e05742');
      cm.emissiveColor = new Color3(0.55, 0.18, 0.1);
      ch.material = cm;
      ch.parent = root;
    }

    // Real Sculpted Spotted Seal Chef behind the cedar bar!
    const chef = new SealEntity(scene, shadowGen);
    chef.applyCoat(1);
    chef.setOutfits({ hat: 'cat_ear_baker', eyewear: null, neck: 'fish_bow_tie' });
    chef.x = 0;
    chef.z = 3.5;
    chef.y = 0;
    chef.yaw = Math.PI;
    chef.root.parent = root;
    updaters.push((dt, t) => chef.updateAnimation(dt, t, 0, false, 0));

    // Dining Booths with Miso the Tabby!
    const boothPos = new Vector3(4.2, 0, -1.2);
    const tbl = cast(MeshBuilder.CreateBox('su_tbl', { width: 1.8, height: 0.8, depth: 1.4 }, scene));
    tbl.position.set(boothPos.x, 0.4, boothPos.z);
    tbl.material = trimMat;
    tbl.parent = root;

    const diner = new CatEntity(scene, 'tabby', shadowGen);
    diner.x = boothPos.x + 1.25;
    diner.z = boothPos.z;
    diner.y = 0;
    diner.yaw = -Math.PI / 2;
    diner.root.parent = root;
    updaters.push((dt, t) => diner.updateAnimation(dt, t, 0));

    customFinder = (x, z) => {
      if (Math.hypot(x, z - 1.1) < 2.8) return { type: 'sushi_counter_menu', label: '[F] Pick up Nose-Balanced Sushi Plate OR Order Menu 🍣' };
      if (Math.hypot(x - boothPos.x, z - boothPos.z) < 2.6) return { type: 'serve_sushi_booth', label: '[F] Serve Balanced Plate to Miso (+🐚) 🍣' };
      return null;
    };
  } else if (door.id === 'tailor') {
    // 2 Brass Garment Racks + Folded Fabric Bolt Shelves + Sewing Counter + Gilded Try-On Mirror!
    for (const rx of [-4.2, 4.2]) {
      const bar = MeshBuilder.CreateCylinder(`tr_b_${rx}`, { diameter: 0.08, height: 3.6 }, scene);
      bar.rotation.x = Math.PI / 2;
      bar.position.set(rx, 2.0, 0.5);
      bar.material = brassMat;
      bar.parent = root;
      const gCols = ['#e87b64', '#7cb6d9', '#f2c96b', '#8fb398', '#c8bad8'];
      gCols.forEach((col, i) => {
        const coat = cast(MeshBuilder.CreateBox(`tc_${rx}_${i}`, { width: 0.24, height: 1.15, depth: 0.52 }, scene));
        coat.position.set(rx, 1.35, -0.9 + i * 0.68);
        coat.material = makePBRMat(scene, `tcm_${rx}_${i}`, col);
        coat.parent = root;
      });
    }

    // Gilded Full-Length Try-On Mirror (center-right back)
    const mFr = cast(MeshBuilder.CreateBox('tm_fr', { width: 1.8, height: 3.1, depth: 0.2 }, scene));
    mFr.position.set(2.4, 1.55, halfD - 0.5);
    mFr.material = brassMat;
    mFr.parent = root;
    const mGl = MeshBuilder.CreatePlane('tm_gl', { width: 1.48, height: 2.75 }, scene);
    mGl.position.set(2.4, 1.55, halfD - 0.62);
    mGl.material = makePBRMat(scene, 'tm_glm', '#dcf5fc', 0.08);
    mGl.parent = root;

    // Measuring Counter + Tuxedo Cat Tailor
    const mTable = cast(MeshBuilder.CreateBox('t_tbl', { width: 3.2, height: 0.95, depth: 1.15 }, scene));
    mTable.position.set(-1.2, 0.48, 2.6);
    mTable.material = trimMat;
    mTable.parent = root;

    const tCat = new CatEntity(scene, 'tuxedo', shadowGen);
    tCat.x = -1.2;
    tCat.z = 3.8;
    tCat.y = 0;
    tCat.yaw = Math.PI;
    tCat.root.parent = root;
    updaters.push((dt, t) => tCat.updateAnimation(dt, t, 0));

    customFinder = (x, z) => {
      if (Math.hypot(x, z - 1.8) < 4.5) return { type: 'open_tailor', label: '[F] Try On & Buy Button & Flipper Tailor Outfits 👒' };
      return null;
    };
  } else if (door.id === 'noodle_house') {
    // Whisker Noodle House — Steaming Copper Broth Cauldron + Rain Window Counter!
    const counter = cast(MeshBuilder.CreateBox('nh_cnt', { width: 7.4, height: 1.0, depth: 1.2 }, scene));
    counter.position.set(0, 0.5, 2.2);
    counter.material = trimMat;
    counter.parent = root;

    const cauldron = MeshBuilder.CreateCylinder('nh_pot', { diameter: 1.35, height: 0.85, tessellation: 18 }, scene);
    cauldron.position.set(0, 1.25, 3.6);
    cauldron.material = makePBRMat(scene, 'nh_cop', '#c97b4b', 0.3);
    cauldron.parent = root;

    const chefCat = new CatEntity(scene, 'white', shadowGen);
    chefCat.x = 1.6;
    chefCat.z = 3.5;
    chefCat.y = 0;
    chefCat.yaw = Math.PI;
    chefCat.root.parent = root;
    updaters.push((dt, t) => chefCat.updateAnimation(dt, t, 0));

    customFinder = (x, z) => {
      if (Math.hypot(x, z - 1.2) < 3.4) return { type: 'open_menu_noodle', label: '[F] Order Warm Noodles from Whisker Noodle House 🍜' };
      return null;
    };
  } else {
    // Button Island Post Hut & Tea Room — Low Tea Table, Tatami Cushions, Gray Seal Keeper!
    const teaTable = cast(MeshBuilder.CreateBox('tea_tbl', { width: 2.8, height: 0.48, depth: 1.8 }, scene));
    teaTable.position.set(0, 0.24, 0.8);
    teaTable.material = trimMat;
    teaTable.parent = root;

    const teapot = MeshBuilder.CreateSphere('tea_pot', { diameter: 0.45 }, scene);
    teapot.position.set(0, 0.68, 0.8);
    teapot.material = makePBRMat(scene, 'tp_m', '#56948c', 0.2);
    teapot.parent = root;

    for (const cx of [-2.1, 2.1]) {
      const cush = MeshBuilder.CreateCylinder(`tc_${cx}`, { diameter: 1.15, height: 0.16 }, scene);
      cush.position.set(cx, 0.08, 0.8);
      cush.material = makePBRMat(scene, `tcm_${cx}`, '#e87b64');
      cush.parent = root;
    }

    const keeper = new SealEntity(scene, shadowGen);
    keeper.applyCoat(1);
    keeper.setOutfits({ hat: 'tin_bell_sailor', eyewear: null, neck: 'hot_cocoa_scarf' });
    keeper.x = 0;
    keeper.z = 2.6;
    keeper.y = 0;
    keeper.yaw = Math.PI;
    keeper.root.parent = root;
    updaters.push((dt, t) => keeper.updateAnimation(dt, t, 0, false, 0));

    customFinder = (x, z) => {
      if (Math.hypot(x, z - 1.2) < 3.4) return { type: 'open_menu_island', label: '[F] Order Toasted Rice Tea & Mochi with Keeper 🍵' };
      return null;
    };
  }

  // Counter-scale indoor NPCs so they stay plump & unstretched inside any building's aspect ratio!
  root.getChildTransformNodes(true).forEach((n) => {
    if (n.name.endsWith('_root')) {
      n.scaling.set(1 / scaleX, 1 / scaleY, 1 / scaleZ);
    }
  });

  const cosR = Math.cos(door.bldgRotY);
  const sinR = Math.sin(door.bldgRotY);
  const worldToCanonical = (wx: number, wz: number): { lx: number; lz: number } => {
    const dx = wx - door.bldgX;
    const dz = wz - door.bldgZ;
    const rx = dx * cosR - dz * sinR;
    const rz = dx * sinR + dz * cosR;
    return { lx: rx / scaleX, lz: rz / scaleZ };
  };
  const canonicalToWorld = (lx: number, lz: number): { x: number; z: number } => {
    const rx = lx * scaleX;
    const rz = lz * scaleZ;
    return {
      x: door.bldgX + rx * cosR + rz * sinR,
      z: door.bldgZ - rx * sinR + rz * cosR,
    };
  };

  const innerHalfW = halfW - 0.85;
  const innerHalfD = halfD - 0.85;

  return {
    id: door.id,
    name: door.name,
    root: worldAnchor,
    exitDoor: door,
    floorY,
    halfW: door.width * 0.5 - 0.6,
    halfD: door.depth * 0.5 - 0.6,
    getSpawnWorldPos: () => {
      const p = canonicalToWorld(0, exitZ + 0.9);
      return new Vector3(p.x, floorY, p.z);
    },
    clampWorldPos: (wx, wz) => {
      const { lx, lz } = worldToCanonical(wx, wz);
      const cx = Math.max(-innerHalfW, Math.min(innerHalfW, lx));
      const cz = Math.max(-innerHalfD, Math.min(innerHalfD, lz));
      return canonicalToWorld(cx, cz);
    },
    findInteractable: (wx, wz) => {
      const { lx, lz } = worldToCanonical(wx, wz);
      if (Math.hypot(lx, lz - exitZ) < 1.85) {
        return { type: 'exit_interior', label: `[F] Step outside to Harbor Town 🚪` };
      }
      return customFinder(lx, lz);
    },
    update: (dt, time) => {
      const sc = 0.94 + Math.sin(time * 4) * 0.07;
      exitRing.scaling.set(sc, 1, sc);
      updaters.forEach((fn) => fn(dt, time));
    },
    dispose: () => {
      worldAnchor.dispose(false, false);
    },
  };
}

export { VENUE_MENUS };
