/**
 * Lens capsule intersection helper
 * Checks if a ray segment actually passes through the lens body (capsule shape)
 * This is essential for Lens Factory to properly detect intersections
 * Uses box intersection for rectangular lenses (primary method)
 */

import { Vec2 } from '../geometry/vec2';
import { Ray } from '../geometry/ray';
import { rayBoxIntersect } from '../geometry/boxIntersect';

export interface LensCapsule {
  center: Vec2;
  angleRad: number; // Lens axis direction in radians
  lengthPx: number; // Length along axis (width for rectangular lens)
  radiusPx: number; // Half-height (for rounded capsule ends)
}

export interface CapsuleIntersection {
  hit: boolean;
  point?: Vec2; // Entry point on capsule
  normal?: Vec2; // Outward normal at entry
  t?: number; // Parameter along ray segment (0-1)
}

/**
 * Build lens capsule from lens geometry
 */
export function buildLensCapsule(
  center: Vec2,
  angleRad: number,
  widthPx: number,
  heightPx: number
): LensCapsule {
  return {
    center,
    angleRad,
    lengthPx: widthPx,
    radiusPx: heightPx / 2, // Half-height becomes capsule radius
  };
}

/**
 * Intersect ray segment with lens capsule (rounded rectangle)
 * PRIMARY METHOD: Uses box intersection for rectangular lenses
 * This is the correct approach for Lens Factory rectangular lenses
 * 
 * @param rayStart Starting point of ray segment
 * @param rayEnd Ending point of ray segment  
 * @param capsule Lens capsule definition
 * @returns Intersection result with entry point and normal
 */
export function rayIntersectsLensCapsule(
  rayStart: Vec2,
  rayEnd: Vec2,
  capsule: LensCapsule
): CapsuleIntersection {
  // Use box intersection for rectangular lenses (most accurate for Lens Factory)
  const rayDir = rayEnd.sub(rayStart);
  const rayLen = rayDir.len();
  if (rayLen < 1e-6) {
    return { hit: false };
  }
  const rayDirNorm = rayDir.norm();
  const ray = new Ray(rayStart, rayDirNorm);
  
  // Convert rotation from radians to degrees
  const rotationDeg = (capsule.angleRad * 180) / Math.PI;
  
  // Use box intersection - this correctly handles rotated rectangular lenses
  // boxHit.t is in ray direction units (distance along ray)
  const boxHit = rayBoxIntersect(ray, capsule.center, capsule.lengthPx, capsule.radiusPx * 2, rotationDeg);
  
  // Check if intersection is valid and within the ray segment bounds
  if (boxHit && boxHit.isEntry && boxHit.t > 0 && boxHit.t <= rayLen + 10) {
    // Allow small tolerance (10px) for edge cases
    // Valid entry intersection
    // Normal should point toward incoming ray (for refraction formula)
    let normal = boxHit.normal;
    // Ensure normal opposes incoming ray direction (points toward ray)
    if (rayDirNorm.dot(normal) > 0) {
      normal = normal.mul(-1);
    }
    
    return {
      hit: true,
      point: boxHit.point,
      normal: normal,
      t: boxHit.t / rayLen,
    };
  }
  
  // No intersection
  return { hit: false };
}
