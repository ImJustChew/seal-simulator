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

export type CatVariant = 'calico' | 'tuxedo' | 'tabby' | 'white';

const CAT_PALETTES: Record<CatVariant, { base: string; patchA: string; patchB: string; sweater: string; scarf: string; glasses: boolean }> = {
  calico: { base: '#fff8ee', patchA: '#e69553', patchB: '#3f3835', sweater: '#5c9c95', scarf: '#f2c563', glasses: true },
  tuxedo: { base: '#36353d', patchA: '#fffaf2', patchB: '#26252c', sweater: '#c95f56', scarf: '#fff3dd', glasses: false },
  tabby: { base: '#e8b77e', patchA: '#c4864b', patchB: '#fff6e8', sweater: '#7ca688', scarf: '#fff5e4', glasses: false },
  white: { base: '#fcf9f5', patchA: '#f5e5d8', patchB: '#fffefc', sweater: '#b6a4cc', scarf: '#ffe4a1', glasses: false },
};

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
    this.bodyPivot.position.y = 0.2;

    const makeMat = (hex: string, spec = 0.08) => {
      const m = new StandardMaterial(`cat_${variant}_${hex}_${Math.random()}`, scene);
      m.diffuseColor = Color3.FromHexString(hex);
      m.specularColor = new Color3(spec, spec, spec);
      return m;
    };

    const bodyMat = makeMat(cfg.base);
    const patchAMat = makeMat(cfg.patchA);
    const patchBMat = makeMat(cfg.patchB);
    const sweaterMat = makeMat(cfg.sweater);
    const scarfMat = makeMat(cfg.scarf);
    const earInnerMat = makeMat('#f7b2b5');
    const eyeMat = makeMat('#141116', 0.9);
    const goldMat = makeMat('#e0b14b', 0.6);
    const hlMat = new StandardMaterial(`cat_hl_${Math.random()}`, scene);
    hlMat.emissiveColor = Color3.White();
    hlMat.disableLighting = true;

    const cast = (m: Mesh) => {
      m.receiveShadows = true;
      shadowGen?.addShadowCaster(m);
      return m;
    };

    // Sculpted pear-shaped sweater body via CreateLathe!
    const lathePts = [
      new Vector3(0.001, 0, 0),
      new Vector3(0.24, 0.05, 0),
      new Vector3(0.28, 0.18, 0),
      new Vector3(0.24, 0.36, 0),
      new Vector3(0.18, 0.48, 0),
      new Vector3(0.001, 0.56, 0),
    ];
    const torso = cast(MeshBuilder.CreateLathe('cat_torso', { shape: lathePts, tessellation: 22 }, scene));
    torso.material = sweaterMat;
    torso.parent = this.bodyPivot;

    const collar = MeshBuilder.CreateTorus('cat_scarf', { diameter: 0.36, thickness: 0.09, tessellation: 20 }, scene);
    collar.position.y = 0.5;
    collar.material = scarfMat;
    collar.parent = this.bodyPivot;

    for (const side of [-1, 1]) {
      const arm = cast(MeshBuilder.CreateCapsule(`cat_arm_${side}`, { radius: 0.06, height: 0.24 }, scene));
      arm.position.set(side * 0.26, 0.3, 0.04);
      arm.rotation.z = side * 0.3;
      arm.material = bodyMat;
      arm.parent = this.bodyPivot;
      this.arms.push({ mesh: arm, side });

      const foot = cast(MeshBuilder.CreateSphere(`cat_foot_${side}`, { diameter: 0.16 }, scene));
      foot.scaling.set(0.88, 0.65, 1.35);
      foot.position.set(side * 0.12, -0.14, 0.04);
      foot.material = side < 0 ? bodyMat : patchAMat;
      foot.parent = this.bodyPivot;
      this.feet.push({ mesh: foot, side });
    }

    // Swishing curved plush cat tail!
    this.tailPivot = new TransformNode('cat_tail', scene);
    this.tailPivot.parent = this.bodyPivot;
    this.tailPivot.position.set(0, 0.14, -0.24);
    const tail = cast(
      MeshBuilder.CreateTube(
        'cat_tail_tube',
        {
          path: [
            new Vector3(0, 0, 0),
            new Vector3(0, 0.16, -0.2),
            new Vector3(0, 0.38, -0.24),
            new Vector3(0, 0.5, -0.12),
          ],
          radius: 0.048,
          tessellation: 10,
        },
        scene
      )
    );
    tail.material = variant === 'calico' ? patchBMat : bodyMat;
    tail.parent = this.tailPivot;

    // Adorable chibi cat head
    this.headPivot = new TransformNode('cat_head_piv', scene);
    this.headPivot.parent = this.bodyPivot;
    this.headPivot.position.set(0, 0.74, 0.02);

    const head = cast(MeshBuilder.CreateSphere('cat_head', { diameter: 0.58, segments: 22 }, scene));
    head.scaling.set(1.12, 0.94, 0.96);
    head.material = bodyMat;
    head.parent = this.headPivot;

    if (variant === 'calico') {
      const p1 = MeshBuilder.CreateSphere('cat_p1', { diameter: 0.28 }, scene);
      p1.position.set(0.16, 0.12, 0.06);
      p1.scaling.set(1, 0.78, 0.75);
      p1.material = patchAMat;
      p1.parent = this.headPivot;

      const p2 = MeshBuilder.CreateSphere('cat_p2', { diameter: 0.25 }, scene);
      p2.position.set(-0.17, 0.11, -0.02);
      p2.scaling.set(0.95, 0.78, 0.75);
      p2.material = patchBMat;
      p2.parent = this.headPivot;
    }

    for (const side of [-1, 1]) {
      const ear = cast(MeshBuilder.CreateCylinder(`cat_ear_${side}`, { diameterTop: 0.03, diameterBottom: 0.18, height: 0.22, tessellation: 6 }, scene));
      ear.position.set(side * 0.17, 0.26, 0);
      ear.rotation.z = side * -0.26;
      ear.material = variant === 'calico' ? (side > 0 ? patchAMat : patchBMat) : bodyMat;
      ear.parent = this.headPivot;

      const inner = MeshBuilder.CreateCylinder(`cat_ei_${side}`, { diameterTop: 0.02, diameterBottom: 0.1, height: 0.14, tessellation: 6 }, scene);
      inner.position.set(side * 0.168, 0.25, 0.04);
      inner.rotation.z = side * -0.26;
      inner.material = earInnerMat;
      inner.parent = this.headPivot;

      const eye = MeshBuilder.CreateSphere(`cat_eye_${side}`, { diameter: 0.1, segments: 12 }, scene);
      eye.position.set(side * 0.115, 0.032, 0.235);
      eye.material = eyeMat;
      eye.parent = this.headPivot;

      const hl = MeshBuilder.CreateSphere(`cat_ehl_${side}`, { diameter: 0.034, segments: 8 }, scene);
      hl.position.set(side * 0.115 - 0.015, 0.048, 0.278);
      hl.material = hlMat;
      hl.parent = this.headPivot;

      if (cfg.glasses) {
        const frame = MeshBuilder.CreateTorus(`cat_gl_${side}`, { diameter: 0.15, thickness: 0.022, tessellation: 18 }, scene);
        frame.rotation.x = Math.PI / 2;
        frame.position.set(side * 0.115, 0.032, 0.285);
        frame.material = goldMat;
        frame.parent = this.headPivot;
      }
    }

    if (cfg.glasses) {
      const br = MeshBuilder.CreateBox('cat_gl_br', { width: 0.09, height: 0.016, depth: 0.014 }, scene);
      br.position.set(0, 0.036, 0.288);
      br.material = goldMat;
      br.parent = this.headPivot;
    }

    const nose = MeshBuilder.CreateSphere('cat_nose', { diameter: 0.052, segments: 8 }, scene);
    nose.scaling.set(1.2, 0.8, 0.7);
    nose.position.set(0, -0.02, 0.278);
    nose.material = earInnerMat;
    nose.parent = this.headPivot;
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
      this.bodyPivot.position.y = 0.2 + Math.abs(Math.sin(this.walkPhase)) * 0.08 + hop;
      this.feet.forEach((f) => {
        const s = Math.sin(this.walkPhase + (f.side > 0 ? 0 : Math.PI));
        f.mesh.position.z = 0.04 + s * 0.1;
        f.mesh.position.y = -0.14 + Math.max(0, s) * 0.06;
      });
      this.arms.forEach((a) => {
        a.mesh.rotation.x = Math.sin(this.walkPhase + (a.side > 0 ? Math.PI : 0)) * 0.5;
      });
    } else {
      this.bodyPivot.position.y = 0.2 + Math.sin(time * 2.5 + this.walkPhase) * 0.015 + hop;
      this.feet.forEach((f) => {
        f.mesh.position.z = 0.04;
        f.mesh.position.y = -0.14;
      });
      this.arms.forEach((a) => {
        a.mesh.rotation.z = this.celebrateTimer > 0 ? a.side * (2.3 + Math.sin(time * 18) * 0.25) : a.side * 0.3;
        a.mesh.rotation.x = 0;
      });
    }

    this.tailPivot.rotation.y = Math.sin(time * (this.celebrateTimer > 0 ? 12 : 3.2) + this.walkPhase) * 0.4;
    this.headPivot.rotation.z = Math.sin(time * 1.9 + this.walkPhase) * 0.06;

    this.root.position.set(this.x, this.y, this.z);
    this.root.rotation.y = this.yaw;
  }
}
