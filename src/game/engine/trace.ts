import { Vec2 } from '../geometry/vec2';
import { Ray } from '../geometry/ray';
import { raySegment, rayCircle } from '../geometry/intersections';
import { reflect } from '../physics/reflection';
import { refract } from '../physics/refraction';
import { SceneObject, Source, Mirror, Boundary, Target, LensObject, PrismObject } from './scene';

/**
 * Beam path result
 */
export interface BeamPath {
  points: Vec2[];
  segments: Array<{
    start: Vec2;
    end: Vec2;
    color: string;
  }>;
  events: Array<{
    type: 'reflection' | 'refraction' | 'TIR' | 'hit';
    point: Vec2;
    normal?: Vec2;
    incidentAngle?: number;
    reflectedAngle?: number;
    headingIn?: number; // Debug: heading angle (0-360°)
    headingOut?: number; // Debug: heading angle (0-360°)
  }>;
  hitTarget?: boolean;
  lastAngles?: {
    in: number;
    out: number;
    lawOK?: boolean; // True if |θᵢ - θᵣ| < 0.5°
  };
}

const EPSILON = 1e-6; // Small epsilon for numerical stability
const MAX_BOUNCES = 8; // Deterministic max bounces

/**
 * Math helpers
 */
const toDeg = (r: number) => r * 180 / Math.PI;
const clampCos = (x: number) => Math.max(-1, Math.min(1, x));

/**
 * Compute angle between direction vector and normal (in degrees)
 * Returns angle of incidence/reflection measured from the normal (0-90°)
 * This ensures θᵢ ≈ θᵣ when displayed
 */
function angleToNormal(dir: Vec2, normal: Vec2): number {
  const n = normal.norm();
  const d = dir.norm();
  const cos = clampCos(Math.abs(d.dot(n))); // Use absolute value
  // Angle from 0° to 90° measured from normal
  return toDeg(Math.acos(cos));
}

/**
 * Get heading angle of a vector (0-360°)
 * For debug purposes only
 */
function headingDeg(v: Vec2): number {
  const angle = Math.atan2(v.y, v.x) * 180 / Math.PI;
  return angle < 0 ? angle + 360 : angle;
}

/**
 * Ensure normal points toward incoming ray (so dot product is negative)
 */
function chooseNormalFacingRay(normal: Vec2, rayDir: Vec2): Vec2 {
  const n = normal.norm();
  // If dot product is positive, normal points away from ray, flip it
  if (n.dot(rayDir) > 0) {
    return n.mul(-1);
  }
  return n;
}

/**
 * Check if a line segment hits a circle
 * Returns true if any point on the segment is within radius r of center c
 */
function segmentHitsCircle(a: Vec2, b: Vec2, c: Vec2, r: number): boolean {
  const ab = b.sub(a);
  const ac = c.sub(a);
  const abDotAb = ab.dot(ab);
  
  if (abDotAb < 1e-10) {
    // Degenerate segment (a and b are same point)
    const dx = a.x - c.x;
    const dy = a.y - c.y;
    return (dx * dx + dy * dy) <= (r + 6) * (r + 6);
  }
  
  // Find closest point on segment to circle center
  const t = Math.max(0, Math.min(1, ac.dot(ab) / abDotAb));
  const closest = a.add(ab.mul(t));
  
  const dx = closest.x - c.x;
  const dy = closest.y - c.y;
  return (dx * dx + dy * dy) <= (r + 6) * (r + 6);
}

/**
 * Check if any segment in the path hits the target
 * Uses closest-point-to-circle method for accurate detection
 */
function pathHitsTarget(path: Vec2[], target: Target): boolean {
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i];
    const b = path[i + 1];
    const c = target.c;
    const r = target.r;
    
    // Calculate closest point on segment to circle center
    const ab = b.sub(a);
    const ac = c.sub(a);
    const abLenSq = ab.dot(ab);
    
    if (abLenSq < 1e-10) {
      // Degenerate segment, check point distance
      const dx = a.x - c.x;
      const dy = a.y - c.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= (r + 6) * (r + 6)) return true;
      continue;
    }
    
    // Parameter t clamped to [0, 1] for closest point on segment
    const t = Math.max(0, Math.min(1, ac.dot(ab) / abLenSq));
    const closest = a.add(ab.mul(t));
    
    // Distance from closest point to circle center
    const dx = closest.x - c.x;
    const dy = closest.y - c.y;
    const distSq = dx * dx + dy * dy;
    
    // Check if within tolerance (r + 6)
    if (distSq <= (r + 6) * (r + 6)) {
      return true;
    }
  }
  return false;
}

