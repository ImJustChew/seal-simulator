import {
  Color3,
  DynamicTexture,
  Mesh,
  MeshBuilder,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  TransformNode,
  Vector3,
} from '@babylonjs/core';
import type { OutfitSlot } from '../data/catalog.ts';

export interface SealCoat {
  id: string;
  name: string;
  bodyHex: string;
  backHex: string;
  bellyHex: string;
  spotHex: string | null;
  blushHex: string;
  noseHex: string;
}

export const SEAL_COATS: SealCoat[] = [
  { id: 'harp', name: 'Baby Harp', bodyHex: '#fbf8f3', backHex: '#f1ebe2', bellyHex: '#fffefb', spotHex: null, blushHex: '#f6a2a0', noseHex: '#2c2426' },
  { id: 'harbor', name: 'Spotted Harbor', bodyHex: '#e6e5e4', backHex: '#cfd2d6', bellyHex: '#faf8f4', spotHex: '#64666e', blushHex: '#f4a1a0', noseHex: '#262328' },
  { id: 'mochi', name: 'Mochi Milk Tea', bodyHex: '#f1e1cb', backHex: '#e2cba9', bellyHex: '#fff9ef', spotHex: '#b2855e', blushHex: '#f09686', noseHex: '#3b2a22' },
  { id: 'berry', name: 'Sakura Mochi', bodyHex: '#fceef2', backHex: '#f5dce5', bellyHex: '#fffbfd', spotHex: '#c29eb8', blushHex: '#f589a6', noseHex: '#3d2a37' },
];

export type SealMode =
  | 'idle'
  | 'gallumph'
  | 'slide'
  | 'ski'
  | 'swim'
  | 'bellySlap'
  | 'clap'
  | 'barrelRoll'
  | 'banana'
  | 'spin'
  | 'blorb'
  | 'boop';

const BARK_WORDS = ['ARF!', 'BWAH!', 'FIBSH!', 'EGG!', 'MWAH!', 'OUA!', 'BARK!'];

function damp(cur: number, tgt: number, lambda: number, dt: number): number {
  return cur + (tgt - cur) * (1 - Math.exp(-lambda * dt));
}

