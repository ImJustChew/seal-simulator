import * as THREE from 'three';
import { getSoftToonGradient, makeGlossy } from './materials.js';
import { buildNoseCargoMesh, buildOutfitMesh } from './outfits.js';

export const SEAL_COATS = [
  {
    id: 'harp',
    name: 'Baby Harp',
    bodyHex: '#fbf8f3',
    backTint: '#f2ece4',
    bellyHex: '#fffefb',
    spotHex: null,
    ringHex: null,
    blush: 0xf6a3a0,
    nose: 0x2c2426,
  },
  {
    id: 'harbor',
    name: 'Spotted Harbor',
    bodyHex: '#e6e5e4',
    backTint: '#cfd1d4',
    bellyHex: '#faf8f4',
    spotHex: '#63646b',
    ringHex: '#92959d',
    blush: 0xf4a1a0,
    nose: 0x262328,
  },
  {
    id: 'mochi',
    name: 'Mochi Milk Tea',
    bodyHex: '#f1e1cb',
    backTint: '#e2cba9',
    bellyHex: '#fff9ef',
    spotHex: '#b2855e',
    ringHex: '#cca580',
    blush: 0xf09686,
    nose: 0x3b2a22,
  },
  {
    id: 'berry',
    name: 'Sakura Mochi',
    bodyHex: '#fceef2',
    backTint: '#f5dce5',
    bellyHex: '#fffbfd',
    spotHex: '#c29eb8',
    ringHex: '#d9bdd1',
    blush: 0xf589a6,
    nose: 0x3d2a37,
  },
];

const BARK_WORDS = ['ARF!', 'BWAH!', 'FIBSH!', 'EGG!', 'MWAH!', 'OUA!', 'BARK!', 'HONK?'];

function damp(current, target, lambda, dt) {
  return THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt));
}

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Evaluates a smooth Catmull-Rom-like silhouette profile for our continuous baby seal body.
 * u = 0 -> tail base (z = -0.78), u = 1 -> front snout dome (z = +0.76).
 */
const PROFILE_POINTS = [
  // [u,    z,      rx,    ry,    yCenter]
  [0.0,   -0.78,  0.001, 0.001, -0.05], // closed rounded tail tip
  [0.06,  -0.70,  0.145, 0.115, -0.04], // tail base
  [0.16,  -0.55,  0.275, 0.225, -0.02], // tapered rear haunch
  [0.30,  -0.33,  0.425, 0.335,  0.00], // back belly swell
  [0.45,  -0.10,  0.475, 0.365,  0.01], // peak chubby mochi tummy!
  [0.60,   0.13,  0.425, 0.345,  0.04], // plush chest
  [0.73,   0.33,  0.340, 0.300,  0.11], // soft baby neck crease
  [0.84,   0.50,  0.352, 0.312,  0.18], // chubby round head & cheeks!
  [0.93,   0.64,  0.265, 0.235,  0.17], // soft forehead/snout taper
  [0.98,   0.72,  0.135, 0.118,  0.14], // snout dome
  [1.0,    0.76,  0.001, 0.001,  0.13], // snout tip
];

function sampleProfile(u) {
  const pts = PROFILE_POINTS;
  if (u <= 0) return { z: pts[0][1], rx: pts[0][2], ry: pts[0][3], yc: pts[0][4] };
  if (u >= 1) {
    const last = pts[pts.length - 1];
    return { z: last[1], rx: last[2], ry: last[3], yc: last[4] };
  }
  let idx = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    if (u >= pts[i][0] && u <= pts[i + 1][0]) {
      idx = i;
      break;
    }
  }
  const p0 = pts[Math.max(0, idx - 1)];
  const p1 = pts[idx];
  const p2 = pts[idx + 1];
  const p3 = pts[Math.min(pts.length - 1, idx + 2)];
  const localT = (u - p1[0]) / Math.max(0.0001, p2[0] - p1[0]);

  // Centripetal-ish smooth Catmull-Rom interpolation
  const t2 = localT * localT;
  const t3 = t2 * localT;
  const cr = (v0, v1, v2, v3) =>
    0.5 *
    (2 * v1 +
      (-v0 + v2) * localT +
      (2 * v0 - 5 * v1 + 4 * v2 - v3) * t2 +
      (-v0 + 3 * v1 - 3 * v2 + v3) * t3);

  return {
    z: cr(p0[1], p1[1], p2[1], p3[1]),
    rx: Math.max(0.001, cr(p0[2], p1[2], p2[2], p3[2])),
    ry: Math.max(0.001, cr(p0[3], p1[3], p2[3], p3[3])),
    yc: cr(p0[4], p1[4], p2[4], p3[4]),
  };
}

/**
 * Generates a single seamless, high-res sculpted seal body BufferGeometry
 * complete with smooth UVs and 5-bone skeletal skinning weights!
 */