/**
 * Trace ray through reflective scene (mirrors only)
 */
export function traceReflective(
  source: Source,
  mirrors: Mirror[],
  target?: Target,
  bounds?: { width: number; height: number }
): BeamPath {
  const points: Vec2[] = [source.p];
  const segments: BeamPath['segments'] = [];
  const events: BeamPath['events'] = [];
  
  let currentRay = new Ray(source.p, source.dir.norm());
  let hitTargetFlag = false;
  
  for (let bounce = 0; bounce < MAX_BOUNCES; bounce++) {
    let nearestHit: { t: number; point: Vec2; normal: Vec2; distance: number } | null = null;
    let nearestMirror: Mirror | null = null;
    let minDist = Infinity;
    
    // Find nearest mirror intersection
    for (const mirror of mirrors) {
      const hit = raySegment(currentRay, mirror.a, mirror.b);
      if (hit && hit.distance < minDist && hit.distance > EPSILON) {
        nearestHit = hit;
        nearestMirror = mirror;
        minDist = hit.distance;
      }
    }
    
    // Check if ray hits target before hitting mirror (with 12px tolerance)
    if (target) {
      const HIT_RADIUS = 12; // px tolerance for target hit
      const targetHit = rayCircle(currentRay, target.c, target.r + HIT_RADIUS);
      if (targetHit && (!nearestHit || targetHit.t < nearestHit.t)) {
        // Ray hits target - use actual hit point or target center
        const hitPoint = targetHit.point || target.c;
        points.push(hitPoint);
        segments.push({
          start: currentRay.p,
          end: hitPoint,
          color: bounce === 0 ? '#fbbf24' : '#22d3ee',
        });
        hitTargetFlag = true;
        break;
      }
    }
    
    // Check bounds if no mirror hit
    if (!nearestHit && bounds) {
      const tX = currentRay.dir.x !== 0 
        ? (currentRay.dir.x > 0 ? (bounds.width - currentRay.p.x) : -currentRay.p.x) / currentRay.dir.x
        : Infinity;
      const tY = currentRay.dir.y !== 0
        ? (currentRay.dir.y > 0 ? (bounds.height - currentRay.p.y) : -currentRay.p.y) / currentRay.dir.y
        : Infinity;
      
      const t = Math.min(tX, tY);
      if (t > 0 && t < 1000) {
        const endPoint = currentRay.at(t);
        points.push(endPoint);
        segments.push({
          start: currentRay.p,
          end: endPoint,
          color: bounce === 0 ? '#fbbf24' : '#22d3ee',
        });
        break;
      }
    }
    
    // No intersection found
    if (!nearestHit) break;
    
    // Ensure normal points toward incoming ray
    let normal = chooseNormalFacingRay(nearestHit.normal, currentRay.dir);
    const normalNorm = normal.norm();
    const dirNorm = currentRay.dir.norm();
    
    // Back-face culling: only reflect if ray is approaching the front face
    // Check: dot(dir, normal) should be < -EPS (ray approaching front)
    if (dirNorm.dot(normalNorm) >= -1e-4) {
      // Ray is not approaching front face, skip this mirror
      break;
    }
    
    // Check for grazing incidence and clamp if needed
    const dotProduct = dirNorm.dot(normalNorm);
    const GRAZING_THRESHOLD = Math.cos(89 * Math.PI / 180); // cos(89°) ≈ 0.017
    
    if (Math.abs(dotProduct) < GRAZING_THRESHOLD) {
      // Too grazing - clamp to 89° max to avoid weird skims
      const clampedDot = Math.sign(dotProduct) * GRAZING_THRESHOLD;
      const perpComponent = dirNorm.sub(normalNorm.mul(dotProduct));
      const clampedComponent = normalNorm.mul(clampedDot);
      const clampedDir = perpComponent.add(clampedComponent).norm();
      // Update currentRay with clamped direction for this bounce
      currentRay = new Ray(currentRay.p, clampedDir);
      normal = normalNorm; // Use normalized normal
    } else {
      normal = normalNorm; // Use normalized normal
    }
    
    // Compute angles relative to normal (for display: θᵢ ≈ θᵣ)
    const thetaIn = angleToNormal(currentRay.dir.norm(), normal);
    
    // Compute reflection using robust formula
    const reflectedDir = reflect(currentRay.dir, normal);
    const thetaOut = angleToNormal(reflectedDir, normal);
    
    // For debug: heading angles (optional)
    const headingIn = headingDeg(currentRay.dir);
    const headingOut = headingDeg(reflectedDir);
    
    // Add hit point to path
    points.push(nearestHit.point);
    segments.push({
      start: currentRay.p,
      end: nearestHit.point,
      color: bounce === 0 ? '#fbbf24' : '#22d3ee',
    });
    
    events.push({
      type: 'reflection',
      point: nearestHit.point,
      normal: normal,
      incidentAngle: thetaIn,
      reflectedAngle: thetaOut,
      headingIn: headingIn, // Debug
      headingOut: headingOut, // Debug
    });
    
    // Update ray position with small offset to avoid self-intersection
    // Use HIT_TOLERANCE (0.5px) instead of EPSILON for visual offset
    const HIT_TOLERANCE = 0.5;
    currentRay = new Ray(
      nearestHit.point.add(reflectedDir.mul(HIT_TOLERANCE)),
      reflectedDir.norm()
    );
    
    // Check if reflected ray will hit target on next iteration
    // Trace the reflected ray forward to see if it intersects target (with 12px tolerance)
    if (target) {
      const HIT_RADIUS = 12; // px tolerance for target hit
      const targetHit = rayCircle(currentRay, target.c, target.r + HIT_RADIUS);
      if (targetHit && targetHit.t > 0) {
        // Reflected ray will hit target
        const targetPoint = targetHit.point || currentRay.at(targetHit.t);
        points.push(targetPoint);
        segments.push({
          start: currentRay.p,
          end: targetPoint,
          color: '#22d3ee',
        });
        hitTargetFlag = true;
        break;
      }
    }
  }
  
  // Check if any segment in the path hits the target
  if (target && !hitTargetFlag) {
    hitTargetFlag = pathHitsTarget(points, target);
  }
  
  // Store last angles from the most recent reflection event
  const lastReflectionEvent = events.filter(e => e.type === 'reflection').pop();
  const lastAngles = lastReflectionEvent && lastReflectionEvent.incidentAngle !== undefined
    ? {
        in: lastReflectionEvent.incidentAngle,
        out: lastReflectionEvent.reflectedAngle || lastReflectionEvent.incidentAngle,
        lawOK: Math.abs((lastReflectionEvent.incidentAngle || 0) - (lastReflectionEvent.reflectedAngle || 0)) < 0.5,
      }
    : undefined;
  
  return { points, segments, events, hitTarget: hitTargetFlag, lastAngles };
}