function makeCoatTexture(scene: Scene, coat: SealCoat): DynamicTexture {
  const tex = new DynamicTexture(`seal_coat_${coat.id}_${Math.random()}`, 512, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  ctx.fillStyle = coat.bodyHex;
  ctx.fillRect(0, 0, 512, 512);

  // Soft back shading & velvety cream tummy
  const backGrad = ctx.createLinearGradient(0, 0, 512, 0);
  backGrad.addColorStop(0, coat.bellyHex);
  backGrad.addColorStop(0.5, coat.backHex);
  backGrad.addColorStop(1, coat.bellyHex);
  ctx.fillStyle = backGrad;
  ctx.globalAlpha = 0.65;
  ctx.fillRect(0, 0, 512, 512);
  ctx.globalAlpha = 1;

  if (coat.spotHex) {
    let seed = coat.id === 'harbor' ? 42 : coat.id === 'mochi' ? 109 : 77;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    ctx.fillStyle = coat.spotHex;
    for (let i = 0; i < 42; i++) {
      ctx.save();
      ctx.translate(rand() * 512, 80 + rand() * 350);
      ctx.rotate((rand() - 0.5) * 0.9);
      ctx.globalAlpha = 0.28 + rand() * 0.25;
      ctx.beginPath();
      ctx.ellipse(0, 0, 12 + rand() * 18, 9 + rand() * 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  tex.update(true);
  return tex;
}

export class SealEntity {
  public readonly root: TransformNode;
  public readonly bodyPivot: TransformNode;
  public readonly chestPivot: TransformNode;
  public readonly headPivot: TransformNode;
  public readonly hipPivot: TransformNode;
  public readonly tailPivot: TransformNode;
  public readonly leftFlipper: TransformNode;
  public readonly rightFlipper: TransformNode;
  public readonly hatSocket: TransformNode;
  public readonly eyewearSocket: TransformNode;
  public readonly neckSocket: TransformNode;
  public readonly noseSocket: TransformNode;
  public readonly skiGroup: TransformNode;

  public x = 0;
  public y = 2.8;
  public z = -6;
  public vx = 0;
  public vy = 0;
  public vz = 0;
  public yaw = 0;
  public grounded = true;
  public inWater = false;
  public onSnow = false;
  public mode: SealMode = 'idle';

  private modeTimer = 0;
  private modeDuration = 0;
  private barkTimer = 0;
  private gaitPhase = 0;
  private rollAngle = 0;
  public rollDirX = 0;
  public rollDirZ = 0;
  private spinAngle = 0;
  private squash = 0;
  private squashVel = 0;
  private blinkTimer = 0;
  private nextBlinkIn = 2.2;
  private lastStepBeat = -1;
  private lastSlapBeat = -1;
  private lastClapBeat = -1;
  private coatIndex = 0;

  private readonly scene: Scene;
  private readonly bodyMat: StandardMaterial;
  private readonly muzzleMat: StandardMaterial;
  private readonly blushMat: StandardMaterial;
  private readonly noseMat: StandardMaterial;
  private readonly normalEyes: TransformNode;
  private readonly happyEyes: TransformNode;
  private readonly sleepyEyes: TransformNode;
  private readonly zoomEyes: TransformNode;
  private readonly blinkLids: Mesh[] = [];
  private readonly mouthClosed: TransformNode;
  private readonly mouthOpen: TransformNode;
  private readonly coatTextures = new Map<string, DynamicTexture>();

  constructor(scene: Scene, shadowGen?: ShadowGenerator) {
    this.scene = scene;
    this.root = new TransformNode('seal_root', scene);
    this.bodyPivot = new TransformNode('seal_body_pivot', scene);
    this.bodyPivot.parent = this.root;
    this.bodyPivot.position.y = 0.38;

    // Velvety plush PBR materials
    this.bodyMat = new StandardMaterial('seal_body_mat', scene);
    this.bodyMat.specularColor = new Color3(0.08, 0.08, 0.08);
    this.bodyMat.roughness = 0.88;

    this.muzzleMat = new StandardMaterial('seal_muzzle_mat', scene);
    this.muzzleMat.specularColor = new Color3(0.06, 0.06, 0.06);

    this.blushMat = new StandardMaterial('seal_blush_mat', scene);
    this.blushMat.specularColor = Color3.Black();
    this.blushMat.alpha = 0.45;

    this.noseMat = new StandardMaterial('seal_nose_mat', scene);
    this.noseMat.specularColor = new Color3(0.7, 0.7, 0.7);
    this.noseMat.specularPower = 64;

    const eyeMat = new StandardMaterial('seal_eye_mat', scene);
    eyeMat.diffuseColor = Color3.FromHexString('#121014');
    eyeMat.specularColor = new Color3(1, 1, 1);
    eyeMat.specularPower = 96;

    const hlMat = new StandardMaterial('seal_hl_mat', scene);
    hlMat.emissiveColor = Color3.White();
    hlMat.disableLighting = true;

    const inkMat = new StandardMaterial('seal_ink_mat', scene);
    inkMat.diffuseColor = Color3.FromHexString('#2b2323');
    inkMat.specularColor = Color3.Black();

    const mouthMat = new StandardMaterial('seal_mouth_mat', scene);
    mouthMat.diffuseColor = Color3.FromHexString('#d96877');

    const tongueMat = new StandardMaterial('seal_tongue_mat', scene);
    tongueMat.diffuseColor = Color3.FromHexString('#ffa6b3');

    const cast = (m: Mesh) => {
      m.receiveShadows = true;
      shadowGen?.addShadowCaster(m);
      return m;
    };

    // 1. Sculpted Smooth Lathe Teardrop Torso (Chubby mochi silhouette!)
    const torsoShape = [
      new Vector3(0.001, -0.64, 0),
      new Vector3(0.24, -0.52, 0),
      new Vector3(0.42, -0.26, 0),
      new Vector3(0.49, 0.0, 0),
      new Vector3(0.45, 0.28, 0),
      new Vector3(0.36, 0.48, 0),
      new Vector3(0.001, 0.56, 0),
    ];
    const belly = cast(MeshBuilder.CreateLathe('seal_belly', { shape: torsoShape, tessellation: 28 }, scene));
    belly.rotation.x = Math.PI / 2;
    belly.scaling.set(1.04, 1.0, 0.82);
    belly.material = this.bodyMat;
    belly.parent = this.bodyPivot;

    // 2. Plump Chest & Neck Bridge
    this.chestPivot = new TransformNode('seal_chest_pivot', scene);
    this.chestPivot.parent = this.bodyPivot;
    this.chestPivot.position.set(0, 0.05, 0.34);

    const chest = cast(MeshBuilder.CreateSphere('seal_chest', { diameter: 0.72, segments: 20 }, scene));
    chest.scaling.set(1.02, 0.88, 1.04);
    chest.material = this.bodyMat;
    chest.parent = this.chestPivot;

    // 3. Sculpted Swept Front Flippers
    const makeFlipper = (side: number): TransformNode => {
      const piv = new TransformNode(`seal_flip_${side}`, scene);
      piv.parent = this.chestPivot;
      piv.position.set(side * 0.34, -0.1, 0.02);
      const pad = cast(MeshBuilder.CreateSphere(`seal_flip_mesh_${side}`, { diameter: 0.36, segments: 14 }, scene));
      pad.scaling.set(1.42, 0.32, 0.82);
      pad.position.set(side * 0.17, 0, -0.04);
      pad.rotation.y = side * -0.24;
      pad.material = this.bodyMat;
      pad.parent = piv;
      return piv;
    };
    this.leftFlipper = makeFlipper(1);
    this.rightFlipper = makeFlipper(-1);

    // 4. Adorable Round Baby Seal Head + Boba Eyes + Curved Whiskers + :3 Muzzle!
    this.headPivot = new TransformNode('seal_head_pivot', scene);
    this.headPivot.parent = this.chestPivot;
    this.headPivot.position.set(0, 0.17, 0.24);

    const head = cast(MeshBuilder.CreateSphere('seal_head', { diameter: 0.64, segments: 24 }, scene));
    head.scaling.set(1.08, 0.96, 0.98);
    head.material = this.bodyMat;
    head.parent = this.headPivot;

    // Twin `:3` whisker pads
    const muzzle = new TransformNode('seal_muzzle', scene);
    muzzle.parent = this.headPivot;
    muzzle.position.set(0, -0.05, 0.24);

    for (const side of [-1, 1]) {
      const pad = cast(MeshBuilder.CreateSphere(`seal_pad_${side}`, { diameter: 0.19, segments: 14 }, scene));
      pad.scaling.set(1.08, 0.82, 0.72);
      pad.position.set(side * 0.068, 0, 0.01);
      pad.material = this.muzzleMat;
      pad.parent = muzzle;

      // Delicate curved whiskers via Tube!
      for (let w = 0; w < 3; w++) {
        const wy = (w - 1) * 0.022;
        const len = 0.14 + (w === 1 ? 0.03 : 0);
        const tube = MeshBuilder.CreateTube(
          `seal_whisker_${side}_${w}`,
          {
            path: [
              new Vector3(side * 0.1, wy * 0.4, 0.03),
              new Vector3(side * (0.1 + len * 0.55), wy + 0.008, 0.04),
              new Vector3(side * (0.1 + len), wy - 0.018, 0.005),
            ],
            radius: 0.0038,
            tessellation: 5,
          },
          scene
        );
        tube.material = inkMat;
        tube.parent = muzzle;
      }
    }

    // Glossy heart button nose
    const nose = MeshBuilder.CreateSphere('seal_nose', { diameter: 0.09, segments: 12 }, scene);
    nose.scaling.set(1.25, 0.85, 0.72);
    nose.position.set(0, 0.042, 0.072);
    nose.material = this.noseMat;
    nose.parent = muzzle;

    const noseHl = MeshBuilder.CreateSphere('seal_nose_hl', { diameter: 0.022, segments: 8 }, scene);
    noseHl.position.set(-0.018, 0.055, 0.1);
    noseHl.material = hlMat;
    noseHl.parent = muzzle;

    // Closed `:3` smile & pop-open `:D` mouth with tiny pink tongue!
    this.mouthClosed = new TransformNode('seal_mouth_closed', scene);
    this.mouthClosed.parent = muzzle;
    this.mouthClosed.position.set(0, -0.035, 0.07);
    for (const side of [-1, 1]) {
      const arc = MeshBuilder.CreateTorus(`seal_smile_${side}`, { diameter: 0.056, thickness: 0.012, tessellation: 12 }, scene);
      arc.scaling.set(1, 0.55, 0.6);
      arc.position.set(side * 0.026, 0, 0);
      arc.material = inkMat;
      arc.parent = this.mouthClosed;
    }

    this.mouthOpen = new TransformNode('seal_mouth_open', scene);
    this.mouthOpen.parent = muzzle;
    this.mouthOpen.position.set(0, -0.048, 0.068);
    const cavity = MeshBuilder.CreateSphere('seal_mouth_cav', { diameter: 0.115, segments: 12 }, scene);
    cavity.scaling.set(1.05, 1.15, 0.45);
    cavity.material = mouthMat;
    cavity.parent = this.mouthOpen;
    const tongue = MeshBuilder.CreateSphere('seal_tongue', { diameter: 0.065, segments: 10 }, scene);
    tongue.scaling.set(1.05, 0.55, 1.0);
    tongue.position.set(0, -0.03, 0.02);
    tongue.material = tongueMat;
    tongue.parent = this.mouthOpen;
    this.mouthOpen.setEnabled(false);

    // HUGE GLOSSY BOBA EYES + EXPRESSIONS!
    this.normalEyes = new TransformNode('seal_eyes_normal', scene);
    this.happyEyes = new TransformNode('seal_eyes_happy', scene);
    this.sleepyEyes = new TransformNode('seal_eyes_sleepy', scene);
    this.zoomEyes = new TransformNode('seal_eyes_zoom', scene);
    [this.normalEyes, this.happyEyes, this.sleepyEyes, this.zoomEyes].forEach((n) => (n.parent = this.headPivot));

    for (const side of [-1, 1]) {
      const eyePos = new Vector3(side * 0.155, 0.06, 0.22);

      // Eyebrow whisker dot
      const brow = MeshBuilder.CreateSphere(`seal_brow_${side}`, { diameter: 0.026, segments: 8 }, scene);
      brow.scaling.set(1.2, 0.7, 0.6);
      brow.position.set(side * 0.115, 0.155, 0.21);
      brow.material = inkMat;
      brow.parent = this.headPivot;

      // Glossy boba eyeball + twin specular catchlights
      const ball = MeshBuilder.CreateSphere(`seal_eyeball_${side}`, { diameter: 0.145, segments: 16 }, scene);
      ball.scaling.set(0.98, 1.08, 0.8);
      ball.position.copyFrom(eyePos);
      ball.material = eyeMat;
      ball.parent = this.normalEyes;

      const hl1 = MeshBuilder.CreateSphere(`seal_hl1_${side}`, { diameter: 0.05, segments: 8 }, scene);
      hl1.position.set(eyePos.x - 0.022, eyePos.y + 0.028, eyePos.z + 0.054);
      hl1.material = hlMat;
      hl1.parent = this.normalEyes;

      const hl2 = MeshBuilder.CreateSphere(`seal_hl2_${side}`, { diameter: 0.022, segments: 8 }, scene);
      hl2.position.set(eyePos.x + 0.022, eyePos.y - 0.022, eyePos.z + 0.056);
      hl2.material = hlMat;
      hl2.parent = this.normalEyes;

      const lid = MeshBuilder.CreateSphere(`seal_lid_${side}`, { diameter: 0.156, slice: 0.5, segments: 12 }, scene);
      lid.position.copyFrom(eyePos);
      lid.rotation.x = -Math.PI * 0.58;
      lid.material = this.bodyMat;
      lid.parent = this.normalEyes;
      this.blinkLids.push(lid);

      // Happy `^ ^` eyes
      const hArc = MeshBuilder.CreateBox(`seal_happy_${side}`, { width: 0.1, height: 0.024, depth: 0.02 }, scene);
      hArc.position.set(eyePos.x, eyePos.y + 0.01, eyePos.z + 0.052);
      hArc.rotation.z = side * -0.22;
      hArc.material = inkMat;
      hArc.parent = this.happyEyes;

      // Sleepy `u u` eyes
      const sArc = MeshBuilder.CreateBox(`seal_sleep_${side}`, { width: 0.1, height: 0.022, depth: 0.02 }, scene);
      sArc.position.set(eyePos.x, eyePos.y - 0.015, eyePos.z + 0.052);
      sArc.rotation.z = side * 0.18;
      sArc.material = inkMat;
      sArc.parent = this.sleepyEyes;

      // Zoomie `> <` eyes
      const z1 = MeshBuilder.CreateBox(`seal_z1_${side}`, { width: 0.09, height: 0.022, depth: 0.02 }, scene);
      z1.position.set(eyePos.x, eyePos.y + 0.018, eyePos.z + 0.055);
      z1.rotation.z = side * -0.45;
      const z2 = MeshBuilder.CreateBox(`seal_z2_${side}`, { width: 0.09, height: 0.022, depth: 0.02 }, scene);
      z2.position.set(eyePos.x, eyePos.y - 0.018, eyePos.z + 0.055);
      z2.rotation.z = side * 0.45;
      z1.material = inkMat;
      z2.material = inkMat;
      z1.parent = this.zoomEyes;
      z2.parent = this.zoomEyes;

      // Soft rosy blush cheek
      const blush = MeshBuilder.CreateSphere(`seal_blush_${side}`, { diameter: 0.13, segments: 10 }, scene);
      blush.scaling.set(1.25, 0.62, 0.28);
      blush.position.set(side * 0.24, -0.032, 0.18);
      blush.rotation.y = side * 0.65;
      blush.material = this.blushMat;
      blush.parent = this.headPivot;
    }

    this.happyEyes.setEnabled(false);
    this.sleepyEyes.setEnabled(false);
    this.zoomEyes.setEnabled(false);

    // 5. Hips & Twin Sculpted Hind Tail Flukes
    this.hipPivot = new TransformNode('seal_hip_pivot', scene);
    this.hipPivot.parent = this.bodyPivot;
    this.hipPivot.position.set(0, -0.04, -0.48);

    const hip = cast(MeshBuilder.CreateSphere('seal_hip', { diameter: 0.56, segments: 16 }, scene));
    hip.scaling.set(0.92, 0.78, 1.15);
    hip.position.z = -0.06;
    hip.material = this.bodyMat;
    hip.parent = this.hipPivot;

    this.tailPivot = new TransformNode('seal_tail_pivot', scene);
    this.tailPivot.parent = this.hipPivot;
    this.tailPivot.position.set(0, -0.02, -0.28);

    for (const side of [-1, 1]) {
      const fluke = cast(MeshBuilder.CreateSphere(`seal_fluke_${side}`, { diameter: 0.34, segments: 14 }, scene));
      fluke.scaling.set(0.68, 0.24, 1.55);
      fluke.position.set(side * 0.14, 0, -0.16);
      fluke.rotation.y = side * 0.38;
      fluke.material = this.bodyMat;
      fluke.parent = this.tailPivot;
    }

    // 6. Accessory & Nose-Balancing Cargo Sockets + Short Snow Peak Skis!
    this.hatSocket = new TransformNode('seal_hat_socket', scene);
    this.hatSocket.parent = this.headPivot;
    this.hatSocket.position.set(0, 0.3, 0.01);

    this.eyewearSocket = new TransformNode('seal_eye_socket', scene);
    this.eyewearSocket.parent = this.headPivot;
    this.eyewearSocket.position.set(0, 0.06, 0.29);

    this.neckSocket = new TransformNode('seal_neck_socket', scene);
    this.neckSocket.parent = this.chestPivot;
    this.neckSocket.position.set(0, -0.04, 0.34);

    this.noseSocket = new TransformNode('seal_nose_socket', scene);
    this.noseSocket.parent = this.headPivot;
    this.noseSocket.position.set(0, 0.05, 0.35);

    // Short wooden skis (automatically buckle on when carving down Snow Peak!)
    this.skiGroup = new TransformNode('seal_skis', scene);
    this.skiGroup.parent = this.root;
    const skiMat = new StandardMaterial('ski_mat', scene);
    skiMat.diffuseColor = Color3.FromHexString('#d95b4e');
    for (const side of [-1, 1]) {
      const ski = MeshBuilder.CreateBox(`seal_ski_${side}`, { width: 0.2, height: 0.04, depth: 1.45 }, scene);
      ski.position.set(side * 0.28, 0.03, 0.05);
      ski.material = skiMat;
      ski.parent = this.skiGroup;
    }
    this.skiGroup.setEnabled(false);

    this.applyCoat(0);
  }

  public applyCoat(idx: number): SealCoat {
    this.coatIndex = ((idx % SEAL_COATS.length) + SEAL_COATS.length) % SEAL_COATS.length;
    const c = SEAL_COATS[this.coatIndex];
    let tex = this.coatTextures.get(c.id);
    if (!tex) {
      tex = makeCoatTexture(this.scene, c);
      this.coatTextures.set(c.id, tex);
    }
    this.bodyMat.diffuseTexture = tex;
    this.bodyMat.diffuseColor = Color3.White();
    this.muzzleMat.diffuseColor = Color3.FromHexString(c.bellyHex);
    this.blushMat.diffuseColor = Color3.FromHexString(c.blushHex);
    this.noseMat.diffuseColor = Color3.FromHexString(c.noseHex);
    return c;
  }

  public cycleCoat(): SealCoat {
    return this.applyCoat(this.coatIndex + 1);
  }

  public setOutfits(equipped: Record<OutfitSlot, string | null>): void {
    [this.hatSocket, this.eyewearSocket, this.neckSocket].forEach((sock) => {
      sock.getChildMeshes().forEach((m) => m.dispose());
    });

    if (equipped.hat) this.attachHatMesh(equipped.hat);
    if (equipped.eyewear) this.attachEyewearMesh(equipped.eyewear);
    if (equipped.neck) this.attachNeckMesh(equipped.neck);
  }

  private attachHatMesh(id: string): void {
    const mat = (hex: string) => {
      const m = new StandardMaterial(`hat_${id}_${hex}`, this.scene);
      m.diffuseColor = Color3.FromHexString(hex);
      return m;
    };
    if (id === 'tin_bell_sailor') {
      const top = MeshBuilder.CreateCylinder('sc_top', { diameterTop: 0.42, diameterBottom: 0.34, height: 0.12 }, this.scene);
      top.position.y = 0.08;
      top.material = mat('#fffaf0');
      const band = MeshBuilder.CreateCylinder('sc_band', { diameter: 0.35, height: 0.055 }, this.scene);
      band.position.y = 0.02;
      band.material = mat('#365f8f');
      const bell = MeshBuilder.CreateSphere('sc_bell', { diameter: 0.075 }, this.scene);
      bell.position.set(0, 0.04, 0.18);
      bell.material = mat('#f2c44e');
      [top, band, bell].forEach((x) => (x.parent = this.hatSocket));
    } else if (id === 'lemon_sun_hat') {
      const brim = MeshBuilder.CreateCylinder('sh_brim', { diameter: 0.78, height: 0.04 }, this.scene);
      brim.material = mat('#f2cf74');
      const crown = MeshBuilder.CreateCylinder('sh_cr', { diameterTop: 0.34, diameterBottom: 0.42, height: 0.16 }, this.scene);
      crown.position.y = 0.09;
      crown.material = mat('#f2cf74');
      const rib = MeshBuilder.CreateCylinder('sh_rib', { diameter: 0.41, height: 0.05 }, this.scene);
      rib.position.y = 0.05;
      rib.material = mat('#e87b64');
      [brim, crown, rib].forEach((x) => (x.parent = this.hatSocket));
    } else if (id === 'royal_crown') {
      const ring = MeshBuilder.CreateCylinder('rc_r', { diameterTop: 0.34, diameterBottom: 0.3, height: 0.16 }, this.scene);
      ring.position.y = 0.07;
      ring.material = mat('#f7cb4d');
      ring.parent = this.hatSocket;
    } else if (id === 'blueberry_beret') {
      const cap = MeshBuilder.CreateSphere('bb_c', { diameter: 0.45 }, this.scene);
      cap.scaling.set(1.1, 0.45, 1.1);
      cap.position.y = 0.06;
      cap.rotation.z = -0.18;
      cap.material = mat('#6488bd');
      cap.parent = this.hatSocket;
    } else {
      const cap = MeshBuilder.CreateBox('hat_gen', { width: 0.32, height: 0.14, depth: 0.26 }, this.scene);
      cap.position.y = 0.06;
      cap.material = mat(id === 'paper_boat_hat' ? '#fffaf0' : '#f4e4cd');
      cap.parent = this.hatSocket;
    }
  }

  private attachEyewearMesh(id: string): void {
    const col =
      id === 'heart_sunglasses'
        ? '#f47b9c'
        : id === 'starfish_sunglasses'
          ? '#ffcc42'
          : id === 'ski_goggles'
            ? '#527d58'
            : '#d99b42';
    const fMat = new StandardMaterial(`eyew_${id}`, this.scene);
    fMat.diffuseColor = Color3.FromHexString(col);
    const lMat = new StandardMaterial(`lens_${id}`, this.scene);
    lMat.diffuseColor = Color3.FromHexString(id === 'mackerel_aviators' ? '#2c5e94' : '#e6a139');
    lMat.alpha = 0.72;

    for (const side of [-1, 1]) {
      const ring = MeshBuilder.CreateTorus(`gl_r_${side}`, { diameter: 0.16, thickness: 0.028 }, this.scene);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(side * 0.15, 0, 0);
      ring.material = fMat;
      ring.parent = this.eyewearSocket;

      const lens = MeshBuilder.CreateDisc(`gl_l_${side}`, { radius: 0.072 }, this.scene);
      lens.position.set(side * 0.15, 0, 0.004);
      lens.material = lMat;
      lens.parent = this.eyewearSocket;
    }
    const bridge = MeshBuilder.CreateBox('gl_b', { width: 0.16, height: 0.022, depth: 0.02 }, this.scene);
    bridge.material = fMat;
    bridge.parent = this.eyewearSocket;
  }

  private attachNeckMesh(id: string): void {
    const m = new StandardMaterial(`neck_${id}`, this.scene);
    m.diffuseColor = Color3.FromHexString(
      id === 'frog_raincoat'
        ? '#7eb87a'
        : id === 'salmon_blanket'
          ? '#f48c6b'
          : id === 'hot_cocoa_scarf'
            ? '#8c5942'
            : '#eab949'
    );
    if (id === 'frog_raincoat' || id === 'salmon_blanket') {
      const cape = MeshBuilder.CreateBox('seal_cape', { width: 0.76, height: 0.18, depth: 0.7 }, this.scene);
      cape.position.set(0, 0.24, -0.42);
      cape.material = m;
      cape.parent = this.neckSocket;
    } else {
      const bow = MeshBuilder.CreateBox('seal_bow', { width: 0.26, height: 0.11, depth: 0.08 }, this.scene);
      bow.material = m;
      bow.parent = this.neckSocket;
    }
  }

  public setNoseCargo(kind: 'mail' | 'sushi' | null, colorHex = '#f48c6b'): void {
    this.noseSocket.getChildMeshes().forEach((m) => m.dispose());
    if (!kind) return;
    if (kind === 'mail') {
      const env = MeshBuilder.CreateBox('cargo_env', { width: 0.34, height: 0.06, depth: 0.24 }, this.scene);
      const em = new StandardMaterial('env_m', this.scene);
      em.diffuseColor = Color3.FromHexString('#fff8e8');
      env.material = em;
      env.parent = this.noseSocket;
      const wax = MeshBuilder.CreateCylinder('cargo_wax', { diameter: 0.1, height: 0.025 }, this.scene);
      wax.position.y = 0.036;
      const wm = new StandardMaterial('wax_m', this.scene);
      wm.diffuseColor = Color3.FromHexString('#e35d52');
      wax.material = wm;
      wax.parent = this.noseSocket;
    } else {
      const plate = MeshBuilder.CreateCylinder('cargo_pl', { diameter: 0.44, height: 0.04 }, this.scene);
      const pm = new StandardMaterial('pl_m', this.scene);
      pm.diffuseColor = Color3.FromHexString('#fffaf2');
      plate.material = pm;
      plate.parent = this.noseSocket;
      const top = MeshBuilder.CreateBox('cargo_s', { width: 0.24, height: 0.12, depth: 0.15 }, this.scene);
      top.position.y = 0.08;
      const sm = new StandardMaterial('sm_m', this.scene);
      sm.diffuseColor = Color3.FromHexString(colorHex);
      top.material = sm;
      top.parent = this.noseSocket;
    }
  }

  public triggerSquash(impulse: number): void {
    this.squashVel += impulse;
  }

  public startAction(action: 'bark' | 'bellySlap' | 'clap' | 'barrelRoll' | 'banana' | 'spin' | 'blorb' | 'boop', onBark?: (word: string) => void): void {
    if (action === 'bark') {
      this.barkTimer = 0.44;
      this.triggerSquash(3.5);
      onBark?.(BARK_WORDS[Math.floor(Math.random() * BARK_WORDS.length)]);
      return;
    }
    if (action === 'banana' && this.mode === 'banana') {
      this.mode = 'idle';
      return;
    }
    if (action === 'blorb' && this.mode === 'blorb') {
      this.mode = 'idle';
      this.triggerSquash(3.2);
      return;
    }
    this.mode = action;
    this.modeTimer = 0;
    this.modeDuration = action === 'banana' || action === 'blorb' ? 999 : action === 'boop' ? 0.55 : action === 'barrelRoll' ? 1.45 : 2.3;
    this.lastSlapBeat = -1;
    this.lastClapBeat = -1;
    if (action === 'barrelRoll') {
      this.rollAngle = 0;
      const side = this.yaw + Math.PI / 2;
      this.rollDirX = Math.sin(side);
      this.rollDirZ = Math.cos(side);
    }
    if (action === 'spin') this.spinAngle = 0;
    this.triggerSquash(action === 'blorb' ? -3.4 : 3.0);
  }

  public getHeadWorldPos(): Vector3 {
    return this.headPivot.getAbsolutePosition().clone();
  }

  public updateAnimation(
    dt: number,
    time: number,
    moveMag: number,
    sliding: boolean,
    slopePitch: number,
    hooks?: { onStep?: () => void; onSlap?: () => void; onClap?: () => void }
  ): void {
    const locked = this.mode === 'barrelRoll' || this.mode === 'spin';
    if (this.inWater && !locked) {
      if (this.mode !== 'bellySlap' && this.mode !== 'clap' && this.mode !== 'banana' && this.mode !== 'blorb') {
        this.mode = 'swim';
      } else if (moveMag > 0.1) {
        this.mode = 'swim';
      }
    } else if (moveMag > 0.08 && !locked) {
      this.mode = sliding ? (this.onSnow ? 'ski' : 'slide') : 'gallumph';
    } else if (moveMag <= 0.08 && (this.mode === 'gallumph' || this.mode === 'slide' || this.mode === 'ski' || this.mode === 'swim')) {
      this.mode = 'idle';
    }

    this.skiGroup.setEnabled(this.mode === 'ski');

    if (this.mode === 'bellySlap' || this.mode === 'clap' || this.mode === 'barrelRoll' || this.mode === 'spin' || this.mode === 'boop') {
      this.modeTimer += dt;
      if (this.modeTimer >= this.modeDuration) {
        this.mode = this.inWater ? 'swim' : 'idle';
        this.rollAngle = 0;
        this.spinAngle = 0;
      }
    } else if (this.mode === 'banana' || this.mode === 'blorb') {
      this.modeTimer += dt;
    }

    if (this.barkTimer > 0) this.barkTimer = Math.max(0, this.barkTimer - dt);

    // Blinking
    this.nextBlinkIn -= dt;
    if (this.nextBlinkIn <= 0) {
      this.blinkTimer = 0.16;
      this.nextBlinkIn = 2.0 + Math.random() * 2.8;
    }
    let blinkClose = 0;
    if (this.blinkTimer > 0) {
      this.blinkTimer = Math.max(0, this.blinkTimer - dt);
      blinkClose = Math.sin((this.blinkTimer / 0.16) * Math.PI);
    }
    this.blinkLids.forEach((l) => (l.rotation.x = -Math.PI * 0.58 + blinkClose * 1.7));

    // Squash spring
    this.squashVel += (-140 * this.squash - 12 * this.squashVel) * dt;
    this.squash += this.squashVel * dt;
    const sq = Math.max(-0.32, Math.min(0.35, this.squash));

    let bodyY = 0.38;
    let bodyPitch = slopePitch;
    let bodyRoll = 0;
    let bodySpinY = 0;
    let sx = 1 - sq * 0.4;
    let sy = 1 + sq * 0.55;
    let sz = 1 - sq * 0.25;
    let chestPitch = 0;
    let headPitch = 0;
    let headRoll = 0;
    let lFlipY = -0.18;
    let lFlipZ = -0.2;
    let rFlipY = 0.18;
    let rFlipZ = 0.2;
    let hipPitch = 0;
    let tailYaw = Math.sin(time * 2.2) * 0.08;
    let expr: 'normal' | 'happy' | 'sleepy' | 'zoom' = 'normal';

    if (!this.grounded && !this.inWater) {
      bodyPitch = -Math.max(-1, Math.min(1, this.vy / 6)) * 0.4;
      const flail = Math.sin(time * 24);
      lFlipZ = 0.3 + flail * 0.45;
      rFlipZ = -0.3 - flail * 0.45;
      expr = this.vy > 1 ? 'happy' : 'normal';
    } else if (this.mode === 'swim') {
      this.gaitPhase += dt * (moveMag > 0.1 ? 9.5 : 3.2);
      bodyY = 0.26 + Math.sin(time * 3) * 0.05;
      tailYaw = Math.sin(this.gaitPhase) * 0.42;
      lFlipY = -0.3 + Math.sin(this.gaitPhase) * 0.6;
      rFlipY = 0.3 - Math.sin(this.gaitPhase) * 0.6;
      expr = moveMag > 0.1 ? 'happy' : 'normal';
    } else if (this.mode === 'gallumph') {
      this.gaitPhase += dt * (8.5 + moveMag * 3.5);
      const bounce = Math.max(0, Math.sin(this.gaitPhase));
      bodyY = 0.36 + bounce * 0.17;
      bodyPitch += Math.cos(this.gaitPhase) * 0.2;
      lFlipY = Math.sin(this.gaitPhase) * 0.5;
      rFlipY = -Math.sin(this.gaitPhase) * 0.5;
      const beat = Math.floor(this.gaitPhase / (Math.PI * 2));
      if (beat !== this.lastStepBeat) {
        this.lastStepBeat = beat;
        hooks?.onStep?.();
      }
    } else if (this.mode === 'slide' || this.mode === 'ski') {
      bodyY = this.mode === 'ski' ? 0.42 : 0.28;
      sy *= 0.85;
      sz *= 1.15;
      lFlipY = -0.9;
      rFlipY = 0.9;
      tailYaw = Math.sin(time * 22) * 0.35;
      expr = 'zoom';
    } else if (this.mode === 'bellySlap') {
      const rate = 11.5;
      const s = Math.sin(this.modeTimer * rate);
      bodyPitch = -0.4;
      chestPitch = -0.22;
      headPitch = 0.38;
      lFlipY = 0.55 + Math.max(0, s) * 0.65;
      rFlipY = -0.55 - Math.max(0, -s) * 0.65;
      expr = 'happy';
      const beat = Math.floor((this.modeTimer * rate) / Math.PI);
      if (beat !== this.lastSlapBeat && beat > 0) {
        this.lastSlapBeat = beat;
        hooks?.onSlap?.();
      }
    } else if (this.mode === 'clap') {
      const rate = 10;
      const tog = Math.max(0, Math.sin(this.modeTimer * rate));
      bodyPitch = -0.45;
      headPitch = 0.45;
      lFlipY = 0.85 + tog * 0.5;
      rFlipY = -0.85 - tog * 0.5;
      tailYaw = Math.sin(this.modeTimer * 14) * 0.38;
      expr = 'happy';
      const beat = Math.floor((this.modeTimer * rate) / (Math.PI * 2));
      if (beat !== this.lastClapBeat) {
        this.lastClapBeat = beat;
        hooks?.onClap?.();
      }
    } else if (this.mode === 'barrelRoll') {
      this.rollAngle += dt * 9.5;
      bodyRoll = -this.rollAngle;
      lFlipY = -0.85;
      rFlipY = 0.85;
      expr = 'happy';
    } else if (this.mode === 'banana') {
      bodyPitch = Math.sin(this.modeTimer * 2.8) * 0.14;
      chestPitch = -0.62;
      hipPitch = 0.68;
      expr = 'sleepy';
    } else if (this.mode === 'spin') {
      const prog = this.modeTimer / this.modeDuration;
      this.spinAngle += dt * (Math.sin(prog * Math.PI) * 18 + 3);
      bodySpinY = this.spinAngle;
      lFlipZ = 0.25;
      rFlipZ = -0.25;
      expr = 'happy';
    } else if (this.mode === 'blorb') {
      const b = Math.sin(this.modeTimer * 1.9);
      sx = 1.24 + b * 0.05;
      sy = 1.06 + b * 0.04;
      sz = 0.78;
      expr = 'sleepy';
    }

    let openMouth = false;
    if (this.barkTimer > 0) {
      const env = Math.sin((this.barkTimer / 0.44) * Math.PI);
      headPitch -= 0.38 * env;
      openMouth = env > 0.18;
    }

    this.bodyPivot.position.y = damp(this.bodyPivot.position.y, bodyY, 14, dt);
    this.bodyPivot.rotation.x = damp(this.bodyPivot.rotation.x, bodyPitch, 14, dt);
    this.bodyPivot.rotation.z = this.mode === 'barrelRoll' ? bodyRoll : damp(this.bodyPivot.rotation.z, bodyRoll, 14, dt);
    this.bodyPivot.rotation.y = this.mode === 'spin' ? bodySpinY : damp(this.bodyPivot.rotation.y, bodySpinY, 14, dt);
    this.bodyPivot.scaling.set(
      damp(this.bodyPivot.scaling.x, sx, 14, dt),
      damp(this.bodyPivot.scaling.y, sy, 14, dt),
      damp(this.bodyPivot.scaling.z, sz, 14, dt)
    );
    this.chestPivot.rotation.x = damp(this.chestPivot.rotation.x, chestPitch, 14, dt);
    this.headPivot.rotation.x = damp(this.headPivot.rotation.x, headPitch, 14, dt);
    this.headPivot.rotation.z = damp(this.headPivot.rotation.z, headRoll, 14, dt);
    this.leftFlipper.rotation.y = damp(this.leftFlipper.rotation.y, lFlipY, 16, dt);
    this.leftFlipper.rotation.z = damp(this.leftFlipper.rotation.z, lFlipZ, 16, dt);
    this.rightFlipper.rotation.y = damp(this.rightFlipper.rotation.y, rFlipY, 16, dt);
    this.rightFlipper.rotation.z = damp(this.rightFlipper.rotation.z, rFlipZ, 16, dt);
    this.hipPivot.rotation.x = damp(this.hipPivot.rotation.x, hipPitch, 14, dt);
    this.tailPivot.rotation.y = damp(this.tailPivot.rotation.y, tailYaw, 14, dt);

    this.normalEyes.setEnabled(expr === 'normal');
    this.happyEyes.setEnabled(expr === 'happy');
    this.sleepyEyes.setEnabled(expr === 'sleepy');
    this.zoomEyes.setEnabled(expr === 'zoom');
    this.mouthOpen.setEnabled(openMouth);
    this.mouthClosed.setEnabled(!openMouth);

    this.root.position.set(this.x, this.y, this.z);
    this.root.rotation.y = this.yaw;
  }
}
