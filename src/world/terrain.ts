import {
  DynamicTexture,
  Mesh,
  MeshBuilder,
  PhysicsAggregate,
  PhysicsShapeType,
  Scene,
  StandardMaterial,
  Vector3,
  VertexData,
} from '@babylonjs/core';

/**
 * Continuous 220 x 220 Sculpted Heightmap World for Seal Mail!
 *
 * Coordinate Layout (Babylon.js left-handed Y-up):
 *   +Z = North (Snow Peak Ski Mountain & Headland Lighthouse)
 *   -Z = South (Sparkling Harbor Bay, Kelp Bay & Button Island)
 *   +X = East  (Market Street, Bath Lane, Snow Peak & Seabreeze Park)
 *   -X = West  (Cottage Lane, 6 Farm Beds, Lighthouse Cliff & Seawater Pool)
 *
 * Includes:
 * - Spacious flat Harbor Town plateau (+2.8m)
 * - MASSIVE skiable Snow Peak Mountain soaring to +30m with groomed curved downhill ski run!
 * - Winding paved cobblestone/stone footpaths baked directly onto the 2048x2048 terrain splat texture!
 * - Havok Physics MESH collider for real slope/ski physics!
 */

export const WORLD_SIZE = 220;
export const WORLD_HALF = WORLD_SIZE / 2;

export type SurfaceType = 'water' | 'sand' | 'grass' | 'path' | 'snow' | 'ice';

interface PathSegment {
  points: [number, number][];
  width: number;
  kind: 'cobble' | 'dirt' | 'ski';
}

