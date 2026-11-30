import {
  DynamicTexture,
  Mesh,
  PhysicsAggregate,
  PhysicsShapeType,
  Scene,
  StandardMaterial,
  Vector3,
  VertexData,
} from '@babylonjs/core';
import {
  querySkiCourse,
  RAVINE_BRIDGE,
  RESORT_TERRACES,
  SKI_COURSE_WAYPOINTS,
} from './skiCourseData.ts';

/**
 * GRAND 560 x 560 Sculpted Coastal World + Towering +106m Snow Peak Alpine Ski Massif!
 *
 * - Harbor Town Bowl sits cleanly in the center-south (x ∈ [-90, +90], z ∈ [-95, +95]) matching Page 1 Concept Art!
 * - Massive +106m Snow Peak Alpine Resort spans the NE massif (x ∈ [54, 266], z ∈ [34, 266]) with a
 *   1,050+ meter, 6-leg serpentine groomed ski piste, deep ravine under the Snow Bridge, gentle flat finish runout,
 *   and 3 properly elevated resort terraces (Summit Warm Hut +106m, High Hot Spring Inn +71m, Base Lodge +6.2m)!
 */

export const WORLD_SIZE = 560;
export const WORLD_HALF = WORLD_SIZE / 2;

export type SurfaceType = 'water' | 'sand' | 'grass' | 'path' | 'snow' | 'ice' | 'rock';

