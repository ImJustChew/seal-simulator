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
 * GRAND 380 x 380 Sculpted Coastal World for Seal Mail (Faithful to Page 1 Concept Art!).
 *
 * Coordinate Layout (Babylon.js left-handed Y-up):
 *   +Z = North (Post Office Town Bowl, Headland Lighthouse +28m, Massive Snow Peak +56m)
 *   -Z = South (Coastal Seawall Cliffs, Water Bus Piers, Floating Cinema, Crescent Pool, Seabreeze Park, Button Island)
 *   +X = East  (Market Street, Carved Harbor Canal + Stone Arch Bridge, Bath Lane, Snow Peak & Seabreeze Park)
 *   -X = West  (Library, Bakery, Workshop, Glass Greenhouse, Farm & Cottages, Crescent Pool & Sunset Island)
 */

export const WORLD_SIZE = 380;
export const WORLD_HALF = WORLD_SIZE / 2;

export type SurfaceType = 'water' | 'sand' | 'grass' | 'path' | 'snow' | 'ice' | 'rock';

interface PathSegment {
  points: [number, number][];
  width: number;
  kind: 'cobble' | 'dirt' | 'ski';
}

// Wide, unobstructed network of footpaths & Snow Peak ski piste connecting EVERY district!
export const FOOTPATHS: PathSegment[] = [
  // Main East-West Harbor Avenue: Cottage Lane <-> Clock Square <-> Market Street <-> Canal Bridge <-> Bath Lane!
  {
    points: [
      [-70, 6],
      [-52, 6],
      [-32, 6],
      [0, 5],
      [26, 6],
      [45, 6],
      [64, 6],
      [78, 8],
    ],
    width: 6.4,
    kind: 'cobble',
  },
  // Clock Square North to Grand Post Office Central & South to Water Bus Station Pier!
  {
    points: [
      [0, 22],
      [0, 5],
      [0, -18],
    ],
    width: 7.2,
    kind: 'cobble',
  },
  // Cottage Lane North-West scenic winding path up to Headland Lighthouse Bluff!
  {
    points: [
      [-32, 12],
      [-36, 30],
      [-34, 48],
      [-28, 66],
      [-24, 82],
    ],
    width: 4.8,
    kind: 'dirt',
  },
  // West Cliff path from Cottage Lane down toward Crescent Seawater Pool stairs
  {
    points: [
      [-62, 6],
      [-58, -8],
      [-54, -18],
    ],
    width: 4.6,
    kind: 'cobble',
  },
  // Bath Lane South to Seabreeze Park Peninsula!
  {
    points: [
      [64, 6],
      [63, -12],
      [66, -28],
      [72, -44],
    ],
    width: 5.4,
    kind: 'cobble',
  },
  // Bath Lane North to Snow Peak Base Ice Pond & Ski Lift Station
  {
    points: [
      [66, 6],
      [66, 22],
      [66, 36],
    ],
    width: 5.4,
    kind: 'cobble',
  },
  // WIDE, COMPLETELY UNOBSTRUCTED GROOMED SNOW PEAK SKI PISTE (Base 66,36 -> Summit 118,126!)
  {
    points: [
      [66, 36],
      [72, 52],
      [78, 68],
      [88, 86],
      [102, 106],
      [118, 126],
      [128, 134],
    ],
    width: 13.5,
    kind: 'ski',
  },
  // Scenic side path from Mid-Slope East over to the Hot Spring Inn Terrace (114, 68)!
  {
    points: [
      [82, 68],
      [96, 68],
      [110, 68],
    ],
    width: 4.8,
    kind: 'dirt',
  },
  // Button Island footpath from jetty to Shuttered Post Hut & Tea Room!
  {
    points: [
      [12, -72],
      [18, -78],
      [26, -84],
    ],
    width: 3.6,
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
  // Grand Clock Square cobblestone plaza circle
  if (Math.hypot(x, z - 5) < 21.5) return 'cobble';
  // Seabreeze Park plaza
  if (Math.hypot(x - 73, z + 45) < 19.5) return 'cobble';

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
 * Ocean surface sits at y = 0.0; Harbor Town coastal plateau sits cleanly at +5.2m!
 */
export function getTerrainHeight(x: number, z: number): number {
  // 1) Base Coastal Plateau: Steep dramatic coastal bluff at z ≈ -20 (Harbor Town at +5.2m, bay seabed at -3.6m)
  const bayCurve = -20.5 + Math.cos(x * 0.028) * 3.5 - Math.exp(-Math.pow((x + 54) / 22, 2)) * 4.5;
  const coastBlend = smoothstep(bayCurve - 5.5, bayCurve + 4.0, z);
  let h = -3.6 + coastBlend * 8.8; // -3.6 seabed -> +5.2 Harbor Town coastal plateau!

  // Taper far west & far east coastline gracefully into open sea
  const westEdge = smoothstep(-105, -78, x);
  const eastEdge = smoothstep(168, 128, x);
  const islandMask = westEdge * eastEdge;
  h = -3.6 + (h + 3.6) * islandMask;

  // 2) CARVED HARBOR CANAL (flows from north hills z=+40 down through x≈45 into Harbor Bay!)
  if (z > -28 && z < 44) {
    const canalCenterX = 45 + Math.sin(z * 0.075) * 2.2;
    const dCanal = Math.abs(x - canalCenterX);
    const canalFadeNorth = 1 - smoothstep(32, 43, z);
    const canalDepth = (1 - smoothstep(3.8, 8.6, dCanal)) * canalFadeNorth;
    h = h * (1 - canalDepth) + -2.2 * canalDepth;
  }

  // 3) MASSIVE SKIABLE SNOW PEAK MOUNTAIN (North-East: centered near x=126, z=134, soaring to +56m!)
  const northMask = smoothstep(22, 56, z);
  const eastMountainMask = smoothstep(28, 66, x);
  const dPeak = Math.hypot((x - 128) * 0.72, (z - 134) * 0.72);
  const peakMain = 52.0 * Math.exp(-(dPeak * dPeak) / (2 * 44 * 44));
  const dShoulder = Math.hypot((x - 88) * 0.75, (z - 88) * 0.75);
  const peakShoulder = 21.0 * Math.exp(-(dShoulder * dShoulder) / (2 * 34 * 34));
  const dBackRidge = Math.hypot((x - 148) * 0.75, (z - 94) * 0.75);
  const backRidge = 28.0 * Math.exp(-(dBackRidge * dBackRidge) / (2 * 36 * 36));
  h += (peakMain + peakShoulder + backRidge) * northMask * eastMountainMask;

  // Smooth flat overlook terrace for Hot Spring Inn at (114, 68) — 36m EAST of the ski run!
  const dInn = Math.hypot(x - 114, z - 68);
  if (dInn < 18) {
    const f = smoothstep(18, 9.5, dInn);
    h = h * (1 - f) + 27.5 * f;
  }
  // Smooth summit launch & Warm Hut plateau at (130, 136)
  const dSummit = Math.hypot(x - 130, z - 136);
  if (dSummit < 18) {
    const f = smoothstep(18, 9, dSummit);
    h = h * (1 - f) + 55.0 * f;
  }

  // 4) HEADLAND LIGHTHOUSE HILLTOP BLUFF (Center-North-West: x=-24, z=88, +28m overlooking Clock Square!)
  const dLh = Math.hypot((x + 24) * 0.85, (z - 88) * 0.85);
  const lhHill = 23.5 * Math.exp(-(dLh * dLh) / (2 * 26 * 26)) * smoothstep(26, 46, z);
  h += lhHill;
  if (dLh < 11) {
    const f = smoothstep(11, 5.5, dLh);
    h = h * (1 - f) + 28.0 * f;
  }

  // 5) Scenic lush rolling hills behind Post Office & West Farm
  const dBackMid = Math.hypot((x - 16) * 0.65, (z - 92) * 0.75);
  h += 19.0 * Math.exp(-(dBackMid * dBackMid) / (2 * 28 * 28)) * smoothstep(32, 54, z);
  const dWestHill = Math.hypot((x + 76) * 0.7, (z - 62) * 0.75);
  h += 13.0 * Math.exp(-(dWestHill * dWestHill) / (2 * 24 * 24)) * smoothstep(26, 46, z);

  // 6) DISTANT SUNSET SANDY OASIS ISLAND (Far North-West horizon: x=-136, z=88, +8.5m!)
  const dOasis = Math.hypot((x + 136) * 0.75, (z - 88) * 1.1);
  if (dOasis < 26) {
    const of = smoothstep(26, 12, dOasis);
    h = Math.max(h, -3.6 + of * 11.5);
  }

  // 7) SOUTH-EAST SEABREEZE PARK ROCKY PENINSULA (x=74, z=-46, flat +4.4m!)
  const dPark = Math.hypot((x - 74) * 0.92, (z + 46) * 0.98);
  if (dPark < 28) {
    const pf = smoothstep(28, 20, dPark);
    h = Math.max(h, -3.6 + pf * 8.0);
  }
  // Wide rocky causeway connecting Bath Lane (63, -16) to Seabreeze Park (68, -32)
  const dNeck = distToSegment(x, z, 63, -15, 68, -33);
  if (dNeck < 11.5) {
    const nf = smoothstep(11.5, 6.2, dNeck);
    h = Math.max(h, -3.6 + nf * 8.4);
  }

  // 8) FOREGROUND BUTTON ISLAND SANCTUARY (x=22, z=-82, radius ~23m, +3.8m terrace + hillock!)
  const dIsl = Math.hypot((x - 22) * 0.9, (z + 82) * 1.05);
  if (dIsl < 25) {
    const isf = smoothstep(25, 13.5, dIsl);
    const knoll = Math.exp(-Math.pow(Math.hypot(x - 27, z + 86) / 10, 2)) * 1.8;
    h = Math.max(h, -3.6 + isf * 7.4 + knoll * isf);
  }
  // Outer Button Island Stone Lantern rock islet (46, -84)
  const dLanRock = Math.hypot(x - 46, z + 84);
  if (dLanRock < 7.5) {
    const rf = smoothstep(7.5, 3.2, dLanRock);
    h = Math.max(h, -3.6 + rf * 6.8);
  }

  // 9) Snow Peak Base Frozen Ice-Gliding Pond (66, 36)
  const dPond = Math.hypot(x - 66, z - 36);
  if (dPond < 10.5) {
    const pf = smoothstep(10.5, 6.5, dPond);
    h = h * (1 - pf) + 5.6 * pf;
  }

  return h;
}

export function getTerrainNormal(x: number, z: number): Vector3 {
  const eps = 0.8;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);
  return new Vector3(hL - hR, 2 * eps, hD - hU).normalize();
}

export function getSurfaceType(x: number, z: number): SurfaceType {
  const h = getTerrainHeight(x, z);
  if (h < -0.05) return 'water';
  if (Math.hypot(x - 66, z - 36) < 8.5) return 'ice';
  if (Math.hypot(x + 136, z - 88) < 24) return 'sand';
  const pk = getPathKindAt(x, z);
  if (pk === 'ski') return 'snow';
  if (pk) return 'path';
  if (h > 10.5 && x > 44 && z > 32) return 'snow';
  const n = getTerrainNormal(x, z);
  if (n.y < 0.82 && h > 0.6) return 'rock';
  if (h < 1.35) return 'sand';
  return 'grass';
}

export function getDistrictName(x: number, z: number): string {
  if (z < -60 && Math.hypot(x - 24, z + 82) < 30) return 'Button Island';
  if (z < -42 && x < -12) return 'Kelp Bay';
  if (Math.hypot(x - 74, z + 46) < 28) return 'Seabreeze Park';
  if (Math.hypot(x + 52, z + 34) < 20) return 'Crescent Seawater Pool';
  if (Math.hypot(x + 24, z + 34) < 16) return 'Floating Cinema Dock';
  if (z < -20) return 'Harbor Bay';
  if (z > 32 && x > 46) return 'Snow Peak Mountain';
  if (z > 42 && x < 5) return 'Headland Lighthouse';
  if (x > 48) return 'Bath Lane';
  if (x < -30) return 'Cottage Lane & Farm';
  if (x > 20) return 'Market Street';
  return 'Clock Square';
}

/**
 * Generates a crisp 2048x2048 world terrain splat texture painting lush meadow grass,
 * coastal rock cliffs, golden sandy beaches, alpine snow, ice pond, and ALL wide footpaths!
 */
function buildTerrainSplatTexture(scene: Scene): DynamicTexture {
  const size = 1536;
  const tex = new DynamicTexture('world_terrain_splat_v2', size, scene, true);
  const ctx = tex.getContext() as unknown as CanvasRenderingContext2D;
  const img = ctx.createImageData(size, size);
  const data = img.data;

  for (let py = 0; py < size; py++) {
    const vz = 1 - py / (size - 1);
    const wz = (vz - 0.5) * WORLD_SIZE;

    for (let px = 0; px < size; px++) {
      const ux = px / (size - 1);
      const wx = (ux - 0.5) * WORLD_SIZE;

      const h = getTerrainHeight(wx, wz);
      const n = getTerrainNormal(wx, wz);
      const grain = Math.sin(wx * 1.4) * Math.cos(wz * 1.4) * 5 + Math.sin(wx * 4.5 + wz * 3.7) * 2.5;

      let r = 122;
      let g = 180;
      let b = 98;

      if (h < -0.1) {
        // Sandy turquoise seabed
        r = 165;
        g = 162;
        b = 132;
      } else if (Math.hypot(wx + 136, wz - 88) < 25) {
        // Distant Golden Desert Oasis Island
        r = 242;
        g = 214;
        b = 152;
      } else if (h < 0.35) {
        // Wet shoreline sand + seafoam edge
        const foam = smoothstep(-0.08, 0.08, h) * (1 - smoothstep(0.14, 0.34, h));
        r = 210 + foam * 42;
        g = 194 + foam * 56;
        b = 154 + foam * 95;
      } else if (Math.hypot(wx - 66, wz - 36) < 8.4) {
        // Shimmering frozen Ice-Gliding Pond at Snow Peak base!
        const rim = smoothstep(6.6, 8.4, Math.hypot(wx - 66, wz - 36));
        r = 190 + rim * 48;
        g = 230 + rim * 20;
        b = 248;
      } else if (n.y < 0.83 && h > 0.35) {
        // Dramatic warm grey-brown coastal cliff rock on steep faces!
        const rockMix = smoothstep(0.83, 0.72, n.y);
        const snowCap = wx > 44 && wz > 34 && h > 13 ? smoothstep(13, 22, h) : 0;
        const rr = 138 + snowCap * 96;
        const rg = 132 + snowCap * 106;
        const rb = 126 + snowCap * 118;
        r = 126 * (1 - rockMix) + rr * rockMix;
        g = 180 * (1 - rockMix) + rg * rockMix;
        b = 102 * (1 - rockMix) + rb * rockMix;
      } else if (h < 1.65) {
        // Warm golden shell beach shoreline blending into meadow
        const grassMix = smoothstep(0.95, 1.65, h);
        r = 238 * (1 - grassMix) + 124 * grassMix;
        g = 216 * (1 - grassMix) + 180 * grassMix;
        b = 166 * (1 - grassMix) + 100 * grassMix;
      } else if (h > 9.5 && wx > 42 && wz > 30) {
        // Crisp sunlit Snow Peak alpine snow!
        const snowBlend = smoothstep(9.5, 16.5, h);
        const tint = Math.sin(wx * 0.14 - wz * 0.12) * 5;
        r = 122 + (244 - 122) * snowBlend + tint * snowBlend;
        g = 180 + (249 - 180) * snowBlend + tint * 0.5 * snowBlend;
        b = 100 + (255 - 100) * snowBlend;
      } else {
        // Lush sunlit Ghibli meadow grass
        const patch = Math.sin(wx * 0.09 + wz * 0.07) * 0.5 + Math.cos(wx * 0.05 - wz * 0.1) * 0.5;
        r = 118 + patch * 14;
        g = 178 + patch * 15;
        b = 96 + patch * 8;
      }

      const idx = (py * size + px) * 4;
      data[idx] = Math.max(0, Math.min(255, r + grain));
      data[idx + 1] = Math.max(0, Math.min(255, g + grain));
      data[idx + 2] = Math.max(0, Math.min(255, b + grain));
      data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  const toPx = (wx: number, wz: number): [number, number] => [
    ((wx / WORLD_SIZE) + 0.5) * size,
    (0.5 - wz / WORLD_SIZE) * size,
  ];

  // GRAND Clock Square cobblestone plaza circle (radius 21.5m!)
  const [sqX, sqY] = toPx(0, 5);
  const sqR = (21.5 / WORLD_SIZE) * size;
  ctx.fillStyle = '#c4ae90';
  ctx.beginPath();
  ctx.arc(sqX, sqY, sqR + 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eadac0';
  ctx.beginPath();
  ctx.arc(sqX, sqY, sqR, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(150, 128, 102, 0.42)';
  ctx.lineWidth = 2;
  for (let rr = sqR * 0.22; rr < sqR; rr += sqR * 0.16) {
    ctx.beginPath();
    ctx.arc(sqX, sqY, rr, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let a = 0; a < 20; a++) {
    const ang = (a / 20) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(sqX + Math.cos(ang) * sqR * 0.2, sqY + Math.sin(ang) * sqR * 0.2);
    ctx.lineTo(sqX + Math.cos(ang) * sqR, sqY + Math.sin(ang) * sqR);
    ctx.stroke();
  }

  // Seabreeze Park circular promenade plaza
  const [pkX, pkY] = toPx(73, -45);
  const pkR = (19.5 / WORLD_SIZE) * size;
  ctx.fillStyle = '#c4a67e';
  ctx.beginPath();
  ctx.arc(pkX, pkY, pkR + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8cfa9';
  ctx.beginPath();
  ctx.arc(pkX, pkY, pkR, 0, Math.PI * 2);
  ctx.fill();

  // Draw all wide footpaths & unobstructed Snow Peak groomed ski piste!
  for (const path of FOOTPATHS) {
    const pxWidth = (path.width / WORLD_SIZE) * size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = path.kind === 'ski' ? '#cce2f4' : path.kind === 'dirt' ? '#ae8f67' : '#b8a082';
    ctx.lineWidth = pxWidth + 6;
    ctx.beginPath();
    path.points.forEach(([x, z], i) => {
      const [cx, cy] = toPx(x, z);
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();

    ctx.strokeStyle = path.kind === 'ski' ? '#f6fbff' : path.kind === 'dirt' ? '#dcc49e' : '#f1e3cd';
    ctx.lineWidth = pxWidth;
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = path.kind === 'ski' ? 'rgba(170, 206, 236, 0.55)' : 'rgba(160, 138, 110, 0.34)';
    ctx.lineWidth = path.kind === 'ski' ? 3 : 2;
    ctx.setLineDash(path.kind === 'ski' ? [14, 8] : [6, 9]);
    ctx.stroke();
    ctx.restore();
  }

  // Re-paint canal waterbed cleanly so the main avenue cobble line doesn't draw under the bridge water!
  ctx.strokeStyle = '#9aa896';
  ctx.lineWidth = (8.2 / WORLD_SIZE) * size;
  ctx.beginPath();
  for (let z = -22; z <= 36; z += 4) {
    const cx = 45 + Math.sin(z * 0.075) * 2.2;
    const [px, py] = toPx(cx, z);
    if (z === -22) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Subtle scattered wildflowers on sunny meadows
  let seed = 9182;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const flowerCols = ['#fff8d6', '#ffd2dc', '#b8e0ff', '#ffe28a'];
  for (let i = 0; i < 850; i++) {
    const wx = (rnd() - 0.5) * 240;
    const wz = -16 + rnd() * 110;
    if (getSurfaceType(wx, wz) === 'grass') {
      const [fx, fy] = toPx(wx, wz);
      ctx.fillStyle = flowerCols[i % flowerCols.length];
      ctx.beginPath();
      ctx.arc(fx, fy, 1.4 + rnd() * 1.1, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  tex.update(true);
  return tex;
}

/**
 * Builds the 380x380 high-res terrain mesh AND attaches a real Havok Physics Mesh Collider!
 */
export function buildWorldTerrain(scene: Scene): { terrainMesh: Mesh; physics: PhysicsAggregate } {
  const segs = 180;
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
      // Babylon left-handed UP-facing (+Y) front-face winding!
      indices.push(a, b, c);
      indices.push(b, d, c);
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
  mat.specularColor.set(0.05, 0.05, 0.05);
  mat.roughness = 0.94;
  terrainMesh.material = mat;

  // Real Havok Physics collider on the sculpted 380x380 terrain + +56m Snow Peak!
  const physics = new PhysicsAggregate(
    terrainMesh,
    PhysicsShapeType.MESH,
    { mass: 0, friction: 0.45, restitution: 0.08 },
    scene
  );

  return { terrainMesh, physics };
}