// Explicit network of wide winding footpaths & ski run connecting EVERY district!
export const FOOTPATHS: PathSegment[] = [
  // Main East-West Harbor Avenue (Cottage Lane <-> Clock Square <-> Market Street <-> Bath Lane)
  {
    points: [
      [-52, 2],
      [-40, 2],
      [-24, 0],
      [0, 0],
      [24, 0],
      [42, 2],
      [56, 4],
    ],
    width: 4.8,
    kind: 'cobble',
  },
  // Clock Square North to Post Office Central & South to Clock Square Pier
  {
    points: [
      [0, 14],
      [0, 0],
      [0, -18],
    ],
    width: 5.4,
    kind: 'cobble',
  },
  // Cottage Lane North-West scenic winding footpath up to Harbor Lighthouse Bluff!
  {
    points: [
      [-42, 6],
      [-44, 18],
      [-46, 30],
      [-50, 44],
      [-55, 56],
    ],
    width: 3.8,
    kind: 'dirt',
  },
  // Cottage Lane South to Farm Gate Dock & Crescent Seawater Pool
  {
    points: [
      [-42, 2],
      [-44, -12],
      [-44, -20],
    ],
    width: 4.0,
    kind: 'cobble',
  },
  // Market Street South to Bath Lane Dock & Seabreeze Park Peninsula!
  {
    points: [
      [44, 2],
      [48, -12],
      [54, -26],
      [58, -40],
    ],
    width: 4.2,
    kind: 'cobble',
  },
  // East Market Street North-East up to Snow Peak Ice Pond & Hot Spring Inn!
  {
    points: [
      [22, 2],
      [18, 16],
      [24, 28],
      [34, 40],
      [44, 52],
      [54, 64],
      [62, 74],
    ],
    width: 6.2,
    kind: 'ski',
  },
  // Button Island footpath from jetty to Tea Room!
  {
    points: [
      [14, -58],
      [18, -62],
      [22, -66],
    ],
    width: 2.8,
    kind: 'dirt',
  },
];

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function distToSegment(px: number, pz: number, x1: number, z1: number, x2: number, z2: number): number {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 0.0001) return Math.hypot(px - x1, pz - z1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

export function getPathKindAt(x: number, z: number): 'cobble' | 'dirt' | 'ski' | null {
  // Central Clock Square cobblestone plaza!
  if (Math.hypot(x, z - 1) < 11.5) return 'cobble';
  // Seabreeze Park plaza
  if (Math.hypot(x - 58, z + 42) < 12.5) return 'cobble';

  for (const path of FOOTPATHS) {
    for (let i = 0; i < path.points.length - 1; i++) {
      const [x1, z1] = path.points[i];
      const [x2, z2] = path.points[i + 1];
      if (distToSegment(x, z, x1, z1, x2, z2) < path.width * 0.5) {
        return path.kind;
      }
    }
  }
  return null;
}

/**
 * Evaluates exact world terrain elevation y(x, z).
 * Ocean surface sits at y = 0.0!
 */
export function getTerrainHeight(x: number, z: number): number {
  // 1) Base coastline: Land north of z ≈ -17 (with gentle organic bay curve), ocean south!
  const bayCurve = -17.5 + Math.cos(x * 0.042) * 3.8;
  const coastBlend = smoothstep(bayCurve - 7.5, bayCurve + 4.5, z);
  let h = -3.4 + coastBlend * 6.2; // -3.4 seabed -> +2.8 Harbor Town plateau!

  // 2) MASSIVE SKIABLE SNOW PEAK MOUNTAIN (North-East: centered around x=62, z=76, peak +30m!)
  const dPeak = Math.hypot((x - 62) * 0.85, (z - 76) * 0.85);
  const peakMount = 28.5 * Math.exp(-(dPeak * dPeak) / (2 * 26 * 26));
  const ridgeShoulder = 13.5 * Math.exp(-(Math.pow((x - 38) / 22, 2) + Math.pow((z - 54) / 20, 2)));
  // Keep Harbor Town flat for z < 16!
  const northMask = smoothstep(14, 28, z);
  h += (peakMount + ridgeShoulder) * northMask;

  // Flatten a gentle snow ski run & Hot Spring terrace along the ski path so skiing feels buttery smooth!
  const dInn = Math.hypot(x - 45, z - 55);
  if (dInn < 11) {
    const f = smoothstep(11, 5, dInn);
    h = h * (1 - f) + 18.2 * f;
  }
  const dSummit = Math.hypot(x - 62, z - 75);
  if (dSummit < 9) {
    const f = smoothstep(9, 4, dSummit);
    h = h * (1 - f) + 29.2 * f;
  }

  // 3) NORTH-WEST HEADLAND CLIFF & HARBOR LIGHTHOUSE BLUFF (x=-56, z=58, elevation +15m!)
  const dLh = Math.hypot((x + 56) * 0.9, (z - 58) * 0.9);
  const lhHill = 12.6 * Math.exp(-(dLh * dLh) / (2 * 19 * 19));
  const lhMask = smoothstep(12, 24, z);
  h += lhHill * lhMask;
  if (dLh < 8.5) {
    const f = smoothstep(8.5, 4.5, dLh);
    h = h * (1 - f) + 15.0 * f;
  }

  // 4) Scenic background rolling green hills far north-center (behind Post Office)
  const dMidHill = Math.hypot((x + 8) * 0.7, (z - 74) * 0.85);
  h += 14.0 * Math.exp(-(dMidHill * dMidHill) / (2 * 22 * 22)) * smoothstep(26, 44, z);

  // 5) SOUTH-EAST SEABREEZE PARK PENINSULA (x=58, z=-42, flat +2.8m!)
  const dPark = Math.hypot(x - 58, z + 42);
  if (dPark < 22) {
    const pf = smoothstep(22, 14, dPark);
    h = Math.max(h, -3.4 + pf * 6.2);
  }
  // Land bridge boardwalk neck connecting Bath Lane (48, -16) to Seabreeze Park (56, -34)
  const dNeck = distToSegment(x, z, 48, -14, 56, -34);
  if (dNeck < 7.5) {
    const nf = smoothstep(7.5, 4.2, dNeck);
    h = Math.max(h, -3.4 + nf * 6.0);
  }

  // 6) BUTTON ISLAND SANCTUARY (x=22, z=-66, radius ~14m, flat tea terrace +2.6m!)
  const dIsl = Math.hypot(x - 22, z + 66);
  if (dIsl < 18) {
    const isf = smoothstep(18, 9.5, dIsl);
    h = Math.max(h, -3.4 + isf * 6.0);
  }

  // 7) Subtle frozen Ice-Gliding Pond depression at base of Snow Peak (x=16, z=18)
  const dPond = Math.hypot(x - 16, z - 18);
  if (dPond < 7.5) {
    const pf = smoothstep(7.5, 4.5, dPond);
    h = h * (1 - pf) + 2.75 * pf;
  }

  return h;
}

export function getTerrainNormal(x: number, z: number): Vector3 {
  const eps = 0.6;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);
  return new Vector3(hL - hR, 2 * eps, hD - hU).normalize();
}

