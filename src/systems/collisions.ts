import { getTerrainHeight } from '../world/terrain.ts';

export interface BoxCollider {
  cx: number;
  cz: number;
  halfW: number;
  halfD: number;
  cosR: number;
  sinR: number;
  minY: number;
  maxY: number;
  label?: string;
}

export interface CircleCollider {
  cx: number;
  cz: number;
  radius: number;
  minY: number;
  maxY: number;
  label?: string;
}

export interface WalkableSurface {
  cx: number;
  cz: number;
  halfW: number;
  halfD: number;
  cosR: number;
  sinR: number;
  /** Evaluates exact surface Y in local coordinates (lx ∈ [-halfW, halfW], lz ∈ [-halfD, halfD]). */
  evalY: (lx: number, lz: number) => number;
}

/**
 * Rock-solid World Collision & Walkable Deck/Bridge/Ramp Engine!
 * - Prevents Seal & Cat from EVER walking through buildings, fountains, trees, piers, rocks, or pillars.
 * - Supports oriented bounding boxes (OBBs), solid cylinders, elevated piers, sloped ramps, stairs,
 *   and arched stone canal bridges with smooth multi-pass wall-sliding!
 */
export class CollisionWorld {
  public readonly boxes: BoxCollider[] = [];
  public readonly circles: CircleCollider[] = [];
  public readonly surfaces: WalkableSurface[] = [];

  public addBox(
    cx: number,
    cz: number,
    width: number,
    depth: number,
    rotY = 0,
    minY = -5,
    maxY = 40,
    label?: string
  ): void {
    this.boxes.push({
      cx,
      cz,
      halfW: width * 0.5,
      halfD: depth * 0.5,
      // Exact Babylon.js left-handed rotation.y = rotY forward/inverse basis!
      cosR: Math.cos(rotY),
      sinR: Math.sin(rotY),
      minY,
      maxY,
      label,
    });
  }

  public addCircle(cx: number, cz: number, radius: number, minY = -5, maxY = 40, label?: string): void {
    this.circles.push({ cx, cz, radius, minY, maxY, label });
  }

  /** Flat elevated walkable platform (piers, station decks, railway viaduct, overlooks). */
  public addFlatDeck(cx: number, cz: number, width: number, depth: number, y: number, rotY = 0): void {
    this.surfaces.push({
      cx,
      cz,
      halfW: width * 0.5,
      halfD: depth * 0.5,
      cosR: Math.cos(rotY),
      sinR: Math.sin(rotY),
      evalY: () => y,
    });
  }

  /** Sloped walkable ramp or staircase along local Z (z = -halfD -> yAtNegZ, z = +halfD -> yAtPosZ). */
  public addRampZ(
    cx: number,
    cz: number,
    width: number,
    depth: number,
    yAtNegZ: number,
    yAtPosZ: number,
    rotY = 0
  ): void {
    const hd = depth * 0.5;
    this.surfaces.push({
      cx,
      cz,
      halfW: width * 0.5,
      halfD: hd,
      cosR: Math.cos(rotY),
      sinR: Math.sin(rotY),
      evalY: (_lx, lz) => {
        const t = Math.max(0, Math.min(1, (lz + hd) / depth));
        return yAtNegZ + (yAtPosZ - yAtNegZ) * t;
      },
    });
  }

  /** Parabolic arched stone bridge spanning along local X (e.g. Market Street <-> Bath Lane canal bridge!). */
  public addArchBridgeX(
    cx: number,
    cz: number,
    spanX: number,
    widthZ: number,
    baseY: number,
    archRise: number,
    rotY = 0
  ): void {
    const hw = spanX * 0.5;
    this.surfaces.push({
      cx,
      cz,
      halfW: hw,
      halfD: widthZ * 0.5,
      cosR: Math.cos(rotY),
      sinR: Math.sin(rotY),
      evalY: (lx) => {
        const u = Math.max(-1, Math.min(1, lx / hw));
        return baseY + archRise * (1 - u * u);
      },
    });
  }