/**
 * Trace ray through refractive scene (boundaries with Snell's law)
 */
export function traceRefractive(
  source: Source,
  boundaries: Boundary[],
  target?: Target,
  bounds?: { width: number; height: number }
): BeamPath {
  const points: Vec2[] = [source.p];
  const segments: BeamPath['segments'] = [];
  const events: BeamPath['events'] = [];
  
  let currentRay = new Ray(source.p, source.dir);
  let currentN = 1.0003; // Air
  let bounces = 0;
  let hitTarget = false;
  
  while (bounces < MAX_BOUNCES) {
    let nearestHit: { t: number; point: Vec2; normal: Vec2; distance: number } | null = null;
    let nearestBoundary: Boundary | null = null;
    
    // Find nearest boundary intersection
    for (const boundary of boundaries) {
      const hit = raySegment(currentRay, boundary.a, boundary.b);
      if (hit && (!nearestHit || hit.t < nearestHit.t)) {
        nearestHit = hit;
        nearestBoundary = boundary;
      }
    }
    
    // Check bounds
    if (bounds && !nearestHit) {
      const tX = currentRay.dir.x !== 0
        ? (currentRay.dir.x > 0 ? (bounds.width - currentRay.p.x) : -currentRay.p.x) / currentRay.dir.x
        : Infinity;
      const tY = currentRay.dir.y !== 0
        ? (currentRay.dir.y > 0 ? (bounds.height - currentRay.p.y) : -currentRay.p.y) / currentRay.dir.y
        : Infinity;
      
      const t = Math.min(tX, tY);
      if (t > 0 && t < 1000) {
        points.push(currentRay.at(t));
        segments.push({
          start: currentRay.p,
          end: currentRay.at(t),
          color: '#06b6d4',
        });
        break;
      }
    }
    
    if (!nearestHit || !nearestBoundary) break;
    
    // Determine which side we're on
    const toHit = nearestHit.point.sub(currentRay.p);
    const entering = toHit.dot(nearestBoundary.b.sub(nearestBoundary.a).perp()) < 0;
    
    const n1 = entering ? nearestBoundary.n1 : nearestBoundary.n2;
    const n2 = entering ? nearestBoundary.n2 : nearestBoundary.n1;
    
    // Add hit point
    points.push(nearestHit.point);
    segments.push({
      start: currentRay.p,
      end: nearestHit.point,
      color: bounces === 0 ? '#fbbf24' : '#a78bfa',
    });
    
    // Refract (or reflect if TIR)
    const refracted = refract(currentRay.dir, nearestHit.normal, n1, n2);
    
    if (refracted.tir) {
      // Total Internal Reflection
      events.push({
        type: 'TIR',
        point: nearestHit.point,
        normal: nearestHit.normal,
        incidentAngle: angleToNormal(currentRay.dir.norm(), nearestHit.normal),
      });
      currentRay = new Ray(
        nearestHit.point.add(refracted.dir.mul(EPSILON)),
        refracted.dir
      );
    } else {
      // Normal refraction
      const thetaIn = angleToNormal(currentRay.dir.norm(), nearestHit.normal);
      const thetaOut = angleToNormal(refracted.dir, nearestHit.normal);
      events.push({
        type: 'refraction',
        point: nearestHit.point,
        normal: nearestHit.normal,
        incidentAngle: thetaIn,
        reflectedAngle: thetaOut, // Reusing field name for refracted angle
      });
      currentRay = new Ray(
        nearestHit.point.add(refracted.dir.mul(EPSILON)),
        refracted.dir
      );
      currentN = n2;
    }
    
    // Check target
    if (target) {
      const hit = rayCircle(currentRay, target.c, target.r + 6);
      if (hit && hit.t <= nearestHit.t + 1e-3) {
        hitTarget = true;
        break;
      }
    }
    
    bounces++;
  }
  
  return { points, segments, events, hitTarget };
}

