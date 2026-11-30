import * as THREE from 'three';

/**
 * Untitled Goose Game–inspired warm pastel storybook palettes across
 * Bedroom, Sunny Beach, and Aquarium Performance scenes.
 */
export const PALETTE = {
  bgMorning: 0xf4ead8,
  bgCozy: 0xdfd3c7,
  bgBeach: 0xdff2f7,
  bgAquarium: 0xdbe9f2,

  wallCream: 0xfff4df,
  wallTrim: 0xfffaf0,
  wallCutaway: 0xe6d5bc,

  woodFloorA: 0xe2bc8e,
  woodFloorB: 0xd9b080,
  woodFloorC: 0xe8c599,
  woodBase: 0xc29361,
  woodWarm: 0xc7925d,
  woodDark: 0x9b6d43,

  rugOuter: 0xf6dfd0,
  rugMid: 0xf2c5a8,
  rugInner: 0xfff5e8,
  rugAccent: 0xa8c3ad,

  bedMattress: 0xfff9ee,
  bedDuvet: 0xe88b73,
  bedFold: 0xf5d07a,
  bedSheet: 0xfff5e4,
  pillowA: 0x9fc2b1,
  pillowB: 0xf4d27d,
  pillowC: 0xf0b5a4,

  sage: 0x8fb398,
  sageLight: 0xb7d0bb,
  sageDark: 0x62856c,
  terracotta: 0xd67c5e,
  mustard: 0xf0c259,
  coral: 0xe87b64,
  skyBlue: 0x9dc7e3,
  skyBright: 0xc2e2f7,
  lavender: 0xc8bad8,
  cream: 0xfff8ec,
  charcoal: 0x3b3532,
  brass: 0xe2b857,

  // Beach palette
  sandLight: 0xf7e3be,
  sandMid: 0xebd1a4,
  sandWet: 0xd5b583,
  rockWarm: 0xb9b0a6,
  rockLight: 0xcfc7be,
  seaShallow: 0x7fd4d8,
  seaDeep: 0x5ab9cc,
  seaFoam: 0xf8feff,
  pierWood: 0xc99c6e,
  crabRed: 0xeb6b56,

  // Aquarium palette
  stageTileA: 0xf3f7fa,
  stageTileB: 0xe4eef5,
  poolTile: 0x76c5d6,
  poolWall: 0x55a8be,
  poolWater: 0x62cfe0,
  hoopCoral: 0xf27b66,
  bleacherBlue: 0x8cb5d4,
  bleacherTrim: 0xf7f2e8,
  stageStripe: 0xf4c75c,

  // Toy colors
  fishBlue: 0x7cb6d9,
  fishBelly: 0xeef7fc,
  duckYellow: 0xffd54f,
  duckBeak: 0xf28b44,
  slipperCream: 0xfff2e2,
  slipperPink: 0xf4b6b6,
  crownGold: 0xf7cb4d,
};

let cachedGradientMap = null;

/**
 * Soft 4-tone gradient texture that gives MeshToonMaterial a velvety,
 * painterly storybook look without harsh banding.
 */
export function getSoftToonGradient() {
  if (cachedGradientMap) return cachedGradientMap;
  const colors = new Uint8Array([
    164, 158, 170, 255, // soft pastel shadow
    212, 207, 210, 255, // warm midtone
    240, 238, 235, 255, // soft lit tone
    255, 255, 252, 255, // sunlit highlight
  ]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedGradientMap = tex;
  return tex;
}

export function makeMatte(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.86,
    metalness: 0.0,
    ...options,
  });
}

export function makeClay(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.9,
    metalness: 0.0,
    ...options,
  });
}

export function makeGlossy(color, options = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.14,
    metalness: 0.05,
    ...options,
  });
}

export function makeWater(color = PALETTE.seaShallow, opacity = 0.72) {
  return new THREE.MeshStandardMaterial({
    color,
    transparent: true,
    opacity,
    roughness: 0.18,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
}

export function makeGlass(color = 0xdff7ff, opacity = 0.24) {
  return new THREE.MeshStandardMaterial({
    color,
    transparent: true,
    opacity,
    roughness: 0.08,
    metalness: 0.1,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function makeRoundedBox(w, h, d, radius = 0.08, smoothness = 3) {
  const shape = new THREE.Shape();
  const eps = 0.00001;
  const r = Math.min(radius, w / 2 - eps, h / 2 - eps);

  shape.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5, false);
  shape.absarc(w / 2 - r, -h / 2 + r, r, Math.PI * 1.5, Math.PI * 2, false);
  shape.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI * 0.5, false);
  shape.absarc(-w / 2 + r, h / 2 - r, r, Math.PI * 0.5, Math.PI, false);

  const depth = Math.max(0.01, d - r * 2);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: smoothness,
    steps: 1,
    bevelSize: r,
    bevelThickness: r,
    curveSegments: smoothness * 2,
  });
  geom.center();
  return geom;
}