  /**
   * Returns the highest walkable surface (terrain OR pier/bridge/ramp/stairs) reachable from currentY.
   */
  public getSupportHeight(x: number, z: number, currentY = 999): { y: number; onDeck: boolean } {
    const terrainY = getTerrainHeight(x, z);
    let bestY = terrainY;
    let onDeck = false;

    for (let i = 0; i < this.surfaces.length; i++) {
      const s = this.surfaces[i];
      const dx = x - s.cx;
      const dz = z - s.cz;
      const lx = dx * s.cosR - dz * s.sinR;
      const lz = dx * s.sinR + dz * s.cosR;
      if (Math.abs(lx) <= s.halfW + 0.15 && Math.abs(lz) <= s.halfD + 0.15) {
        const sy = s.evalY(lx, lz);
        // Step onto deck if player is above it or within comfortable step-up height (1.25m)
        if (sy > bestY && sy <= currentY + 1.35) {
          bestY = sy;
          onDeck = true;
        }
      }
    }
    return { y: bestY, onDeck };
  }

  /**
   * Resolves horizontal circle collisions against all solid OBBs and Cylinders with smooth wall sliding!
   */
  public resolveHorizontal(
    x: number,
    z: number,
    y: number,
    radius: number
  ): { x: number; z: number; hit: boolean } {
    let rx = x;
    let rz = z;
    let hit = false;
    const footY = y + 0.2;
    const headY = y + 1.35;

    for (let iter = 0; iter < 3; iter++) {
      let moved = false;

      // 1. Oriented Box Colliders (Buildings, Seawalls, Pillars, Crates, Benches)
      for (let i = 0; i < this.boxes.length; i++) {
        const b = this.boxes[i];
        if (headY < b.minY || footY > b.maxY) continue;

        const dx = rx - b.cx;
        const dz = rz - b.cz;
        // Quick broadphase reject
        const maxExtent = b.halfW + b.halfD + radius;
        if (Math.abs(dx) > maxExtent || Math.abs(dz) > maxExtent) continue;

        // Transform to box local space
        const lx = dx * b.cosR - dz * b.sinR;
        const lz = dx * b.sinR + dz * b.cosR;

        // Closest point on box AABB to circle center
        const clampedX = Math.max(-b.halfW, Math.min(b.halfW, lx));
        const clampedZ = Math.max(-b.halfD, Math.min(b.halfD, lz));
        let sepX = lx - clampedX;
        let sepZ = lz - clampedZ;
        const distSq = sepX * sepX + sepZ * sepZ;

        if (distSq < radius * radius) {
          let pushLx = 0;
          let pushLz = 0;
          if (distSq > 1e-6) {
            const dist = Math.sqrt(distSq);
            const overlap = radius - dist;
            pushLx = (sepX / dist) * overlap;
            pushLz = (sepZ / dist) * overlap;
          } else {
            // Center is strictly inside box: eject along shallowest axis
            const penX = b.halfW - Math.abs(lx) + radius;
            const penZ = b.halfD - Math.abs(lz) + radius;
            if (penX < penZ) {
              pushLx = lx >= 0 ? penX : -penX;
            } else {
              pushLz = lz >= 0 ? penZ : -penZ;
            }
          }
          // Rotate push back to world space (inverse of -rotY is +rotY => cosR, -sinR)
          rx += pushLx * b.cosR + pushLz * b.sinR;
          rz += -pushLx * b.sinR + pushLz * b.cosR;
          hit = true;
          moved = true;
        }
      }

      // 2. Circle Colliders (Fountain, Trees, Lamp Posts, Clock Tower, Lighthouse, Carousel)
      for (let i = 0; i < this.circles.length; i++) {
        const c = this.circles[i];
        if (headY < c.minY || footY > c.maxY) continue;
        const dx = rx - c.cx;
        const dz = rz - c.cz;
        const minDist = radius + c.radius;
        const distSq = dx * dx + dz * dz;
        if (distSq < minDist * minDist) {
          const dist = Math.sqrt(distSq);
          if (dist > 1e-5) {
            const push = minDist - dist;
            rx += (dx / dist) * push;
            rz += (dz / dist) * push;
          } else {
            rx += minDist;
          }
          hit = true;
          moved = true;
        }
      }

      if (!moved) break;
    }

    return { x: rx, z: rz, hit };
  }
}
