import {
  Color3,
  DynamicTexture,
  FresnelParameters,
  Mesh,
  MeshBuilder,
  Scene,
  ShadowGenerator,
  StandardMaterial,
  TransformNode,
  Vector3,
} from '@babylonjs/core';
import { getKnitSweaterTex } from '../world/textures.ts';

export type CatVariant = 'calico' | 'tuxedo' | 'tabby' | 'white';

const CAT_PALETTES: Record<
  CatVariant,
  { base: string; patchA: string; patchB: string; sweater: string; scarf: string; glasses: boolean }
> = {
  calico: { base: '#fff9f0', patchA: '#e5924f', patchB: '#443b37', sweater: '#4f968e', scarf: '#f4c65d', glasses: true },
  tuxedo: { base: '#38363f', patchA: '#fffaf2', patchB: '#26242c', sweater: '#c95c53', scarf: '#fff3dd', glasses: false },
  tabby: { base: '#e8b67b', patchA: '#c28144', patchB: '#fff6e8', sweater: '#6f9e7d', scarf: '#fff5e4', glasses: false },
  white: { base: '#fdfaf6', patchA: '#f5e4d6', patchB: '#fffefc', sweater: '#a997c4', scarf: '#ffe39c', glasses: false },
};

/**
 * Generates a crisp 512x512 painted head fur texture (seamless calico patches, tabby stripes,
 * tuxedo mask, soft rosy cheeks) so ZERO lumpy patch spheres ever clip out of the head!
 */