export function getSurfaceType(x: number, z: number): SurfaceType {
  const h = getTerrainHeight(x, z);
  if (h < -0.05) return 'water';
  if (Math.hypot(x - 16, z - 18) < 6.4) return 'ice';
  if (h > 6.8 && x > 4) return 'snow';
  const pk = getPathKindAt(x, z);
  if (pk === 'ski') return 'snow';
  if (pk) return 'path';
  if (h < 1.15) return 'sand';
  return 'grass';
}

export function getDistrictName(x: number, z: number): string {
  if (z < -50 && Math.hypot(x - 22, z + 66) < 19) return 'Button Island';
  if (z < -46 && x < -8) return 'Kelp Bay';
  if (Math.hypot(x - 58, z + 42) < 20) return 'Seabreeze Park';
  if (Math.hypot(x + 42, z + 42) < 22) return 'Seawater Pool & Cinema';
  if (z < -18) return 'Harbor Bay';
  if (z > 24 && x > 6) return 'Snow Peak Mountain';
  if (z > 26 && x < -26) return 'Headland Lighthouse';
  if (x < -20) return 'Cottage Lane & Farm';
  if (x > 20) return 'Market Street & Bath Lane';
  return 'Clock Square';
}

/**
 * Generates a crisp 2048x2048 world terrain splat texture painting grass, golden beaches,
 * snow mountain slopes, ice pond, and ALL winding cobblestone/dirt footpaths directly onto the ground!
 */
