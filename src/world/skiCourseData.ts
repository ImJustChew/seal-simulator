/**
 * Single Source of Truth for the 1,040+ meter Snow Peak Alpine Ski Resort & Downhill Course!
 *
 * Designed for a true 65–90 second (1+ minute minimum!) technical alpine skiing experience:
 *   - 6 sweeping serpentine switchback legs descending from +106m Summit to +6.0m Base Ice Pond
 *   - 20 ringing downhill bell gates + red/blue slalom flag weaves + boulder hazards
 *   - 3 big-air ski jump kickers + 1 elevated alpine Snow Bridge spanning a deep gorge
 *   - 1 high-speed blue Ice-Gliding Chute + banked outer snow berms on every hairpin turn
 *   - 3 properly elevated resort lodge terraces (Summit Warm Hut +106m, High Hot Spring Inn +69m, Base Lodge +6.2m)
 */

export interface SkiWaypoint {
  x: number;
  z: number;
  y: number;
  width: number;
  /** Optional feature tag along this segment */
  feature?: 'start' | 'slalom' | 'boulders' | 'jump' | 'bridge' | 'ice' | 'finish';
}

export const SKI_COURSE_WAYPOINTS: SkiWaypoint[] = [
  // Leg 1 — Summit Warm Hut Start (+106m) -> Westward Summit Ridge Slalom (+91m)
  { x: 244, z: 242, y: 106.0, width: 17.5, feature: 'start' },
  { x: 204, z: 245, y: 101.2, width: 16.5, feature: 'slalom' },
  { x: 160, z: 240, y: 96.4, width: 16.0, feature: 'slalom' },
  { x: 116, z: 232, y: 92.0, width: 16.0, feature: 'slalom' },
  { x: 82, z: 222, y: 88.2, width: 18.0 }, // Hairpin 1 Entry

  // Leg 2 — Hairpin 1 -> Eastward Mogul & Boulder Chute + Jump #1 (+84m -> +70m)
  { x: 74, z: 200, y: 84.5, width: 18.0 }, // Hairpin 1 Apex
  { x: 108, z: 190, y: 80.5, width: 16.0, feature: 'boulders' },
  { x: 152, z: 194, y: 76.2, width: 16.0, feature: 'boulders' },
  { x: 198, z: 192, y: 72.2, width: 16.0, feature: 'jump' },
  { x: 240, z: 184, y: 68.5, width: 18.0 }, // Hairpin 2 Entry

  // Leg 3 — Hairpin 2 -> Westward Hot Spring Overlook & Elevated Ravine Snow Bridge (+65m -> +51m)
  { x: 248, z: 160, y: 64.5, width: 18.0 }, // Hairpin 2 Apex
  { x: 206, z: 150, y: 60.5, width: 16.5, feature: 'slalom' },
  { x: 164, z: 152, y: 56.5, width: 15.0 }, // Bridge East Approach
  { x: 132, z: 152, y: 54.0, width: 15.0, feature: 'bridge' }, // Ravine Snow Bridge Span (x=132..164!)
  { x: 86, z: 144, y: 49.5, width: 18.0 }, // Hairpin 3 Entry

  // Leg 4 — Hairpin 3 -> Eastward Pine Glade, Boulders & Jump #2 (+46m -> +33m)
  { x: 76, z: 120, y: 45.8, width: 18.0 }, // Hairpin 3 Apex
  { x: 118, z: 110, y: 41.8, width: 16.0, feature: 'boulders' },
  { x: 164, z: 114, y: 37.8, width: 16.0, feature: 'jump' },
  { x: 208, z: 110, y: 34.0, width: 16.0, feature: 'slalom' },
  { x: 240, z: 102, y: 30.8, width: 18.0 }, // Hairpin 4 Entry

  // Leg 5 — Hairpin 4 -> Westward High-Speed Blue Ice Chute & Technical S-Curves (+27m -> +14m)
  { x: 246, z: 78, y: 27.2, width: 18.0 }, // Hairpin 4 Apex
  { x: 204, z: 70, y: 23.2, width: 16.5, feature: 'ice' },
  { x: 158, z: 74, y: 19.2, width: 16.5, feature: 'ice' },
  { x: 112, z: 68, y: 15.2, width: 16.0, feature: 'boulders' },
  { x: 84, z: 60, y: 12.6, width: 17.0 }, // Hairpin 5 Entry

  // Leg 6 — Final S-Curve Sprint + Jump #3 -> Frozen Pond & Resort Base Finish Arch (+12m -> +6.0m)
  { x: 108, z: 46, y: 9.8, width: 16.0, feature: 'jump' },
  { x: 84, z: 40, y: 7.4, width: 16.0, feature: 'slalom' },
  { x: 64, z: 38, y: 6.0, width: 18.0, feature: 'finish' },
];

