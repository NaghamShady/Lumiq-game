import { Vec2 } from './vec2';
import { Ray } from './ray';

const EPSILON = 1e-6; // Small epsilon for numerical stability
const HIT_TOLERANCE = 0.5; // Small offset to avoid self-intersection
const NEAR_MISS_TOLERANCE = 4.0; // Distance threshold for near-miss detection (px)

/**
 * Intersection result for ray-segment collision
 */
export interface RaySegmentHit {
  t: number;        // Distance along ray (t > 0)
  point: Vec2;       // Intersection point
  normal: Vec2;      // Normal vector (points toward ray)
  distance: number;  // Distance from ray origin
}

/**
 * Intersect ray with line segment
 * Returns nearest positive t only
 * Uses cross product method for accurate intersection
 */
export function raySegment(ray: Ray, a: Vec2, b: Vec2): RaySegmentHit | null {
  const v1 = ray.p.sub(a);  // Vector from segment start to ray origin
  const v2 = b.sub(a);      // Segment vector
  const v3 = new Vec2(-ray.dir.y, ray.dir.x); // Perpendicular to ray direction (left normal)
  
  // Cross product for 2D: a.x * b.y - a.y * b.x
  const cross2D = (a: Vec2, b: Vec2) => a.x * b.y - a.y * b.x;
  
  const dot = v2.dot(v3);
  
  // Parallel check: if dot product is near zero, ray and segment are parallel
  if (Math.abs(dot) < 1e-6) return null;
  
  // Calculate t1 (distance along ray) and t2 (position along segment 0..1)
  const t1 = cross2D(v2, v1) / dot;  // Distance along ray
  const t2 = v1.dot(v3) / dot;       // Position along segment (0 = start, 1 = end)
  
  // Check if intersection is valid (t must be >= EPSILON to avoid self-intersection)
  if (t1 < EPSILON) return null;
  
  // Calculate normal (perpendicular to segment, pointing toward incoming ray)
  // v2 is segment direction (a -> b)
  // Perpendicular is (-v2.y, v2.x) - rotates 90° counterclockwise
  const segPerp = new Vec2(-v2.y, v2.x).norm(); // Perpendicular to segment (left side)
  
  // Allow slight extension beyond segment bounds for near-miss tolerance
  // Use EPSILON for u bounds: u ∈ [-EPSILON, 1+EPSILON]
  const tolerance = NEAR_MISS_TOLERANCE / Math.max(ray.dir.len(), 1e-6);
  if (t2 < -EPSILON || t2 > 1 + EPSILON) {
    // Check for near-miss: if ray passes very close to segment endpoints
    const distToA = Math.hypot(v1.x, v1.y);
    const distToB = ray.p.sub(b).len();
    const minDist = Math.min(distToA, distToB);
    
    if (minDist > NEAR_MISS_TOLERANCE) {
      return null; // Not a near-miss, reject
    }
    // Near-miss: snap to nearest endpoint
    const snapPoint = minDist === distToA ? a : b;
    const snapT = ray.p.sub(snapPoint).dot(ray.dir);
    if (snapT > EPSILON) {
      return {
        t: snapT,
        point: snapPoint,
        normal: segPerp,
        distance: snapT,
      };
    }
    return null;
  }
  
  // Calculate intersection point
  const point = ray.p.add(ray.dir.mul(t1));
  
  // Choose normal direction: normal should point TOWARD the incoming ray
  // For reflection formula r = i - 2(i·n)n to work, we need n pointing toward i
  // If segPerp.dot(ray.dir) > 0, segPerp points toward ray, use it
  // If segPerp.dot(ray.dir) < 0, segPerp points away, flip it
  let normal = segPerp;
  if (segPerp.dot(ray.dir) < 0) {
    normal = segPerp.mul(-1); // Flip to point toward ray
  }
  
  return {
    t: t1,
    point,
    normal,
    distance: t1,
  };
}

/**
 * Intersect ray with infinite line
 */
export function rayLine(ray: Ray, a: Vec2, b: Vec2): { t: number; point: Vec2 } | null {
  const seg = b.sub(a);
  const segLen = seg.len();
  
  if (segLen < 1e-6) return null;
  
  const segDir = seg.norm();
  const segPerp = segDir.perp();
  
  const toRay = ray.p.sub(a);
  const dist = toRay.dot(segPerp);
  
  // If ray is parallel to line
  if (Math.abs(dist) < 1e-6) return null;
  
  // Project toRay onto segment direction
  const u = toRay.dot(segDir);
  const hitPoint = a.add(segDir.mul(u));
  
  const toHit = hitPoint.sub(ray.p);
  const t = toHit.dot(ray.dir);
  
  if (t < 1e-3) return null;
  
  return { t, point: hitPoint };
}

/**
 * Intersect ray with circle
 */
export function rayCircle(ray: Ray, center: Vec2, radius: number): { t: number; point: Vec2 } | null {
  const toCenter = center.sub(ray.p);
  const proj = toCenter.dot(ray.dir);
  
  if (proj < 0) return null; // Circle is behind ray
  
  const projPoint = ray.p.add(ray.dir.mul(proj));
  const distToCenter = projPoint.sub(center).len();
  
  if (distToCenter > radius) return null;
  
  // Calculate intersection distance
  const h = Math.sqrt(radius * radius - distToCenter * distToCenter);
  const t = proj - h;
  
  if (t < 1e-3) return null;
  
  return { t, point: ray.at(t) };
}