function buildTerrainSplatTexture(scene: Scene): DynamicTexture {
  const size = 1024;
  const tex = new DynamicTexture('world_terrain_splat', size, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  // Pixel-by-pixel height & biome coloring (fast: 1M pixels takes ~45ms once at boot!)
  for (let py = 0; py < size; py++) {
    // Babylon Ground UVs: py=0 is +Z (North), py=size-1 is -Z (South)
    const vz = 1 - py / (size - 1);
    const wz = (vz - 0.5) * WORLD_SIZE;

    for (let px = 0; px < size; px++) {
      const ux = px / (size - 1);
      const wx = (ux - 0.5) * WORLD_SIZE;

      const h = getTerrainHeight(wx, wz);
      const grain = Math.sin(wx * 1.7) * Math.cos(wz * 1.7) * 6 + Math.sin(wx * 5.3 + wz * 4.1) * 3;

      let r = 138;
      let g = 184;
      let b = 114;

      if (h < 0.05) {
        // Sandy turquoise seabed
        r = 188;
        g = 172;
        b = 132;
      } else if (h < 1.35) {
        // Warm golden shell beach shoreline
        r = 236;
        g = 216;
        b = 172;
      } else if (Math.hypot(wx - 16, wz - 18) < 6.4) {
        // Shimmering frozen Ice-Gliding Pond!
        r = 198;
        g = 232;
        b = 246;
      } else if (h > 6.2 && wx > 2) {
        // Crisp sunlit Snow Peak alpine snow!
        const snowBlend = smoothstep(6.2, 10.5, h);
        r = 138 + (244 - 138) * snowBlend;
        g = 184 + (248 - 184) * snowBlend;
        b = 114 + (254 - 114) * snowBlend;
      } else {
        // Lush meadow grass with warm pastoral variation
        r = 134 + Math.sin(wx * 0.11 + wz * 0.09) * 10;
        g = 182 + Math.cos(wx * 0.08 - wz * 0.12) * 12;
        b = 112;
      }

      const idx = (py * size + px) * 4;
      data[idx] = Math.max(0, Math.min(255, r + grain));
      data[idx + 1] = Math.max(0, Math.min(255, g + grain));
      data[idx + 2] = Math.max(0, Math.min(255, b + grain));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Paint crisp winding paved footpaths & plazas on top of the terrain canvas!
  const toPx = (wx: number, wz: number): [number, number] => [
    ((wx / WORLD_SIZE) + 0.5) * size,
    (0.5 - wz / WORLD_SIZE) * size,
  ];

  // Clock Square cobblestone plaza circle
  const [sqX, sqY] = toPx(0, 1);
  ctx.fillStyle = '#e7d8c0';
  ctx.beginPath();
  ctx.arc(sqX, sqY, (11.5 / WORLD_SIZE) * size, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c4b195';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Seabreeze Park plaza
  const [pkX, pkY] = toPx(58, -42);
  ctx.fillStyle = '#dec49e';
  ctx.beginPath();
  ctx.arc(pkX, pkY, (12.5 / WORLD_SIZE) * size, 0, Math.PI * 2);
  ctx.fill();

  // Draw all winding footpaths with border curbs!
  for (const path of FOOTPATHS) {
    const pxWidth = (path.width / WORLD_SIZE) * size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Outer curb edge
    ctx.strokeStyle = path.kind === 'ski' ? '#d7e8f5' : path.kind === 'dirt' ? '#b89b74' : '#bfa98d';
    ctx.lineWidth = pxWidth + 4;
    ctx.beginPath();
    path.points.forEach(([x, z], i) => {
      const [cx, cy] = toPx(x, z);
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();

    // Inner footpath pavers / groomed ski snow
    ctx.strokeStyle = path.kind === 'ski' ? '#f7fbff' : path.kind === 'dirt' ? '#d9c19c' : '#eee0ca';
    ctx.lineWidth = pxWidth;
    ctx.stroke();
  }

  tex.update(true);
  return tex;
}

/**
 * Builds the 220x220 high-res terrain mesh AND attaches a real Havok Physics Mesh Collider!
 */
export function buildWorldTerrain(scene: Scene): { terrainMesh: Mesh; physics: PhysicsAggregate } {
  const segs = 148;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segs; iz++) {
    const vz = iz / segs;
    const wz = (vz - 0.5) * WORLD_SIZE;
    for (let ix = 0; ix <= segs; ix++) {
      const ux = ix / segs;
      const wx = (ux - 0.5) * WORLD_SIZE;
      const wy = getTerrainHeight(wx, wz);
      positions.push(wx, wy, wz);
      uvs.push(ux, vz);
    }
  }

  const stride = segs + 1;
  for (let iz = 0; iz < segs; iz++) {
    for (let ix = 0; ix < segs; ix++) {
      const a = iz * stride + ix;
      const b = a + 1;
      const c = (iz + 1) * stride + ix;
      const d = c + 1;
      indices.push(a, c, b);
      indices.push(b, c, d);
    }
  }

  const normals: number[] = [];
  VertexData.ComputeNormals(positions, indices, normals);

  const vd = new VertexData();
  vd.positions = positions;
  vd.indices = indices;
  vd.normals = normals;
  vd.uvs = uvs;

  const terrainMesh = new Mesh('harbor_terrain', scene);
  vd.applyToMesh(terrainMesh);
  terrainMesh.receiveShadows = true;

  const mat = new StandardMaterial('terrain_mat', scene);
  mat.diffuseTexture = buildTerrainSplatTexture(scene);
  mat.specularColor.set(0.06, 0.06, 0.06);
  mat.roughness = 0.92;
  terrainMesh.material = mat;

  // Real Havok Physics collider on the sculpted 220x220 terrain + ski mountain!
  const physics = new PhysicsAggregate(
    terrainMesh,
    PhysicsShapeType.MESH,
    { mass: 0, friction: 0.45, restitution: 0.08 },
    scene
  );

  return { terrainMesh, physics };
}