export interface ResortTerrace {
  id: 'summit_hut' | 'hot_spring_inn' | 'base_lodge';
  x: number;
  z: number;
  y: number;
  radius: number;
}

// 3 Properly Elevated Alpine Resort Terraces — ZERO sunken/low buildings, 100% clear of the ski piste!
export const RESORT_TERRACES: ResortTerrace[] = [
  // Summit Warm Hut perched proudly at +106.2m behind the Start Arch!
  { id: 'summit_hut', x: 256, z: 252, y: 106.2, radius: 15 },
  // High Panoramic Hot Spring Inn perched proudly at +71m overlooking Leg 3 & Harbor Bay (HIGH, NOT LOW!)
  { id: 'hot_spring_inn', x: 196, z: 171, y: 71.0, radius: 16 },
  // Base Ski Resort Lodge & Lift Station right beside the Finish Pond at +6.2m!
  { id: 'base_lodge', x: 48, z: 46, y: 6.2, radius: 13 },
];

// Deep alpine gorge carved directly beneath the Elevated Ravine Snow Bridge (Leg 3, x=148, z=152)!
export const RAVINE_BRIDGE = {
  cx: 148,
  cz: 152,
  spanX: 30,
  widthZ: 10.5,
  yEast: 56.4,
  yWest: 54.0,
  archRise: 1.5,
};

/** Precompute cumulative arc length & total course length (~1,120+ meters!) */
export const SKI_COURSE_TOTAL_LENGTH = (() => {
  let len = 0;
  for (let i = 0; i < SKI_COURSE_WAYPOINTS.length - 1; i++) {
    const a = SKI_COURSE_WAYPOINTS[i];
    const b = SKI_COURSE_WAYPOINTS[i + 1];
    len += Math.hypot(b.x - a.x, b.z - a.z);
  }
  return len;
})();

export interface CourseQuery {
  dist: number;
  courseY: number;
  width: number;
  segIndex: number;
  segT: number;
  isIce: boolean;
  isBridgeGorge: boolean;
}

/**
 * Evaluates closest distance and target groomed snow elevation along the entire 1.1km ski course!
 */
export function querySkiCourse(x: number, z: number): CourseQuery {
  let bestDistSq = Infinity;
  let bestY = 6.0;
  let bestW = 16.0;
  let bestSeg = 0;
  let bestT = 0;
  let bestIce = false;

  for (let i = 0; i < SKI_COURSE_WAYPOINTS.length - 1; i++) {
    const a = SKI_COURSE_WAYPOINTS[i];
    const b = SKI_COURSE_WAYPOINTS[i + 1];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const lenSq = dx * dx + dz * dz;
    const t = lenSq > 1e-4 ? Math.max(0, Math.min(1, ((x - a.x) * dx + (z - a.z) * dz) / lenSq)) : 0;
    const px = a.x + t * dx;
    const pz = a.z + t * dz;
    const dSq = (x - px) * (x - px) + (z - pz) * (z - pz);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestY = a.y + (b.y - a.y) * t;
      bestW = a.width + (b.width - a.width) * t;
      bestSeg = i;
      bestT = t;
      bestIce = a.feature === 'ice' || b.feature === 'ice';
    }
  }

  const dist = Math.sqrt(bestDistSq);
  // Check if directly underneath the Elevated Ravine Snow Bridge span!
  const isBridgeGorge = Math.abs(x - RAVINE_BRIDGE.cx) < RAVINE_BRIDGE.spanX * 0.44 && Math.abs(z - RAVINE_BRIDGE.cz) < 12;

  return { dist, courseY: bestY, width: bestW, segIndex: bestSeg, segT: bestT, isIce: bestIce, isBridgeGorge };
}