/**
 * Trace through lens scene
 */
export function traceLens(
  source: Source,
  lenses: LensObject[],
  target?: Target,
  bounds?: { width: number; height: number }
): BeamPath {
  // Simplified: trace through lens boundaries as refractive surfaces
  const boundaries: Boundary[] = lenses.map(lens => {
    // Create boundary from lens center and angle
    const perp = Vec2.fromAngle(lens.angle + Math.PI / 2, 100);
    return {
      type: 'boundary' as const,
      a: lens.center.add(perp),
      b: lens.center.sub(perp),
      n1: 1.0003,
      n2: 1.5, // Glass
    };
  });
  
  return traceRefractive(source, boundaries, target, bounds);
}

/**
 * Trace through prism scene (returns R/G/B paths)
 */
export function tracePrism(
  source: Source,
  prism: PrismObject,
  target?: Target,
  bounds?: { width: number; height: number }
): BeamPath[] {
  // Get vertices as boundaries
  const vertices = prism.vertices;
  const boundaries: Boundary[] = [];
  
  for (let i = 0; i < vertices.length; i++) {
    const a = vertices[i];
    const b = vertices[(i + 1) % vertices.length];
    boundaries.push({
      type: 'boundary' as const,
      a,
      b,
      n1: 1.0003, // Air
      n2: 1.5,    // Glass (will use wavelength-specific later)
    });
  }
  
  // Trace three paths for R/G/B with different refractive indices
  const wavelengths = [
    { wl: 0.700, color: '#ef4444', n: 1.5148 }, // Red
    { wl: 0.546, color: '#22c55e', n: 1.5187 }, // Green
    { wl: 0.435, color: '#3b82f6', n: 1.5266 }, // Blue
  ];
  
  return wavelengths.map(({ color, n }) => {
    // Use wavelength-specific refractive index
    const customBoundaries = boundaries.map(b => ({
      ...b,
      n2: n,
    }));
    
    const path = traceRefractive(source, customBoundaries, target, bounds);
    
    // Update colors
    path.segments = path.segments.map(s => ({ ...s, color }));
    
    return path;
  });
}