function makeCatHeadTexture(scene: Scene, variant: CatVariant): DynamicTexture {
  const cfg = CAT_PALETTES[variant];
  const tex = new DynamicTexture(`cat_head_tex_${variant}_${Math.random()}`, 512, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;

  ctx.fillStyle = cfg.base;
  ctx.fillRect(0, 0, 512, 512);

  if (variant === 'calico') {
    // Organic ginger-orange patch over right ear/forehead (invertY=true => small y = TOP of head!)
    // Wait: Babylon sphere V=0 is south pole (y=512), V=1 is north pole (y=0), so y=90..210 is UPPER CROWN!
    // In v2, patches appeared on chin because sphere UV wraps v=0 at TOP in Babylon CreateSphere!
    // Putting crown patches at y=330..450 puts them cleanly on the TOP ears/forehead!
    ctx.fillStyle = cfg.patchA;
    ctx.beginPath();
    ctx.ellipse(150, 388, 102, 82, 0.25, 0, Math.PI * 2);
    ctx.fill();

    // Espresso charcoal calico patch over left crown/ear
    ctx.fillStyle = cfg.patchB;
    ctx.beginPath();
    ctx.ellipse(362, 388, 96, 76, -0.25, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 'tuxedo') {
    // White lower muzzle & chin mask
    ctx.fillStyle = cfg.patchA;
    ctx.beginPath();
    ctx.ellipse(256, 190, 120, 90, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (variant === 'tabby') {
    // Cute caramel tabby forehead stripes & lighter muzzle
    ctx.fillStyle = cfg.patchB;
    ctx.beginPath();
    ctx.ellipse(256, 195, 95, 70, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cfg.patchA;
    for (const sx of [-28, 0, 28]) {
      ctx.beginPath();
      ctx.roundRect(256 + sx - 7, 345, 14, 54, 7);
      ctx.fill();
    }
  }

  // Soft airbrushed rosy cheeks beside nose
  const drawBlush = (cx: number, cy: number) => {
    const grad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 34);
    grad.addColorStop(0, 'rgba(246, 142, 152, 0.52)');
    grad.addColorStop(1, 'rgba(246, 142, 152, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, 34, 0, Math.PI * 2);
    ctx.fill();
  };
  drawBlush(188, 226);
  drawBlush(324, 226);

  tex.update(true);
  return tex;
}

/**
 * Playable Split-Screen P2 & NPC Chibi Storybook Cat ("Button" the Bespectacled Calico,
 * Tuxedo Tailor, Miso the Tabby Baker, Juniper the White Florist)!
 */
export class CatEntity {
  public readonly root: TransformNode;
  public readonly bodyPivot: TransformNode;
  public readonly headPivot: TransformNode;
  public readonly tailPivot: TransformNode;

  public x = -2;
  public y = 2.8;
  public z = -6;
  public vx = 0;
  public vy = 0;
  public vz = 0;
  public yaw = 0;
  public grounded = true;

  private walkPhase = Math.random() * 6;
  private celebrateTimer = 0;
  private readonly feet: { mesh: Mesh; side: number }[] = [];
  private readonly arms: { mesh: Mesh; side: number }[] = [];

  constructor(scene: Scene, variant: CatVariant = 'calico', shadowGen?: ShadowGenerator) {
    const cfg = CAT_PALETTES[variant];
    this.root = new TransformNode(`cat_${variant}_root`, scene);
    this.bodyPivot = new TransformNode(`cat_${variant}_body`, scene);
    this.bodyPivot.parent = this.root;
    this.bodyPivot.position.y = 0.22;

    const makePlushMat = (hex: string, spec = 0.06) => {
      const m = new StandardMaterial(`cat_${variant}_${hex}_${Math.random()}`, scene);
      m.diffuseColor = Color3.FromHexString(hex);
      m.specularColor = new Color3(spec, spec, spec);
      m.emissiveColor = new Color3(0.05, 0.045, 0.04);
      m.emissiveFresnelParameters = new FresnelParameters();
      m.emissiveFresnelParameters.bias = 0.55;
      m.emissiveFresnelParameters.power = 2.5;
      m.emissiveFresnelParameters.leftColor = new Color3(0.14, 0.13, 0.12);
      m.emissiveFresnelParameters.rightColor = Color3.Black();
      return m;
    };

    const bodyMat = makePlushMat(cfg.base);
    const patchAMat = makePlushMat(cfg.patchA);
    const patchBMat = makePlushMat(cfg.patchB);

    const headMat = new StandardMaterial(`cat_head_m_${variant}_${Math.random()}`, scene);
    headMat.diffuseTexture = makeCatHeadTexture(scene, variant);
    headMat.specularColor = new Color3(0.05, 0.05, 0.05);
    headMat.emissiveColor = new Color3(0.05, 0.045, 0.04);

    const sweaterMat = new StandardMaterial(`cat_sw_${variant}_${Math.random()}`, scene);
    sweaterMat.diffuseTexture = getKnitSweaterTex(scene, cfg.sweater);
    sweaterMat.specularColor = new Color3(0.05, 0.05, 0.05);

    const scarfMat = makePlushMat(cfg.scarf);
    const earInnerMat = makePlushMat('#f7b5bc');
    const eyeMat = makePlushMat('#141117', 0.95);
    eyeMat.specularPower = 96;
    const inkMat = makePlushMat('#2f2524', 0.02);
    const goldMat = makePlushMat('#e5b84b', 0.65);
    const hlMat = new StandardMaterial(`cat_hl_${Math.random()}`, scene);
    hlMat.emissiveColor = Color3.White();
    hlMat.disableLighting = true;

    const cast = (m: Mesh) => {
      m.receiveShadows = true;
      shadowGen?.addShadowCaster(m);
      return m;
    };

    // 1. Cozy Ribbed-Knit Pear Torso via CreateLathe!
    const lathePts = [
      new Vector3(0.001, 0, 0),
      new Vector3(0.24, 0.04, 0),
      new Vector3(0.29, 0.16, 0),
      new Vector3(0.26, 0.34, 0),
      new Vector3(0.19, 0.48, 0),
      new Vector3(0.001, 0.56, 0),
    ];
    const torso = cast(MeshBuilder.CreateLathe('cat_torso', { shape: lathePts, tessellation: 28 }, scene));
    torso.material = sweaterMat;
    torso.parent = this.bodyPivot;

    // Fluffy knitted neck scarf + dangling scarf tail!
    const collar = MeshBuilder.CreateTorus('cat_scarf', { diameter: 0.37, thickness: 0.1, tessellation: 24 }, scene);
    collar.position.y = 0.5;
    collar.material = scarfMat;
    collar.parent = this.bodyPivot;

    const scarfTail = MeshBuilder.CreateBox('cat_scarf_t', { width: 0.11, height: 0.22, depth: 0.06 }, scene);
    scarfTail.position.set(0.11, 0.38, 0.21);
    scarfTail.rotation.z = 0.15;
    scarfTail.rotation.x = -0.18;
    scarfTail.material = scarfMat;
    scarfTail.parent = this.bodyPivot;

    // Chubby little paws & boots
    for (const side of [-1, 1]) {
      const arm = cast(MeshBuilder.CreateCapsule(`cat_arm_${side}`, { radius: 0.062, height: 0.25 }, scene));
      arm.position.set(side * 0.27, 0.3, 0.05);
      arm.rotation.z = side * 0.32;
      arm.material = side > 0 && variant === 'calico' ? patchAMat : bodyMat;
      arm.parent = this.bodyPivot;
      this.arms.push({ mesh: arm, side });

      const foot = cast(MeshBuilder.CreateSphere(`cat_foot_${side}`, { diameter: 0.165, segments: 14 }, scene));
      foot.scaling.set(0.92, 0.65, 1.32);
      foot.position.set(side * 0.125, -0.14, 0.04);
      foot.material = side < 0 ? bodyMat : patchAMat;
      foot.parent = this.bodyPivot;
      this.feet.push({ mesh: foot, side });
    }

    // 2. Smooth Curving Plush Cat Tail with Rounded Fluffy Tip!
    this.tailPivot = new TransformNode('cat_tail', scene);
    this.tailPivot.parent = this.bodyPivot;
    this.tailPivot.position.set(0, 0.15, -0.24);
    const tailPath = [
      new Vector3(0, 0, 0),
      new Vector3(0, 0.1, -0.16),
      new Vector3(0, 0.26, -0.24),
      new Vector3(0, 0.42, -0.22),
      new Vector3(0, 0.52, -0.12),
    ];
    const tail = cast(
      MeshBuilder.CreateTube(
        'cat_tail_tube',
        { path: tailPath, radius: 0.05, tessellation: 14, cap: Mesh.CAP_ALL },
        scene
      )
    );
    tail.material = variant === 'calico' ? patchBMat : bodyMat;
    tail.parent = this.tailPivot;

    const tailTip = MeshBuilder.CreateSphere('cat_tail_tip', { diameter: 0.105, segments: 12 }, scene);
    tailTip.position.copyFrom(tailPath[tailPath.length - 1]);
    tailTip.material = variant === 'calico' ? patchAMat : bodyMat;
    tailTip.parent = this.tailPivot;

    // 3. Adorable Smooth Storybook Cat Head (Painted Texture = ZERO Clipping!)
    this.headPivot = new TransformNode('cat_head_piv', scene);
    this.headPivot.parent = this.bodyPivot;
    this.headPivot.position.set(0, 0.74, 0.02);

    const head = cast(MeshBuilder.CreateSphere('cat_head', { diameter: 0.6, segments: 28 }, scene));
    head.scaling.set(1.12, 0.94, 0.96);
    head.rotation.y = -Math.PI / 2; // Align texture center u=0.5 cleanly to +Z face!
    head.material = headMat;
    head.parent = this.headPivot;

    // Smooth Rounded Plush Triangular Cat Ears + Pink Inner Ears!
    for (const side of [-1, 1]) {
      const earPivot = new TransformNode(`cat_ear_piv_${side}`, scene);
      earPivot.position.set(side * 0.19, 0.23, 0.0);
      earPivot.rotation.z = side * -0.32;
      earPivot.parent = this.headPivot;

      const earOuter = cast(
        MeshBuilder.CreateCylinder(
          `cat_ear_${side}`,
          { diameterTop: 0.045, diameterBottom: 0.22, height: 0.24, tessellation: 16 },
          scene
        )
      );
      earOuter.scaling.set(1.0, 1.0, 0.58);
      earOuter.position.y = 0.08;
      earOuter.material = variant === 'calico' ? (side > 0 ? patchAMat : patchBMat) : bodyMat;
      earOuter.parent = earPivot;

      const earTip = MeshBuilder.CreateSphere(`cat_etip_${side}`, { diameter: 0.055, segments: 10 }, scene);
      earTip.position.y = 0.19;
      earTip.material = earOuter.material;
      earTip.parent = earPivot;

      const inner = MeshBuilder.CreateCylinder(
        `cat_ei_${side}`,
        { diameterTop: 0.025, diameterBottom: 0.125, height: 0.15, tessellation: 14 },
        scene
      );
      inner.scaling.set(1.0, 1.0, 0.45);
      inner.position.set(0, 0.07, 0.042);
      inner.material = earInnerMat;
      inner.parent = earPivot;

      // Big Glossy Expressive Eyes + Twin Catchlights positioned cleanly ON front face!
      const eye = MeshBuilder.CreateSphere(`cat_eye_${side}`, { diameter: 0.112, segments: 16 }, scene);
      eye.scaling.set(0.95, 1.08, 0.72);
      eye.position.set(side * 0.12, 0.032, 0.268);
      eye.material = eyeMat;
      eye.parent = this.headPivot;

      const hl1 = MeshBuilder.CreateSphere(`cat_ehl1_${side}`, { diameter: 0.038, segments: 8 }, scene);
      hl1.position.set(side * 0.12 - 0.018, 0.052, 0.306);
      hl1.material = hlMat;
      hl1.parent = this.headPivot;

      const hl2 = MeshBuilder.CreateSphere(`cat_ehl2_${side}`, { diameter: 0.017, segments: 6 }, scene);
      hl2.position.set(side * 0.12 + 0.018, 0.014, 0.305);
      hl2.material = hlMat;
      hl2.parent = this.headPivot;

      // Delicate Curved Cat Whiskers
      for (const w of [-1, 1]) {
        const whisk = MeshBuilder.CreateTube(
          `cat_wh_${side}_${w}`,
          {
            path: [
              new Vector3(side * 0.18, -0.02 + w * 0.025, 0.24),
              new Vector3(side * 0.28, -0.015 + w * 0.035, 0.22),
              new Vector3(side * 0.36, -0.03 + w * 0.042, 0.18),
            ],
            radius: 0.0034,
            tessellation: 5,
          },
          scene
        );
        whisk.material = inkMat;
        whisk.parent = this.headPivot;
      }

      // Gold Round Spectacles for Button the Calico!
      if (cfg.glasses) {
        const frame = MeshBuilder.CreateTorus(`cat_gl_${side}`, { diameter: 0.168, thickness: 0.02, tessellation: 22 }, scene);
        frame.rotation.x = Math.PI / 2;
        frame.position.set(side * 0.12, 0.032, 0.322);
        frame.material = goldMat;
        frame.parent = this.headPivot;
      }
    }

    if (cfg.glasses) {
      const br = MeshBuilder.CreateCylinder('cat_gl_br', { diameter: 0.018, height: 0.085, tessellation: 8 }, scene);
      br.rotation.z = Math.PI / 2;
      br.position.set(0, 0.036, 0.324);
      br.material = goldMat;
      br.parent = this.headPivot;
    }

    // Tiny pink button nose & curved `:3` cat smile cleanly in front of muzzle!
    const nose = MeshBuilder.CreateSphere('cat_nose', { diameter: 0.06, segments: 10 }, scene);
    nose.scaling.set(1.22, 0.8, 0.68);
    nose.position.set(0, -0.024, 0.304);
    nose.material = earInnerMat;
    nose.parent = this.headPivot;

    for (const side of [-1, 1]) {
      const smile = MeshBuilder.CreateTube(
        `cat_sm_${side}`,
        {
          path: [
            new Vector3(0, -0.042, 0.305),
            new Vector3(side * 0.024, -0.062, 0.302),
            new Vector3(side * 0.052, -0.048, 0.295),
          ],
          radius: 0.006,
          tessellation: 6,
        },
        scene
      );
      smile.material = inkMat;
      smile.parent = this.headPivot;
    }
  }

  public triggerCelebrate(): void {
    this.celebrateTimer = 1.2;
  }

  public getHeadWorldPos(): Vector3 {
    return this.headPivot.getAbsolutePosition().clone();
  }

  public updateAnimation(dt: number, time: number, speed: number): void {
    if (this.celebrateTimer > 0) this.celebrateTimer = Math.max(0, this.celebrateTimer - dt);
    const hop = this.celebrateTimer > 0 ? Math.abs(Math.sin(time * 14)) * 0.36 * Math.min(1, this.celebrateTimer) : 0;

    if (speed > 0.18 && this.grounded) {
      this.walkPhase += dt * (9 + speed * 2.2);
      this.bodyPivot.position.y = 0.22 + Math.abs(Math.sin(this.walkPhase)) * 0.08 + hop;
      this.feet.forEach((f) => {
        const s = Math.sin(this.walkPhase + (f.side > 0 ? 0 : Math.PI));
        f.mesh.position.z = 0.04 + s * 0.1;
        f.mesh.position.y = -0.14 + Math.max(0, s) * 0.06;
      });
      this.arms.forEach((a) => {
        a.mesh.rotation.x = Math.sin(this.walkPhase + (a.side > 0 ? Math.PI : 0)) * 0.5;
      });
    } else {
      this.bodyPivot.position.y = 0.22 + Math.sin(time * 2.5 + this.walkPhase) * 0.015 + hop;
      this.feet.forEach((f) => {
        f.mesh.position.z = 0.04;
        f.mesh.position.y = -0.14;
      });
      this.arms.forEach((a) => {
        a.mesh.rotation.z = this.celebrateTimer > 0 ? a.side * (2.3 + Math.sin(time * 18) * 0.25) : a.side * 0.32;
        a.mesh.rotation.x = 0;
      });
    }

    this.tailPivot.rotation.y = Math.sin(time * (this.celebrateTimer > 0 ? 12 : 3.2) + this.walkPhase) * 0.4;
    this.headPivot.rotation.z = Math.sin(time * 1.9 + this.walkPhase) * 0.06;

    this.root.position.set(this.x, this.y, this.z);
    this.root.rotation.y = this.yaw;
  }
}