function buildSculptedSealBodyGeometry() {
  const rings = 48;
  const radial = 44;

  const positions = [];
  const uvs = [];
  const skinIndices = [];
  const skinWeights = [];
  const indices = [];

  // Spine bone rest Z positions (matching Skeleton created below)
  // Bone 0: belly (-0.08), Bone 1: chest (+0.22), Bone 2: head (+0.48),
  // Bone 3: hip (-0.42), Bone 4: tail (-0.70)
  const boneZ = [
    { idx: 4, z: -0.70 },
    { idx: 3, z: -0.42 },
    { idx: 0, z: -0.08 },
    { idx: 1, z: 0.22 },
    { idx: 2, z: 0.48 },
  ];

  function computeSpineWeights(z) {
    // Smooth Gaussian-blended weights along the 5 spine bones, pick top 4
    const sigma = 0.22;
    const raw = boneZ.map((b) => {
      const dz = z - b.z;
      return { idx: b.idx, w: Math.exp(-(dz * dz) / (2 * sigma * sigma)) };
    });
    // Clamp extremes firmly to head or tail so face/tail stay solid!
    if (z > 0.46) {
      raw.forEach((r) => {
        if (r.idx === 2) r.w *= 3.5;
      });
    } else if (z < -0.62) {
      raw.forEach((r) => {
        if (r.idx === 4) r.w *= 2.5;
      });
    }
    raw.sort((a, b) => b.w - a.w);
    const top4 = raw.slice(0, 4);
    const sum = top4.reduce((acc, r) => acc + r.w, 0) || 1;
    return {
      idx: top4.map((r) => r.idx),
      w: top4.map((r) => r.w / sum),
    };
  }

  for (let i = 0; i <= rings; i++) {
    const u = i / rings;
    const prof = sampleProfile(u);

    // Subtle belly resting flatten + adorable baby cheek fullness!
    const bellyZone = smoothstep(0.14, 0.34, u) * (1 - smoothstep(0.58, 0.75, u));
    const cheekZone = smoothstep(0.76, 0.85, u) * (1 - smoothstep(0.89, 0.96, u));

    const bw = computeSpineWeights(prof.z);

    for (let j = 0; j <= radial; j++) {
      const v = j / radial;
      const theta = v * Math.PI * 2;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      let rx = prof.rx;
      let ry = prof.ry;

      // Adorable chubby lower cheeks on the head!
      if (cheekZone > 0.001) {
        const lowerCheek = Math.exp(-Math.pow((sinT + 0.22) / 0.55, 2));
        rx *= 1 + cheekZone * 0.095 * lowerCheek;
      }

      let x = cosT * rx;
      let y = prof.yc + sinT * ry;
      const z = prof.z;

      // Gently flatten underside of plush belly so seal rests like a mochi loaf
      if (sinT < 0 && bellyZone > 0.001) {
        y += Math.pow(-sinT, 1.8) * 0.068 * bellyZone;
      }

      positions.push(x, y, z);
      // UV: u_tex = radial angle (0.25 = top back, 0.75 = belly underside), v_tex = spine u
      uvs.push(v, u);

      skinIndices.push(bw.idx[0], bw.idx[1], bw.idx[2], bw.idx[3]);
      skinWeights.push(bw.w[0], bw.w[1], bw.w[2], bw.w[3]);
    }
  }

  const stride = radial + 1;
  for (let i = 0; i < rings; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * stride + j;
      const b = i * stride + (j + 1);
      const c = (i + 1) * stride + (j + 1);
      const d = (i + 1) * stride + j;
      // Outward-facing winding (T_theta x T_u)
      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  geom.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates an organic sculpted front flipper geometry (curved swept paddle
 * with delicate scalloped toe lobes, zero primitive seams!).
 */
function buildSculptedFlipperGeometry(side) {
  const segLen = 16;
  const segRad = 18;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segLen; i++) {
    const t = i / segLen; // 0 = shoulder root, 1 = flipper tip
    const len = 0.44;
    const xPos = side * (t * len);
    // Gentle graceful backward sweep and slight downward cup
    const zSweep = -Math.pow(t, 1.45) * 0.14;
    const yArch = Math.sin(t * Math.PI) * 0.025 - Math.pow(t, 2) * 0.03;

    // Tapered organic teardrop width & flat paddle thickness
    const widthProfile = Math.sin(Math.pow(t, 0.72) * Math.PI) * 0.155 + (1 - t) * 0.045;
    const thickProfile = Math.sin(Math.pow(t, 0.65) * Math.PI) * 0.048 + (1 - t) * 0.028;

    for (let j = 0; j <= segRad; j++) {
      const v = j / segRad;
      const ang = v * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);

      // Subtle scalloped toe-tip ripple near the tip (t > 0.72)
      let toeBump = 0;
      if (t > 0.72) {
        const tipAmt = (t - 0.72) / 0.28;
        toeBump = Math.sin(cosA * Math.PI * 3.5) * 0.014 * tipAmt;
      }

      const px = xPos + side * toeBump;
      const py = yArch + sinA * thickProfile;
      const pz = zSweep + cosA * widthProfile;

      positions.push(px, py, pz);
      uvs.push(v, t);
    }
  }

  const stride = segRad + 1;
  for (let i = 0; i < segLen; i++) {
    for (let j = 0; j < segRad; j++) {
      const a = i * stride + j;
      const b = i * stride + (j + 1);
      const c = (i + 1) * stride + (j + 1);
      const d = (i + 1) * stride + j;
      if (side > 0) {
        indices.push(a, d, b);
        indices.push(b, d, c);
      } else {
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a delicate fan-shaped scalloped hind tail fluke!
 */
function buildSculptedFlukeGeometry(side) {
  const segLen = 14;
  const segRad = 16;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= segLen; i++) {
    const t = i / segLen; // 0 = base, 1 = fan tip
    const zPos = -t * 0.36;
    const xFlare = side * (0.04 + Math.pow(t, 1.15) * 0.14);
    const halfW = 0.04 + Math.sin(Math.pow(t, 0.78) * Math.PI) * 0.125;
    const halfH = 0.012 + Math.sin(Math.pow(t, 0.6) * Math.PI) * 0.032;

    for (let j = 0; j <= segRad; j++) {
      const v = j / segRad;
      const ang = v * Math.PI * 2;
      const cosA = Math.cos(ang);
      const sinA = Math.sin(ang);

      // Gentle ruffled webbing lobes at the trailing edge!
      const web = t > 0.65 ? Math.sin(cosA * Math.PI * 4) * 0.016 * ((t - 0.65) / 0.35) : 0;

      const px = xFlare + cosA * halfW;
      const py = sinA * halfH;
      const pz = zPos - web;

      positions.push(px, py, pz);
      uvs.push(v, t);
    }
  }

  const stride = segRad + 1;
  for (let i = 0; i < segLen; i++) {
    for (let j = 0; j < segRad; j++) {
      const a = i * stride + j;
      const b = i * stride + (j + 1);
      const c = (i + 1) * stride + (j + 1);
      const d = (i + 1) * stride + j;
      indices.push(a, d, b);
      indices.push(b, d, c);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Paints a soft, cozy, painterly 512x512 fur texture for each seal coat:
 * - Creamy velvety belly shading (seamless gradient!)
 * - Soft back shading
 * - Adorable organic fuzzy spots & subtle rings (for Spotted Harbor / Mochi / Sakura)
 */
const coatTextureCache = new Map();
function getCoatTexture(coat) {
  if (coatTextureCache.has(coat.id)) return coatTextureCache.get(coat.id);

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  // Base warm fur tone
  ctx.fillStyle = coat.bodyHex;
  ctx.fillRect(0, 0, 512, 512);

  // Remember UV layout:
  // x (0..512) = radial theta: 0.25*512=128 is TOP BACK (+Y), 0.75*512=384 is BELLY (-Y)
  // y (0..512) = canvas y is flipped relative to v_tex: canvas y=0 is head (u=1), y=512 is tail (u=0)

  // Soft back saddle shading around x = 128
  const backGrad = ctx.createRadialGradient(128, 256, 20, 128, 256, 230);
  backGrad.addColorStop(0, coat.backTint);
  backGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = backGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Creamy soft lighter underside tummy around x = 384
  const bellyGrad = ctx.createRadialGradient(384, 270, 20, 384, 270, 175);
  bellyGrad.addColorStop(0, coat.bellyHex);
  bellyGrad.addColorStop(0.75, coat.bellyHex);
  bellyGrad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = bellyGrad;
  ctx.fillRect(0, 0, 512, 512);

  // Organic painterly seal spots & soft rings on back and flanks (leaving face clean!)
  if (coat.spotHex) {
    // Deterministic cute spot pattern
    let seed = coat.id === 'harbor' ? 42 : coat.id === 'mochi' ? 109 : 77;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };

    for (let i = 0; i < 42; i++) {
      // Keep spots mostly on back & sides (x in [0..265] and [470..512]), and body y in [115..455]
      let sx = rand() * 310 - 25;
      if (sx < 0) sx += 512;
      const sy = 120 + rand() * 320;
      const rx = 10 + rand() * 19;
      const ry = 8 + rand() * 14;
      const rot = (rand() - 0.5) * 0.9;

      // Soft fuzzy outer halo ring (gives authentic plush ringed/harbor seal charm!)
      if (coat.ringHex && i % 3 === 0) {
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx * 1.25, ry * 1.25, 0, 0, Math.PI * 2);
        ctx.fillStyle = coat.ringHex;
        ctx.globalAlpha = 0.28;
        ctx.fill();
        ctx.restore();
      }

      // Soft watercolor spot core
      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = coat.spotHex;
      ctx.globalAlpha = 0.36 + rand() * 0.25;
      ctx.fill();
      ctx.restore();
    }

    // Two tiny cute speckles on top of head crown
    for (const [hx, hy, hr] of [
      [115, 76, 8],
      [148, 86, 6],
    ]) {
      ctx.beginPath();
      ctx.arc(hx, hy, hr, 0, Math.PI * 2);
      ctx.fillStyle = coat.spotHex;
      ctx.globalAlpha = 0.32;
      ctx.fill();
    }
  }

  ctx.globalAlpha = 1.0;

  // Ultra-subtle fuzzy fur micro-speckle texture (keeps it velvety, not plastic!)
  for (let i = 0; i < 650; i++) {
    const fx = Math.random() * 512;
    const fy = Math.random() * 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(130,115,105,0.04)';
    ctx.fillRect(fx, fy, 3, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  coatTextureCache.set(coat.id, tex);
  return tex;
}

/**
 * Builds our upgraded, seamless, continuous SkinnedMesh baby seal with:
 * - Organic teardrop sculpted body + 5-bone smooth skeletal skinning
 * - Painterly CanvasTexture fur coats (zero floating spot spheres!)
 * - Sculpted swept front flippers & scalloped fan hind flukes
 * - Double-layered glassy boba eyes, eyebrow whisker dots, curved TubeGeometry whiskers,
 *   sculpted heart nose, :3 cheek pillows, open mouth + cute pink tongue!
 * - 13+ silky animations including Swimming & Floating in Beach/Aquarium water!
 */
export function createSeal(scene) {
  const root = new THREE.Group();
  root.position.set(0.15, 0, 0.75);
  scene.add(root);

  // Soft contact shadow blob beneath the seal
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 64;
  shadowCanvas.height = 64;
  const sctx = shadowCanvas.getContext('2d');
  const grad = sctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0, 'rgba(65, 50, 42, 0.34)');
  grad.addColorStop(0.65, 'rgba(65, 50, 42, 0.13)');
  grad.addColorStop(1, 'rgba(65, 50, 42, 0.0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 64, 64);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);

  const groundShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.38, 1.65),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  groundShadow.rotation.x = -Math.PI / 2;
  groundShadow.position.y = 0.025;
  scene.add(groundShadow);

  // =========================================================
  // MATERIALS — Velvety Plush Storybook PBR (No Harsh Banding!)
  // =========================================================
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: getCoatTexture(SEAL_COATS[0]),
    roughness: 0.88,
    metalness: 0.0,
  });
  const limbMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(SEAL_COATS[0].bodyHex),
    roughness: 0.88,
    metalness: 0.0,
  });
  const muzzleMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(SEAL_COATS[0].bellyHex),
    roughness: 0.86,
    metalness: 0.0,
  });
  const blushMat = new THREE.MeshBasicMaterial({
    color: SEAL_COATS[0].blush,
    transparent: true,
    opacity: 0.46,
  });
  const noseMat = makeGlossy(SEAL_COATS[0].nose, { roughness: 0.1 });
  const eyeBallMat = makeGlossy(0x110f13, { roughness: 0.02, metalness: 0.12 });
  const eyeWarmRimMat = new THREE.MeshBasicMaterial({
    color: 0x574035,
    transparent: true,
    opacity: 0.48,
  });
  const highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const inkMat = new THREE.MeshBasicMaterial({ color: 0x2d2424 });
  const mouthInsideMat = new THREE.MeshStandardMaterial({
    color: 0xd96877,
    roughness: 0.72,
  });
  const tongueMat = new THREE.MeshStandardMaterial({
    color: 0xffa6b3,
    roughness: 0.55,
  });
  const whiskerMat = new THREE.MeshBasicMaterial({ color: 0x6c615b });
  const starMat = new THREE.MeshBasicMaterial({ color: 0xffe46b });

  // =========================================================
  // 1. CONTINUOUS SCULPTED SKINNED BODY + 5-BONE SPINE RIG
  // =========================================================
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.34, 0);
  root.add(bodyPivot);

  const bellyBone = new THREE.Bone();
  bellyBone.position.set(0, 0.0, -0.08);

  const chestBone = new THREE.Bone();
  chestBone.position.set(0, 0.04, 0.30);
  bellyBone.add(chestBone);

  const headBone = new THREE.Bone();
  headBone.position.set(0, 0.14, 0.26);
  chestBone.add(headBone);

  const hipBone = new THREE.Bone();
  hipBone.position.set(0, -0.02, -0.34);
  bellyBone.add(hipBone);

  const tailBone = new THREE.Bone();
  tailBone.position.set(0, -0.02, -0.28);
  hipBone.add(tailBone);

  const skeleton = new THREE.Skeleton([bellyBone, chestBone, headBone, hipBone, tailBone]);
  const bodyGeom = buildSculptedSealBodyGeometry();
  const bodySkinnedMesh = new THREE.SkinnedMesh(bodyGeom, bodyMat);
  bodySkinnedMesh.castShadow = true;
  bodySkinnedMesh.receiveShadow = true;
  bodySkinnedMesh.frustumCulled = false; // prevents culling during big jumps/flips
  bodySkinnedMesh.add(bellyBone);
  bodyPivot.add(bodySkinnedMesh);
  // Ensure bone world matrices reflect exact rest pose before binding!
  root.updateMatrixWorld(true);
  bodySkinnedMesh.bind(skeleton);

  // =========================================================
  // 2. SCULPTED SWEPT FRONT FLIPPERS (Attached to chestBone!)
  // =========================================================
  function createFlipperRig(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.33, -0.10, 0.02);
    const fMesh = new THREE.Mesh(buildSculptedFlipperGeometry(side), limbMat);
    fMesh.castShadow = true;
    fMesh.receiveShadow = true;
    pivot.add(fMesh);
    chestBone.add(pivot);
    return pivot;
  }
  const leftFlipper = createFlipperRig(1);
  const rightFlipper = createFlipperRig(-1);

  // =========================================================
  // 3. SCULPTED TWIN HIND TAIL FLUKES (Attached to tailBone!)
  // =========================================================
  function createFlukeRig(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.045, -0.01, -0.04);
    const fluke = new THREE.Mesh(buildSculptedFlukeGeometry(side), limbMat);
    fluke.castShadow = true;
    fluke.receiveShadow = true;
    pivot.add(fluke);
    tailBone.add(pivot);
    return pivot;
  }
  const leftFluke = createFlukeRig(1);
  const rightFluke = createFlukeRig(-1);

  // Tiny cute chubby central tail stub nestled between the hind flukes!
  const tailNub = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), limbMat);
  tailNub.scale.set(0.82, 0.62, 1.35);
  tailNub.position.set(0, 0.035, -0.09);
  tailBone.add(tailNub);

  // =========================================================
  // 4. HIGH-CRAFT KAWAII FACE SCULPTURE (Attached to headBone!)
  //    Note: headBone rest position is (0, +0.18, +0.48), and head center is around
  //    z = +0.50, y = +0.18, snout tip at z = +0.76 (local z = +0.28 from headBone)
  // =========================================================
  const faceGroup = new THREE.Group();
  faceGroup.position.set(0, 0.0, 0.02);
  headBone.add(faceGroup);

  // Tiny adorable recessed ear dimples on sides of head
  for (const side of [-1, 1]) {
    const earDot = new THREE.Mesh(new THREE.SphereGeometry(0.018, 8, 8), noseMat);
    earDot.scale.set(0.45, 1.0, 1.0);
    earDot.position.set(side * 0.342, 0.03, -0.06);
    faceGroup.add(earDot);
  }

  // Twin plush `:3` whisker cheek pillows seamlessly nestled onto the snout!
  const muzzleGroup = new THREE.Group();
  muzzleGroup.position.set(0, -0.048, 0.198);
  faceGroup.add(muzzleGroup);

  for (const side of [-1, 1]) {
    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.092, 18, 14), muzzleMat);
    pad.scale.set(1.08, 0.8, 0.72);
    pad.position.set(side * 0.066, 0, 0.01);
    pad.castShadow = true;
    muzzleGroup.add(pad);

    // Tiny adorable whisker freckle dots on each cheek pad!
    for (let d = 0; d < 3; d++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), whiskerMat);
      dot.position.set(side * (0.064 + d * 0.02), -0.006 + (d % 2) * 0.014, 0.07 - d * 0.007);
      muzzleGroup.add(dot);
    }
  }

  // Soft cute chin puff under the `:3` muzzle
  const chinPuff = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), muzzleMat);
  chinPuff.scale.set(1.15, 0.62, 0.75);
  chinPuff.position.set(0, -0.056, 0.0);
  muzzleGroup.add(chinPuff);

  // Sculpted Heart-Shaped Glossy Button Nose (with tiny cute nostrils & dewdrop shine!)
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, 0.044, 0.072);
  muzzleGroup.add(noseGroup);

  const noseMain = new THREE.Mesh(new THREE.SphereGeometry(0.044, 16, 12), noseMat);
  noseMain.scale.set(1.32, 0.84, 0.72);
  noseGroup.add(noseMain);

  const noseLower = new THREE.Mesh(new THREE.SphereGeometry(0.026, 12, 10), noseMat);
  noseLower.scale.set(1.0, 0.9, 0.75);
  noseLower.position.set(0, -0.018, 0.006);
  noseGroup.add(noseLower);

  const noseShine = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), highlightMat);
  noseShine.position.set(-0.018, 0.015, 0.029);
  noseGroup.add(noseShine);

  // Gracefully Curved Cat-Like Whiskers (TubeGeometry along CatmullRomCurve3!)
  const whiskerPivots = [];
  for (const side of [-1, 1]) {
    const wPivot = new THREE.Group();
    wPivot.position.set(side * 0.115, -0.004, 0.032);
    for (let i = 0; i < 3; i++) {
      const len = 0.135 + (i === 1 ? 0.032 : 0);
      const spreadY = (i - 1) * 0.024;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, spreadY * 0.4, 0),
        new THREE.Vector3(side * len * 0.55, spreadY + 0.008, 0.012),
        new THREE.Vector3(side * len, spreadY - 0.018, -0.022),
      ]);
      const wGeom = new THREE.TubeGeometry(curve, 8, 0.0036, 5, false);
      const wMesh = new THREE.Mesh(wGeom, whiskerMat);
      wPivot.add(wMesh);
    }
    muzzleGroup.add(wPivot);
    whiskerPivots.push({ pivot: wPivot, side });
  }

  // Cute `:3` smile crease & pop-open `:D` mouth with tiny pink tongue!
  const mouthClosed = new THREE.Group();
  mouthClosed.position.set(0, -0.036, 0.068);
  for (const side of [-1, 1]) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.0062, 8, 14, Math.PI), inkMat);
    arc.rotation.z = Math.PI;
    arc.position.set(side * 0.027, 0, 0);
    mouthClosed.add(arc);
  }
  muzzleGroup.add(mouthClosed);

  const mouthOpenGroup = new THREE.Group();
  mouthOpenGroup.position.set(0, -0.048, 0.064);
  const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.056, 14, 12), mouthInsideMat);
  mouthCavity.scale.set(1.05, 1.15, 0.5);
  mouthOpenGroup.add(mouthCavity);

  // Tiny adorable pink tongue peeking out when barking/yawning!
  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), tongueMat);
  tongue.scale.set(1.1, 0.55, 1.15);
  tongue.position.set(0, -0.034, 0.022);
  mouthOpenGroup.add(tongue);
  mouthOpenGroup.visible = false;
  muzzleGroup.add(mouthOpenGroup);

  // DOUBLE-LAYERED GLASSY BOBA EYES + EYEBROW WHISKER DOTS + EXPRESSIONS!
  const normalEyes = [];
  const blinkLids = [];
  const happyEyesGroup = new THREE.Group();
  const sleepyEyesGroup = new THREE.Group();
  const zoomEyesGroup = new THREE.Group();
  const starEyesGroup = new THREE.Group();
  faceGroup.add(happyEyesGroup, sleepyEyesGroup, zoomEyesGroup, starEyesGroup);

  for (const side of [-1, 1]) {
    const eyePos = new THREE.Vector3(side * 0.158, 0.052, 0.186);

    // Iconic tiny baby seal eyebrow whisker dot right above each eye!
    const browDot = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), whiskerMat);
    browDot.scale.set(1.15, 0.72, 0.55);
    browDot.position.set(side * 0.118, 0.145, 0.175);
    browDot.rotation.z = side * -0.25;
    faceGroup.add(browDot);

    // Normal glossy boba pearl eye (slightly larger & tilted up for isometric cuteness!)
    const eyeGroup = new THREE.Group();
    eyeGroup.position.copy(eyePos);
    eyeGroup.rotation.y = side * 0.24;
    eyeGroup.rotation.x = -0.1;

    // Soft plush eye socket cushion ring so eye looks nestled into fur!
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.014, 8, 22), limbMat);
    rim.position.z = 0.008;
    eyeGroup.add(rim);

    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.073, 22, 18), eyeBallMat);
    ball.scale.set(0.98, 1.08, 0.82);
    eyeGroup.add(ball);

    // Subtle warm chocolate lower crescent glow inside the boba eye
    const warmArc = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 12, Math.PI), eyeWarmRimMat);
    warmArc.rotation.z = Math.PI;
    warmArc.position.set(0, -0.009, 0.052);
    eyeGroup.add(warmArc);

    // Crisp twin white specular catchlights (big top-left + tiny bottom-right)
    const hlBig = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 10), highlightMat);
    hlBig.position.set(-0.022, 0.028, 0.055);
    eyeGroup.add(hlBig);

    const hlSmall = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 8), highlightMat);
    hlSmall.position.set(0.023, -0.022, 0.056);
    eyeGroup.add(hlSmall);

    // Smooth curved fur eyelid for natural blinks
    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.079, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
      limbMat
    );
    lid.scale.set(1.0, 1.09, 0.9);
    lid.rotation.x = -Math.PI * 0.56;
    eyeGroup.add(lid);
    blinkLids.push(lid);

    faceGroup.add(eyeGroup);
    normalEyes.push(eyeGroup);

    // Happy `^ ^` smiling eye arc
    const happyArc = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.013, 8, 16, Math.PI), inkMat);
    happyArc.position.copy(eyePos).add(new THREE.Vector3(0, -0.01, 0.044));
    happyArc.rotation.y = side * 0.28;
    happyEyesGroup.add(happyArc);

    // Sleepy `u u` closed peaceful eye arc
    const sleepyArc = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 8, 16, Math.PI), inkMat);
    sleepyArc.position.copy(eyePos).add(new THREE.Vector3(0, 0.01, 0.044));
    sleepyArc.rotation.z = Math.PI;
    sleepyArc.rotation.y = side * 0.28;
    sleepyEyesGroup.add(sleepyArc);

    // Zoomie `> <` excited chevron eyes
    const zoomEye = new THREE.Group();
    zoomEye.position.copy(eyePos).add(new THREE.Vector3(0, 0, 0.048));
    zoomEye.rotation.y = side * 0.28;
    const zBar1 = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.055, 4, 8), inkMat);
    zBar1.rotation.z = side * 0.9;
    zBar1.position.y = 0.018;
    const zBar2 = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.055, 4, 8), inkMat);
    zBar2.rotation.z = -side * 0.9;
    zBar2.position.y = -0.018;
    zoomEye.add(zBar1, zBar2);
    zoomEyesGroup.add(zoomEye);

    // Starry `* *` golden sparkle glints
    const star = new THREE.Group();
    star.position.copy(eyePos).add(new THREE.Vector3(0, 0.005, 0.062));
    star.rotation.y = side * 0.24;
    const sBar1 = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), starMat);
    sBar1.scale.set(0.32, 1.38, 0.32);
    const sBar2 = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), starMat);
    sBar2.scale.set(1.38, 0.32, 0.32);
    star.add(sBar1, sBar2);
    starEyesGroup.add(star);
  }
  happyEyesGroup.visible = false;
  sleepyEyesGroup.visible = false;
  zoomEyesGroup.visible = false;
  starEyesGroup.visible = false;

  // Soft Rosy Blush Cheeks nestled on the sculpted chubby cheeks!
  const blushCheeks = [];
  for (const side of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.SphereGeometry(0.064, 14, 10), blushMat);
    blush.scale.set(1.28, 0.64, 0.25);
    blush.position.set(side * 0.245, -0.034, 0.155);
    blush.rotation.y = side * 0.68;
    faceGroup.add(blush);
    blushCheeks.push(blush);
  }

  // Sockets for carrying toys in mouth, nose-balancing sushi/mail, and Tailor outfits!
  const mouthSocket = new THREE.Group();
  mouthSocket.position.set(0, -0.08, 0.34);
  faceGroup.add(mouthSocket);

  const hatSocket = new THREE.Group();
  hatSocket.position.set(0, 0.285, 0.01);
  hatSocket.rotation.z = -0.07;
  faceGroup.add(hatSocket);

  const eyewearSocket = new THREE.Group();
  eyewearSocket.position.set(0, 0.052, 0.236);
  faceGroup.add(eyewearSocket);

  const noseSocket = new THREE.Group();
  noseSocket.position.set(0, 0.055, 0.32);
  faceGroup.add(noseSocket);

  const neckSocket = new THREE.Group();
  neckSocket.position.set(0, -0.02, 0.35);
  chestBone.add(neckSocket);

  const outfitHatGroup = new THREE.Group();
  hatSocket.add(outfitHatGroup);

  function setOutfits(equipped = {}) {
    outfitHatGroup.clear();
    eyewearSocket.clear();
    neckSocket.clear();
    if (equipped.hat) outfitHatGroup.add(buildOutfitMesh(equipped.hat));
    if (equipped.eyewear) eyewearSocket.add(buildOutfitMesh(equipped.eyewear));
    if (equipped.neck) neckSocket.add(buildOutfitMesh(equipped.neck));
  }

  function setNoseCargo(cargo) {
    noseSocket.clear();
    if (!cargo) return;
    noseSocket.add(buildNoseCargoMesh(cargo.kind, cargo.color));
  }

  // =========================================================
  // COAT SWITCHER
  // =========================================================
  let coatIndex = 0;
  function applyCoat(idx) {
    coatIndex = ((idx % SEAL_COATS.length) + SEAL_COATS.length) % SEAL_COATS.length;
    const c = SEAL_COATS[coatIndex];
    bodyMat.map = getCoatTexture(c);
    bodyMat.needsUpdate = true;
    limbMat.color.set(c.bodyHex);
    muzzleMat.color.set(c.bellyHex);
    blushMat.color.setHex(c.blush);
    noseMat.color.setHex(c.nose);
    return c;
  }
  applyCoat(0);

  // =========================================================
  // ANIMATION STATE & PHYSICS FIELDS
  // =========================================================
  const state = {
    x: 0.15,
    y: 0,
    z: 0.75,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: 0.35,
    targetYaw: 0.35,
    grounded: true,
    groundHeight: 0,
    onBed: false,
    inWater: false,
    waterLevel: -99,

    // 'idle' | 'gallumph' | 'slide' | 'swim' | 'bellySlap' | 'clap' | 'barrelRoll' | 'banana' | 'spin' | 'blorb' | 'boop'
    mode: 'idle',
    modeTimer: 0,
    modeDuration: 0,

    barkTimer: 0,
    idleTime: 0,
    idleFidget: null,
    idleFidgetTimer: 0,
    nextFidgetIn: 3.5,

    blinkTimer: 0,
    nextBlinkIn: 2.2,

    squash: 0,
    squashVel: 0,

    airFlip: 0,
    airFlipping: false,

    gaitPhase: 0,
    rollAngle: 0,
    rollDirX: 0,
    rollDirZ: 0,
    spinAngle: 0,

    lastSlapBeat: -1,
    lastClapBeat: -1,
    lastStepBeat: -1,
    lastZzzBeat: -1,
    lastSwimBeat: -1,

    heldProp: null,
    wornProp: null,
    lookTarget: null,
  };

  function triggerSquash(impulse) {
    state.squashVel += impulse;
  }

  function setExpression(expr) {
    const showNormal = expr === 'normal' || expr === 'star';
    normalEyes.forEach((e) => (e.visible = showNormal));
    happyEyesGroup.visible = expr === 'happy';
    sleepyEyesGroup.visible = expr === 'sleepy';
    zoomEyesGroup.visible = expr === 'zoom';
    starEyesGroup.visible = expr === 'star';
  }

  function startAction(actionName, callbacks = {}) {
    state.idleTime = 0;
    state.idleFidget = null;

    if (actionName === 'bark') {
      state.barkTimer = 0.44;
      triggerSquash(3.6);
      const word = BARK_WORDS[Math.floor(Math.random() * BARK_WORDS.length)];
      callbacks.onBark?.(word);
      return;
    }

    if (actionName === 'bellySlap') {
      state.mode = 'bellySlap';
      state.modeTimer = 0;
      state.modeDuration = 2.6;
      state.lastSlapBeat = -1;
      triggerSquash(3.0);
      return;
    }

    if (actionName === 'clap') {
      state.mode = 'clap';
      state.modeTimer = 0;
      state.modeDuration = 2.4;
      state.lastClapBeat = -1;
      triggerSquash(3.2);
      return;
    }

    if (actionName === 'barrelRoll') {
      state.mode = 'barrelRoll';
      state.modeTimer = 0;
      state.modeDuration = 1.45;
      state.rollAngle = 0;
      const sideAngle = state.yaw + Math.PI / 2;
      state.rollDirX = Math.sin(sideAngle);
      state.rollDirZ = Math.cos(sideAngle);
      triggerSquash(-2.4);
      return;
    }

    if (actionName === 'banana') {
      if (state.mode === 'banana') {
        state.mode = 'idle';
        return;
      }
      state.mode = 'banana';
      state.modeTimer = 0;
      state.modeDuration = 999;
      triggerSquash(2.4);
      return;
    }

    if (actionName === 'spin') {
      state.mode = 'spin';
      state.modeTimer = 0;
      state.modeDuration = 2.2;
      state.spinAngle = 0;
      triggerSquash(2.8);
      return;
    }

    if (actionName === 'blorb') {
      if (state.mode === 'blorb') {
        state.mode = 'idle';
        triggerSquash(3.2);
        return;
      }
      state.mode = 'blorb';
      state.modeTimer = 0;
      state.modeDuration = 999;
      state.lastZzzBeat = -1;
      triggerSquash(-3.5);
      return;
    }

    if (actionName === 'boop') {
      state.mode = 'boop';
      state.modeTimer = 0;
      state.modeDuration = 0.55;
      triggerSquash(2.8);
    }
  }

  function jump(callbacks = {}) {
    // Can jump when grounded OR leap gracefully out of water like a dolphin-seal!
    if (!state.grounded && !state.inWater) return false;
    state.idleTime = 0;
    state.idleFidget = null;
    if (
      state.mode === 'banana' ||
      state.mode === 'blorb' ||
      state.mode === 'bellySlap' ||
      state.mode === 'clap'
    ) {
      state.mode = 'idle';
    }

    const isSuper = state.onBed;
    const isWaterLeap = state.inWater && !state.grounded;
    state.vy = isSuper ? 8.1 : isWaterLeap ? 7.2 : 5.6;
    state.grounded = false;
    triggerSquash(isSuper ? 7.2 : isWaterLeap ? 6.0 : 5.0);

    if (isSuper) {
      state.airFlipping = true;
      state.airFlip = 0;
      callbacks.onBedBounce?.();
    } else if (isWaterLeap) {
      callbacks.onWaterLeap?.();
    } else {
      callbacks.onJump?.();
    }
    return true;
  }

  // Reset seal neatly when switching scenes
  function resetToSpawn(x, y, z, yaw = 0.35) {
    state.x = x;
    state.y = y;
    state.z = z;
    state.vx = 0;
    state.vy = 0;
    state.vz = 0;
    state.yaw = yaw;
    state.targetYaw = yaw;
    state.grounded = true;
    state.groundHeight = y;
    state.onBed = false;
    state.inWater = false;
    state.mode = 'idle';
    state.airFlipping = false;
    state.airFlip = 0;
    state.heldProp = null;
    state.wornProp = null;
    mouthSocket.clear();
    noseSocket.clear();
    // Preserve persistent Tailor outfits in outfitHatGroup; clear scene-local props only!
    for (let i = hatSocket.children.length - 1; i >= 0; i--) {
      if (hatSocket.children[i] !== outfitHatGroup) {
        hatSocket.remove(hatSocket.children[i]);
      }
    }
  }

  // =========================================================
  // PER-FRAME SKELETAL PROCEDURAL ANIMATION RIG
  // =========================================================
  function updateAnimation(dt, time, input, callbacks = {}) {
    const moveMag = Math.hypot(input.moveX, input.moveZ);
    const wantsMove = moveMag > 0.08;
    const wantsSlide = wantsMove && input.slide && state.grounded && !state.inWater;

    const lockMovementModes = state.mode === 'barrelRoll' || state.mode === 'spin';
    if (state.inWater && !lockMovementModes) {
      if (state.mode !== 'bellySlap' && state.mode !== 'clap' && state.mode !== 'banana' && state.mode !== 'blorb') {
        state.mode = 'swim';
      } else if (wantsMove) {
        state.mode = 'swim';
      }
    } else if (wantsMove && !lockMovementModes) {
      state.mode = wantsSlide ? 'slide' : 'gallumph';
      state.idleTime = 0;
      state.idleFidget = null;
    } else if (!wantsMove && (state.mode === 'gallumph' || state.mode === 'slide' || state.mode === 'swim')) {
      state.mode = 'idle';
    }

    if (
      state.mode === 'bellySlap' ||
      state.mode === 'clap' ||
      state.mode === 'barrelRoll' ||
      state.mode === 'spin' ||
      state.mode === 'boop'
    ) {
      state.modeTimer += dt;
      if (state.modeTimer >= state.modeDuration) {
        state.mode = state.inWater ? 'swim' : 'idle';
        state.rollAngle = 0;
        state.spinAngle = 0;
      }
    } else if (state.mode === 'banana' || state.mode === 'blorb') {
      state.modeTimer += dt;
    }

    if (state.barkTimer > 0) {
      state.barkTimer = Math.max(0, state.barkTimer - dt);
    }

    // Idle micro-behaviors
    if (state.mode === 'idle' && state.grounded && !state.inWater) {
      state.idleTime += dt;
      if (state.idleFidget) {
        state.idleFidgetTimer -= dt;
        if (state.idleFidgetTimer <= 0) {
          state.idleFidget = null;
          state.nextFidgetIn = 3.0 + Math.random() * 3.2;
        }
      } else {
        state.nextFidgetIn -= dt;
        if (state.nextFidgetIn <= 0) {
          const r = Math.random();
          if (state.idleTime > 15 && r < 0.45) {
            startAction('blorb');
          } else if (r < 0.4) {
            state.idleFidget = 'headTilt';
            state.idleFidgetTimer = 1.8;
          } else if (r < 0.72) {
            state.idleFidget = 'yawn';
            state.idleFidgetTimer = 1.4;
          } else {
            state.idleFidget = 'wiggle';
            state.idleFidgetTimer = 1.1;
          }
        }
      }
    } else {
      state.idleTime = 0;
    }

    // Natural eye blinking
    state.nextBlinkIn -= dt;
    if (state.nextBlinkIn <= 0) {
      state.blinkTimer = 0.16;
      state.nextBlinkIn = Math.random() < 0.18 ? 0.34 : 2.1 + Math.random() * 2.8;
    }
    let blinkClose = 0;
    if (state.blinkTimer > 0) {
      state.blinkTimer = Math.max(0, state.blinkTimer - dt);
      blinkClose = Math.sin((state.blinkTimer / 0.16) * Math.PI);
    }
    blinkLids.forEach((lid) => {
      lid.rotation.x = THREE.MathUtils.lerp(-Math.PI * 0.56, 0.08, blinkClose);
    });

    // Squash-and-stretch spring
    const sK = 140;
    const sDamp = 12;
    state.squashVel += (-sK * state.squash - sDamp * state.squashVel) * dt;
    state.squash += state.squashVel * dt;
    const sq = THREE.MathUtils.clamp(state.squash, -0.32, 0.35);

    if (state.airFlipping) {
      state.airFlip += dt * 7.8;
      if (state.airFlip >= Math.PI * 2 || state.grounded || state.inWater) {
        state.airFlip = 0;
        state.airFlipping = false;
      }
    }

    // Neutral bone rest poses
    let bodyY = 0.34;
    let bodyPitch = 0;
    let bodyRoll = 0;
    let bodySpinY = 0;
    let bodyScaleX = 1 - sq * 0.42;
    let bodyScaleY = 1 + sq * 0.58;
    let bodyScaleZ = 1 - sq * 0.28;

    let bellyScaleX = 1;
    let bellyScaleY = 1;

    let chestPosY = 0.04;
    let chestPosZ = 0.30;
    let chestPitch = 0;
    let chestYaw = 0;

    let headPosY = 0.14;
    let headPosZ = 0.26;
    let headPitch = 0;
    let headYaw = 0;
    let headRoll = 0;

    let lFlipX = 0;
    let lFlipY = -0.18;
    let lFlipZ = -0.22;
    let rFlipX = 0;
    let rFlipY = 0.18;
    let rFlipZ = 0.22;

    let hipPitch = 0;
    let hipYaw = 0;
    let tailPitch = 0;
    let tailYaw = 0;
    let flukeSpread = 0;

    let expr = 'normal';
    let mouthIsOpen = false;
    let blushScale = 1.0;

    // Gentle living breathing
    const breath = Math.sin(time * 2.7);
    bellyScaleX += breath * 0.025;
    bellyScaleY += breath * 0.022;

    // =========================================================
    // POSE SOLVER (Deforms the seamless SkinnedMesh!)
    // =========================================================
    if (!state.grounded && !state.inWater) {
      // AIRBORNE JUMP / WATER LEAP / SUPER BED BOUNCE!
      const rise = THREE.MathUtils.clamp(state.vy / 6, -1, 1);
      bodyPitch = -rise * 0.42 + state.airFlip;
      chestPitch = -0.22;
      hipPitch = 0.24;
      const flail = Math.sin(time * 26);
      lFlipZ = 0.32 + flail * 0.48;
      rFlipZ = -0.32 - flail * 0.48;
      lFlipY = 0.22;
      rFlipY = -0.22;
      tailPitch = -0.28 + flail * 0.18;
      if (state.airFlipping) {
        expr = 'star';
        blushScale = 1.35;
      } else if (state.vy > 1.2) {
        expr = 'happy';
      }
    } else if (state.mode === 'swim') {
      // GRACEFUL HAPPY SEAL SWIMMING & FLOATING!
      const swimSpd = Math.hypot(state.vx, state.vz);
      const activeSwim = swimSpd > 0.35;
      state.gaitPhase += dt * (activeSwim ? 9.5 : 3.4);
      const sw = state.gaitPhase;

      bodyY = 0.26 + Math.sin(time * 3.1) * 0.045;
      bodyPitch = activeSwim ? 0.08 : -0.14;
      bodyRoll = Math.sin(sw * 0.5) * (activeSwim ? 0.14 : 0.06);

      // Graceful dolphin-seal spine undulation!
      chestPitch = activeSwim ? -0.18 + Math.sin(sw) * 0.08 : -0.26;
      headPitch = activeSwim ? 0.12 : 0.2;
      hipYaw = Math.sin(sw) * (activeSwim ? 0.34 : 0.12);
      tailYaw = Math.sin(sw - 0.7) * (activeSwim ? 0.45 : 0.18);
      tailPitch = Math.cos(sw) * 0.12;

      // Paddling front flippers!
      lFlipY = -0.3 + Math.sin(sw) * (activeSwim ? 0.65 : 0.25);
      rFlipY = 0.3 - Math.sin(sw) * (activeSwim ? 0.65 : 0.25);
      lFlipZ = -0.15 + Math.cos(sw) * 0.22;
      rFlipZ = 0.15 - Math.cos(sw) * 0.22;

      expr = activeSwim ? 'happy' : 'normal';
      blushScale = 1.22;

      const swimBeat = Math.floor(sw / Math.PI);
      if (swimBeat !== state.lastSwimBeat) {
        state.lastSwimBeat = swimBeat;
        callbacks.onSwimStroke?.(activeSwim);
      }
    } else if (state.mode === 'gallumph') {
      // AUTHENTIC CHUBBY SEAL GALLUMPH!
      state.gaitPhase += dt * (8.5 + moveMag * 3.5);
      const g = state.gaitPhase;
      const bounce = Math.max(0, Math.sin(g));
      const squish = Math.max(0, -Math.sin(g));

      bodyY = 0.33 + bounce * 0.16 - squish * 0.045;
      bodyPitch = Math.cos(g) * 0.22;
      bodyRoll = Math.sin(g * 0.5) * 0.07;
      bodyScaleZ *= 1 + Math.sin(g - 0.5) * 0.12;
      bodyScaleY *= 1 + bounce * 0.11 - squish * 0.12;
      bodyScaleX *= 1 + squish * 0.11;

      chestPitch = -0.16 - Math.cos(g) * 0.2;
      headPitch = 0.12 + Math.cos(g) * 0.15;
      hipPitch = Math.cos(g) * 0.22;
      tailYaw = Math.sin(g * 0.5) * 0.22;

      lFlipY = -0.12 + Math.sin(g) * 0.52;
      rFlipY = 0.12 - Math.sin(g) * 0.52;
      lFlipZ = -0.22 + bounce * 0.3;
      rFlipZ = 0.22 - bounce * 0.3;

      const stepBeat = Math.floor(g / (Math.PI * 2));
      if (stepBeat !== state.lastStepBeat) {
        state.lastStepBeat = stepBeat;
        callbacks.onGallumphStep?.();
      }
    } else if (state.mode === 'slide') {
      // TORPEDO BELLY SLIDE / ZOOMIES!
      bodyY = 0.26;
      bodyScaleY *= 0.84;
      bodyScaleZ *= 1.15;
      bodyScaleX *= 1.05;
      bodyPitch = 0.06;
      bodyRoll = Math.sin(time * 16) * 0.055;
      chestPosY = 0.0;
      chestPitch = -0.16;
      headPitch = -0.06;

      lFlipY = -0.92;
      rFlipY = 0.92;
      lFlipZ = -0.08;
      rFlipZ = 0.08;

      tailYaw = Math.sin(time * 24) * 0.35;
      tailPitch = 0.12;
      expr = 'zoom';
      blushScale = 1.3;
    } else if (state.mode === 'bellySlap') {
      // ICONIC SEAL BELLY SLAP (*pat-pat-pat!*)
      const t = state.modeTimer;
      const beatRate = 11.5;
      const slapSin = Math.sin(t * beatRate);
      const leftHit = Math.max(0, slapSin);
      const rightHit = Math.max(0, -slapSin);

      bodyY = 0.38;
      bodyPitch = -0.38;
      chestPitch = -0.24;
      chestPosY = 0.08;
      headPitch = 0.4 + Math.sin(t * 6) * 0.07;
      headRoll = Math.sin(t * 5.7) * 0.15;

      lFlipY = 0.55 + leftHit * 0.62;
      lFlipZ = -0.42 - leftHit * 0.36;
      lFlipX = 0.25;

      rFlipY = -0.55 - rightHit * 0.62;
      rFlipZ = 0.42 + rightHit * 0.36;
      rFlipX = 0.25;

      const hitPulse = Math.pow(Math.abs(slapSin), 3);
      bellyScaleX = 1 + hitPulse * 0.12;
      bellyScaleY = 1 - hitPulse * 0.07;

      hipPitch = 0.32;
      tailYaw = Math.sin(t * 9) * 0.22;
      expr = 'happy';
      blushScale = 1.35;

      const beat = Math.floor((t * beatRate) / Math.PI);
      if (beat !== state.lastSlapBeat && beat > 0) {
        state.lastSlapBeat = beat;
        callbacks.onBellySlapBeat?.();
      }
    } else if (state.mode === 'clap') {
      // HAPPY FLIPPER CLAP & WIGGLE!
      const t = state.modeTimer;
      const rate = 10.0;
      const clapWave = Math.sin(t * rate);
      const together = Math.max(0, clapWave);

      bodyY = 0.40 + together * 0.035;
      bodyPitch = -0.45;
      chestPitch = -0.22;
      chestPosY = 0.09;
      headPitch = 0.48;
      headRoll = Math.sin(t * 5) * 0.17;

      lFlipY = 0.84 + together * 0.52;
      rFlipY = -0.84 - together * 0.52;
      lFlipZ = -0.14 + together * 0.22;
      rFlipZ = 0.14 - together * 0.22;
      lFlipX = -0.36;
      rFlipX = -0.36;

      hipPitch = 0.38;
      tailYaw = Math.sin(t * 14) * 0.38;
      expr = 'happy';
      blushScale = 1.45;

      const beat = Math.floor((t * rate) / (Math.PI * 2));
      if (beat !== state.lastClapBeat) {
        state.lastClapBeat = beat;
        callbacks.onClapBeat?.();
      }
    } else if (state.mode === 'barrelRoll') {
      // CHONKY CYLINDER BARREL ROLL!
      state.rollAngle += dt * 9.4;
      bodyY = 0.34 + Math.abs(Math.sin(state.rollAngle)) * 0.05;
      bodyRoll = -state.rollAngle;
      bodyScaleX = 0.94;
      bodyScaleY = 1.05;
      lFlipY = -0.85;
      rFlipY = 0.85;
      lFlipZ = -0.42;
      rFlipZ = 0.42;
      chestPosZ = 0.26;
      headPosZ = 0.22;
      expr = 'star';
      blushScale = 1.3;
    } else if (state.mode === 'banana') {
      // ICONIC SEAL BANANA POSE!
      const rock = Math.sin(state.modeTimer * 2.8);
      bodyY = 0.33 + Math.abs(rock) * 0.03;
      bodyPitch = rock * 0.13;
      chestPitch = -0.62;
      chestPosY = 0.10;
      headPitch = -0.08;
      headRoll = Math.sin(state.modeTimer * 1.4) * 0.08;

      hipPitch = 0.66;
      tailPitch = 0.48;
      flukeSpread = 0.26;

      lFlipZ = 0.22;
      rFlipZ = -0.22;
      lFlipY = -0.32;
      rFlipY = 0.32;

      expr = 'sleepy';
      blushScale = 1.25;
    } else if (state.mode === 'spin') {
      // BELLY BEYBLADE AIRPLANE SPIN!
      const prog = state.modeTimer / state.modeDuration;
      const speed = Math.sin(prog * Math.PI) * 19.5 + 3.0;
      state.spinAngle += dt * speed;
      bodySpinY = state.spinAngle;
      bodyY = 0.35 + Math.sin(prog * Math.PI) * 0.06;
      bodyPitch = -0.1;

      lFlipZ = 0.2;
      rFlipZ = -0.2;
      lFlipY = 0.05;
      rFlipY = -0.05;
      tailPitch = 0.26;

      expr = 'star';
      blushScale = 1.4;
    } else if (state.mode === 'blorb') {
      // NECKLESS YUKI-CHAN MOCHI BLORB NAP!
      const slowBreath = Math.sin(state.modeTimer * 1.9);
      bodyY = 0.32;
      bodyScaleX = 1.24 + slowBreath * 0.05;
      bodyScaleY = 1.07 + slowBreath * 0.04;
      bodyScaleZ = 0.78 - slowBreath * 0.02;

      chestPosZ = 0.18;
      chestPosY = 0.01;
      headPosZ = 0.14;
      headPosY = 0.08;
      headPitch = 0.1;

      lFlipY = -0.65;
      rFlipY = 0.65;
      lFlipZ = -0.45;
      rFlipZ = 0.45;

      hipPitch = 0.08;
      expr = 'sleepy';
      blushScale = 1.2;

      const zzzBeat = Math.floor(state.modeTimer / 1.35);
      if (zzzBeat !== state.lastZzzBeat) {
        state.lastZzzBeat = zzzBeat;
        callbacks.onSnore?.();
      }
    } else if (state.mode === 'boop') {
      // CUTE NOSE BOOP / NUZZLE LUNGE!
      const p = Math.sin((state.modeTimer / state.modeDuration) * Math.PI);
      chestPosZ = 0.30 + p * 0.11;
      headPosZ = 0.26 + p * 0.09;
      headPitch = -p * 0.12;
      headYaw = Math.sin(state.modeTimer * 28) * 0.16 * p;
      lFlipZ = -0.2 + p * 0.28;
      rFlipZ = 0.2 - p * 0.28;
      expr = 'happy';
      blushScale = 1.3;
    } else {
      // IDLE + LIVING MICRO-ANIMATIONS!
      tailYaw = Math.sin(time * 2.1) * 0.08;
      lFlipZ = -0.22 + Math.sin(time * 2.7) * 0.04;
      rFlipZ = 0.22 - Math.sin(time * 2.7) * 0.04;

      if (state.idleFidget === 'headTilt') {
        headRoll = 0.3;
        headPitch = -0.07;
        headYaw = 0.16;
      } else if (state.idleFidget === 'yawn') {
        const yEnv = Math.sin(((1.4 - state.idleFidgetTimer) / 1.4) * Math.PI);
        chestPitch = -0.15 * yEnv;
        headPitch = -0.3 * yEnv;
        mouthIsOpen = yEnv > 0.25;
        expr = yEnv > 0.2 ? 'sleepy' : 'normal';
      } else if (state.idleFidget === 'wiggle') {
        tailYaw = Math.sin(time * 18) * 0.35;
        lFlipZ = -0.1 + Math.sin(time * 18) * 0.24;
        rFlipZ = 0.1 - Math.sin(time * 18) * 0.24;
        expr = 'happy';
      } else if (state.lookTarget) {
        const dx = state.lookTarget.x - state.x;
        const dz = state.lookTarget.z - state.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.2 && dist < 3.4) {
          const desired = Math.atan2(dx, dz);
          let diff = desired - state.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          headYaw = THREE.MathUtils.clamp(diff * 0.5, -0.45, 0.45);
          headRoll = -headYaw * 0.16;
        }
      }
    }

    // BARK OVERLAY
    if (state.barkTimer > 0) {
      const bEnv = Math.sin((state.barkTimer / 0.44) * Math.PI);
      headPitch -= 0.4 * bEnv;
      chestPitch -= 0.14 * bEnv;
      mouthIsOpen = bEnv > 0.16;
      blushScale = Math.max(blushScale, 1.35);
      whiskerPivots.forEach(({ pivot, side }) => {
        pivot.rotation.y = side * bEnv * 0.32;
      });
    } else {
      const twitch = Math.sin(time * 7.5) * Math.max(0, Math.sin(time * 1.1));
      whiskerPivots.forEach(({ pivot, side }) => {
        pivot.rotation.y = side * twitch * 0.08;
      });
    }

    noseGroup.position.y = 0.044 + Math.sin(time * 9.5) * Math.max(0, Math.sin(time * 1.4)) * 0.005;

    if (starEyesGroup.visible) {
      starEyesGroup.children.forEach((s) => {
        s.rotation.z = time * 4.5;
      });
    }

    // =========================================================
    // APPLY SMOOTHLY INTERPOLATED BONE TRANSFORMS
    // =========================================================
    const smooth = 14;
    bodyPivot.position.y = damp(bodyPivot.position.y, bodyY, smooth, dt);
    bodyPivot.rotation.x = state.airFlipping
      ? bodyPitch
      : damp(bodyPivot.rotation.x, bodyPitch, smooth, dt);
    bodyPivot.rotation.z =
      state.mode === 'barrelRoll'
        ? bodyRoll
        : damp(bodyPivot.rotation.z, bodyRoll, smooth, dt);
    bodyPivot.rotation.y =
      state.mode === 'spin'
        ? bodySpinY
        : damp(bodyPivot.rotation.y, bodySpinY, smooth, dt);

    bodyPivot.scale.set(
      damp(bodyPivot.scale.x, bodyScaleX, smooth, dt),
      damp(bodyPivot.scale.y, bodyScaleY, smooth, dt),
      damp(bodyPivot.scale.z, bodyScaleZ, smooth, dt)
    );

    bellyBone.scale.set(
      damp(bellyBone.scale.x, bellyScaleX, 20, dt),
      damp(bellyBone.scale.y, bellyScaleY, 20, dt),
      1
    );

    chestBone.position.y = damp(chestBone.position.y, chestPosY, smooth, dt);
    chestBone.position.z = damp(chestBone.position.z, chestPosZ, smooth, dt);
    chestBone.rotation.x = damp(chestBone.rotation.x, chestPitch, smooth, dt);
    chestBone.rotation.y = damp(chestBone.rotation.y, chestYaw, smooth, dt);

    headBone.position.y = damp(headBone.position.y, headPosY, smooth, dt);
    headBone.position.z = damp(headBone.position.z, headPosZ, smooth, dt);
    headBone.rotation.x = damp(headBone.rotation.x, headPitch, smooth, dt);
    headBone.rotation.y = damp(headBone.rotation.y, headYaw, smooth, dt);
    headBone.rotation.z = damp(headBone.rotation.z, headRoll, smooth, dt);

    leftFlipper.rotation.x = damp(leftFlipper.rotation.x, lFlipX, 18, dt);
    leftFlipper.rotation.y = damp(leftFlipper.rotation.y, lFlipY, 18, dt);
    leftFlipper.rotation.z = damp(leftFlipper.rotation.z, lFlipZ, 18, dt);

    rightFlipper.rotation.x = damp(rightFlipper.rotation.x, rFlipX, 18, dt);
    rightFlipper.rotation.y = damp(rightFlipper.rotation.y, rFlipY, 18, dt);
    rightFlipper.rotation.z = damp(rightFlipper.rotation.z, rFlipZ, 18, dt);

    hipBone.rotation.x = damp(hipBone.rotation.x, hipPitch, smooth, dt);
    hipBone.rotation.y = damp(hipBone.rotation.y, hipYaw, smooth, dt);
    tailBone.rotation.x = damp(tailBone.rotation.x, tailPitch, smooth, dt);
    tailBone.rotation.y = damp(tailBone.rotation.y, tailYaw, smooth, dt);
    leftFluke.rotation.y = damp(leftFluke.rotation.y, flukeSpread, smooth, dt);
    rightFluke.rotation.y = damp(rightFluke.rotation.y, -flukeSpread, smooth, dt);

    setExpression(expr);
    mouthOpenGroup.visible = mouthIsOpen;
    mouthClosed.visible = !mouthIsOpen;
    blushCheeks.forEach((b) => {
      const s = damp(b.scale.x, 1.28 * blushScale, 10, dt);
      b.scale.set(s, 0.64 * (s / 1.28), 0.25);
    });

    root.position.set(state.x, state.y, state.z);
    root.rotation.y = state.yaw;

    // Grounded contact shadow (softens/hides neatly when floating in water)
    const airHeight = Math.max(0, state.y - state.groundHeight);
    const shScale = Math.max(0.42, 1 - airHeight * 0.22);
    groundShadow.position.set(state.x, state.groundHeight + 0.025, state.z);
    groundShadow.rotation.z = -state.yaw;
    groundShadow.scale.set(shScale, shScale, 1);
    groundShadow.material.opacity = state.inWater
      ? 0.14
      : Math.max(0.15, 0.9 - airHeight * 0.26);
  }

  function getHeadWorldPosition(out = new THREE.Vector3()) {
    headBone.getWorldPosition(out);
    return out;
  }

  return {
    root,
    state,
    mouthSocket,
    hatSocket,
    eyewearSocket,
    neckSocket,
    noseSocket,
    setOutfits,
    setNoseCargo,
    applyCoat,
    cycleCoat: () => applyCoat(coatIndex + 1),
    startAction,
    jump,
    resetToSpawn,
    triggerSquash,
    updateAnimation,
    getHeadWorldPosition,
  };
}