interface PathSegment {
  points: [number, number][];
  width: number;
  kind: 'cobble' | 'dirt' | 'ski';
}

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
      [-36, 28],
      [-34, 44],
      [-30, 56],
      [-26, 65],
    ],
    width: 4.8,
    kind: 'dirt',
  },
  // West Cliff path down toward Crescent Seawater Pool stairs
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
  // Bath Lane North to Ski Resort Base Plaza & Lift Station!
  {
    points: [
      [64, 6],
      [64, 22],
      [64, 38],
      [50, 44],
    ],
    width: 5.6,
    kind: 'cobble',
  },
  // Full 1,050m+ Serpentine Snow Peak Alpine Ski Course!
  {
    points: SKI_COURSE_WAYPOINTS.map((w) => [w.x, w.z] as [number, number]),
    width: 15.5,
    kind: 'ski',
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
  if (Math.hypot(x, z - 5) < 21.5) return 'cobble';
  if (Math.hypot(x - 73, z + 45) < 19.5) return 'cobble';

  if (x > 54 && z > 32) {
    const q = querySkiCourse(x, z);
    if (q.dist < q.width * 0.52) return 'ski';
  }

  for (const path of FOOTPATHS) {
    if (path.kind === 'ski') continue;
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
 * Ocean = 0.0, Harbor Town plateau = +5.2m, Snow Peak Alpine Summit = +106.2m!
 */
export function getTerrainHeight(x: number, z: number): number {
  // 1) Base Coastal Plateau (+5.2m Harbor Town bowl, dropping along rocky cliffline at z ≈ -20)
  const bayCurve = -20.5 + Math.cos(x * 0.028) * 3.5 - Math.exp(-Math.pow((x + 54) / 22, 2)) * 4.5;
  const coastBlend = smoothstep(bayCurve - 5.5, bayCurve + 4.0, z);
  let h = -3.6 + coastBlend * 8.8;

  // Taper outer ocean perimeter smoothly outside main island & massif
  const westEdge = smoothstep(-112, -82, x);
  const eastEdge = smoothstep(278, 250, x);
  const northEdge = smoothstep(278, 254, z);
  const southFarEast = x > 105 ? smoothstep(14, 34, z) : 1.0;
  const landMask = westEdge * eastEdge * northEdge * southFarEast;
  h = -3.6 + (h + 3.6) * landMask;

  // 2) CARVED HARBOR CANAL (x ≈ 45, z ∈ [-24, +38])
  if (z > -28 && z < 44 && x > 30 && x < 60) {
    const canalCenterX = 45 + Math.sin(z * 0.075) * 2.2;
    const dCanal = Math.abs(x - canalCenterX);
    const canalFadeNorth = 1 - smoothstep(32, 43, z);
    const canalDepth = (1 - smoothstep(3.8, 8.6, dCanal)) * canalFadeNorth;
    h = h * (1 - canalDepth) + -2.2 * canalDepth;
  }

  // 3) MASSIVE +106m SNOW PEAK ALPINE MASSIF (North-East: x ∈ [56, 268], z ∈ [34, 268])
  if (x > 38 && z > 24) {
    // Broad rising alpine incline ramp from base (z≈42) up to towering summit ridge (z≈252)
    const mx = smoothstep(42, 82, x) * smoothstep(276, 246, x);
    const mz = smoothstep(34, 62, z) * smoothstep(276, 252, z);
    const zProgress = Math.max(0, Math.min(1, (z - 42) / 206));
    const baseAlpineSlope = (zProgress * 98.0 + Math.sin(x * 0.025) * 4.0) * mx * mz;
    // Dramatic twin alpine backdrop peaks behind the summit
    const dTwinA = Math.hypot((x - 244) * 0.7, (z - 252) * 0.7);
    const twinA = 24.0 * Math.exp(-(dTwinA * dTwinA) / (2 * 36 * 36));
    const dTwinB = Math.hypot((x - 135) * 0.65, (z - 256) * 0.75);
    const twinB = 22.0 * Math.exp(-(dTwinB * dTwinB) / (2 * 38 * 38));
    h += baseAlpineSlope + (twinA + twinB) * mx * mz;

    // Carve the EXACT 1,050m+ Serpentine Ski Course Piste cleanly into the massif!
    const q = querySkiCourse(x, z);
    const halfW = q.width * 0.5;
    if (q.dist < halfW + 16) {
      const pisteBlend = 1 - smoothstep(halfW - 1.0, halfW + 13.5, q.dist);
      // Slight raised snow berm along the outer shoulder so carving feels locked-in!
      const berm = smoothstep(halfW - 1.5, halfW + 2.5, q.dist) * (1 - smoothstep(halfW + 3.0, halfW + 10.5, q.dist)) * 1.4;
      let targetY = q.courseY + berm;

      // Carve dramatic 9.5m-deep icy mountain ravine right underneath the Snow Bridge span!
      if (q.isBridgeGorge) {
        const gX = 1 - smoothstep(RAVINE_BRIDGE.spanX * 0.2, RAVINE_BRIDGE.spanX * 0.44, Math.abs(x - RAVINE_BRIDGE.cx));
        const gZ = 1 - smoothstep(4.5, 12.0, Math.abs(z - RAVINE_BRIDGE.cz));
        targetY -= gX * gZ * 10.0;
      }

      h = h * (1 - pisteBlend) + targetY * pisteBlend;
    }

    // Level all 3 HIGH Resort Chalet Terraces cleanly (Summit +106.2m, High Hot Spring Inn +71.0m, Base Lodge +6.2m!)
    for (const t of RESORT_TERRACES) {
      const dt = Math.hypot(x - t.x, z - t.z);
      if (dt < t.radius + 14) {
        const tf = 1 - smoothstep(t.radius - 2, t.radius + 13, dt);
        h = h * (1 - tf) + t.y * tf;
      }
    }
  }

  // 4) HEADLAND LIGHTHOUSE HILLTOP BLUFF (x=-26, z=70, +27m proudly visible right behind Clock Square!)
  const dLh = Math.hypot((x + 26) * 0.88, (z - 70) * 0.88);
  h += 22.5 * Math.exp(-(dLh * dLh) / (2 * 24 * 24)) * smoothstep(28, 46, z);
  if (dLh < 10.5) {
    const f = smoothstep(10.5, 5.2, dLh);
    h = h * (1 - f) + 27.0 * f;
  }

  // 5) Scenic rolling coastal hills behind Post Office & West Farm
  const dBackMid = Math.hypot((x - 14) * 0.65, (z - 98) * 0.75);
  h += 20.0 * Math.exp(-(dBackMid * dBackMid) / (2 * 28 * 28)) * smoothstep(32, 56, z);
  const dWestHill = Math.hypot((x + 76) * 0.7, (z - 62) * 0.75);
  h += 13.0 * Math.exp(-(dWestHill * dWestHill) / (2 * 24 * 24)) * smoothstep(26, 46, z);

  // 6) DISTANT SUNSET SANDY OASIS ISLAND (x=-136, z=88)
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
  const dNeck = distToSegment(x, z, 63, -15, 68, -33);
  if (dNeck < 11.5) {
    const nf = smoothstep(11.5, 6.2, dNeck);
    h = Math.max(h, -3.6 + nf * 8.4);
  }

  // 8) FOREGROUND BUTTON ISLAND SANCTUARY (x=22, z=-82)
  const dIsl = Math.hypot((x - 22) * 0.9, (z + 82) * 1.05);
  if (dIsl < 25) {
    const isf = smoothstep(25, 13.5, dIsl);
    const knoll = Math.exp(-Math.pow(Math.hypot(x - 27, z + 86) / 10, 2)) * 1.8;
    h = Math.max(h, -3.6 + isf * 7.4 + knoll * isf);
  }
  const dLanRock = Math.hypot(x - 46, z + 84);
  if (dLanRock < 7.5) {
    const rf = smoothstep(7.5, 3.2, dLanRock);
    h = Math.max(h, -3.6 + rf * 6.8);
  }

  // 9) Gentle Flat Ski Finish Frozen Ice-Gliding Pond (64, 38, flat +6.0m braking plaza!)
  const dPond = Math.hypot(x - 64, z - 38);
  if (dPond < 13.5) {
    const pf = smoothstep(13.5, 8.0, dPond);
    h = h * (1 - pf) + 6.0 * pf;
  }

  return h;
}

export function getTerrainNormal(x: number, z: number): Vector3 {
  const eps = 0.85;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);
  return new Vector3(hL - hR, 2 * eps, hD - hU).normalize();
}

export function getSurfaceType(x: number, z: number): SurfaceType {
  const h = getTerrainHeight(x, z);
  if (h < -0.05) return 'water';
  if (Math.hypot(x - 64, z - 38) < 9.5) return 'ice';
  if (Math.hypot(x + 136, z - 88) < 24) return 'sand';

  if (x > 54 && z > 32) {
    const q = querySkiCourse(x, z);
    if (q.dist < q.width * 0.52) return q.isIce ? 'ice' : 'snow';
  }

  const pk = getPathKindAt(x, z);
  if (pk === 'ski') return 'snow';
  if (pk) return 'path';
  if (h > 11.0 && x > 44 && z > 32) return 'snow';
  const n = getTerrainNormal(x, z);
  if (n.y < 0.8 && h > 0.6) return 'rock';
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
  if (z > 32 && x > 48) {
    if (Math.hypot(x - 196, z - 171) < 22) return 'Snow Peak Hot Spring Inn';
    if (z > 215) return 'Snow Peak Summit';
    return 'Snow Peak Ski Resort';
  }
  if (z > 42 && x < 5) return 'Headland Lighthouse';
  if (x > 48) return 'Bath Lane';
  if (x < -30) return 'Cottage Lane & Farm';
  if (x > 20) return 'Market Street';
  return 'Clock Square';
}

function buildTerrainSplatTexture(scene: Scene): DynamicTexture {
  const size = 2048;
  const tex = new DynamicTexture('world_terrain_splat_v3', size, scene, true);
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
      const grain = Math.sin(wx * 1.4) * Math.cos(wz * 1.4) * 4.5 + Math.sin(wx * 4.2 + wz * 3.6) * 2.2;

      let r = 122;
      let g = 180;
      let b = 98;

      if (h < -0.1) {
        r = 165;
        g = 162;
        b = 132;
      } else if (Math.hypot(wx + 136, wz - 88) < 25) {
        r = 242;
        g = 214;
        b = 152;
      } else if (h < 0.35) {
        const foam = smoothstep(-0.08, 0.08, h) * (1 - smoothstep(0.14, 0.34, h));
        r = 210 + foam * 42;
        g = 194 + foam * 56;
        b = 154 + foam * 95;
      } else if (Math.hypot(wx - 64, wz - 38) < 9.5) {
        const rim = smoothstep(7.5, 9.5, Math.hypot(wx - 64, wz - 38));
        r = 190 + rim * 48;
        g = 230 + rim * 20;
        b = 248;
      } else if (wx > 54 && wz > 34 && h > 10.5) {
        // Alpine snow massif with subtle rocky cliff strata on very steep walls
        const rockMix = n.y < 0.72 ? smoothstep(0.72, 0.56, n.y) : 0;
        const snowBlend = smoothstep(10.5, 17.0, h);
        const sr = 122 + (244 - 122) * snowBlend;
        const sg = 180 + (249 - 180) * snowBlend;
        const sb = 100 + (255 - 100) * snowBlend;
        r = sr * (1 - rockMix) + 148 * rockMix;
        g = sg * (1 - rockMix) + 154 * rockMix;
        b = sb * (1 - rockMix) + 164 * rockMix;
      } else if (n.y < 0.83 && h > 0.35) {
        const rockMix = smoothstep(0.83, 0.72, n.y);
        r = 126 * (1 - rockMix) + 138 * rockMix;
        g = 180 * (1 - rockMix) + 132 * rockMix;
        b = 102 * (1 - rockMix) + 126 * rockMix;
      } else if (h < 1.65) {
        const grassMix = smoothstep(0.95, 1.65, h);
        r = 238 * (1 - grassMix) + 124 * grassMix;
        g = 216 * (1 - grassMix) + 180 * grassMix;
        b = 166 * (1 - grassMix) + 100 * grassMix;
      } else {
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

  // Clock Square cobblestone plaza circle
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

  // Draw all wide footpaths & full 1.1km groomed serpentine ski piste!
  for (const path of FOOTPATHS) {
    const pxWidth = (path.width / WORLD_SIZE) * size;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = path.kind === 'ski' ? '#c2dcf2' : path.kind === 'dirt' ? '#ae8f67' : '#b8a082';
    ctx.lineWidth = pxWidth + 6;
    ctx.beginPath();
    path.points.forEach(([x, z], i) => {
      const [cx, cy] = toPx(x, z);
      if (i === 0) ctx.moveTo(cx, cy);
      else ctx.lineTo(cx, cy);
    });
    ctx.stroke();

    ctx.strokeStyle = path.kind === 'ski' ? '#f7fbff' : path.kind === 'dirt' ? '#dcc49e' : '#f1e3cd';
    ctx.lineWidth = pxWidth;
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = path.kind === 'ski' ? 'rgba(155, 198, 232, 0.6)' : 'rgba(160, 138, 110, 0.34)';
    ctx.lineWidth = path.kind === 'ski' ? 3 : 2;
    ctx.setLineDash(path.kind === 'ski' ? [12, 8] : [6, 9]);
    ctx.stroke();
    ctx.restore();
  }

  // Paint shimmering blue Ice-Gliding Chute section along Leg 5!
  ctx.strokeStyle = 'rgba(152, 224, 248, 0.72)';
  ctx.lineWidth = (12.5 / WORLD_SIZE) * size;
  ctx.beginPath();
  for (let i = 20; i <= 22; i++) {
    const [cx, cy] = toPx(SKI_COURSE_WAYPOINTS[i].x, SKI_COURSE_WAYPOINTS[i].z);
    if (i === 20) ctx.moveTo(cx, cy);
    else ctx.lineTo(cx, cy);
  }
  ctx.stroke();

  // Re-paint canal waterbed cleanly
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

  tex.update(true);
  return tex;
}

export function buildWorldTerrain(scene: Scene): { terrainMesh: Mesh; physics: PhysicsAggregate } {
  const segs = 216;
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

  const physics = new PhysicsAggregate(
    terrainMesh,
    PhysicsShapeType.MESH,
    { mass: 0, friction: 0.45, restitution: 0.08 },
    scene
  );

  return { terrainMesh, physics };
}
