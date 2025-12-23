import { Vec2 } from './vec2';
import { Ray } from './ray';
import { rayBoxIntersect } from './boxIntersect';

/**
 * Calculate distance from a point to a line segment
 */
export function distancePointToSegment(p: Vec2, a: Vec2, b: Vec2): number {
  const ab = b.sub(a);
  const ap = p.sub(a);
  const ab2 = ab.dot(ab);
  
  if (ab2 < 1e-9) {
    // Degenerate segment (zero length)
    return p.sub(a).len();
  }
  
  const t = Math.max(0, Math.min(1, ap.dot(ab) / ab2));
  const proj = a.add(ab.mul(t));
  
  return p.sub(proj).len();
}

/**
 * Check if ray path intersects lens with tolerance (forgiving near-misses)
 * @param rayStart Starting point of ray segment
 * @param rayEnd Ending point of ray segment
 * @param lensCenter Center of lens
 * @param lensWidth Width of lens
 * @param lensHeight Height of lens
 * @param lensRotation Rotation angle in degrees
 * @returns Object with intersection status, distance, and tolerance info
 */
export function rayIntersectsLensTolerant(
  rayStart: Vec2,
  rayEnd: Vec2,
  lensCenter: Vec2,
  lensWidth: number,
  lensHeight: number,
  lensRotation: number
): { intersects: boolean; distance: number; tolerance: number; isNearMiss: boolean } {
  // Create ray for the segment
  const rayDir = rayEnd.sub(rayStart).norm();
  const ray = new Ray(rayStart, rayDir);
  
  // Exact intersection check
  const exactHit = rayBoxIntersect(ray, lensCenter, lensWidth, lensHeight, lensRotation);
  
  if (exactHit && exactHit.distance > 1e-6) {
    return {
      intersects: true,
      distance: 0,
      tolerance: 0,
      isNearMiss: false,
    };
  }
  
  // Tolerant check: distance from lens center to ray segment
  // Use half diagonal as effective radius
  const lensRadius = Math.sqrt(lensWidth * lensWidth + lensHeight * lensHeight) / 2;
  const dist = distancePointToSegment(lensCenter, rayStart, rayEnd);
  
  // Forgiving threshold: min 8px or 12% of lens size
  const TOL = Math.max(8, lensRadius * 0.12);
  const isNearMiss = dist <= lensRadius + TOL && dist > lensRadius;
  
  return {
    intersects: dist <= lensRadius + TOL,
    distance: dist,
    tolerance: TOL,
    isNearMiss,
  };
}

/**
 * Find closest point on ray segment to a target point
 */
export function closestPointOnSegment(p: Vec2, a: Vec2, b: Vec2): Vec2 {
  const ab = b.sub(a);
  const ap = p.sub(a);
  const ab2 = ab.dot(ab);
  
  if (ab2 < 1e-9) return a; // Degenerate segment
  
  const t = Math.max(0, Math.min(1, ap.dot(ab) / ab2));
  return a.add(ab.mul(t));
}

