// Re-export public API from game/physics and game/engine

// Import for use in simulateLightPath (must be before exports)
import { Vec2 } from '../game/geometry/vec2';
import { Ray } from '../game/geometry/ray';
import { traceReflective } from '../game/engine/trace';
import { traceLensMixed } from '../game/engine/traceLens';
import type { Source, Mirror, Target } from '../game/engine/scene';
import type { LensElement } from '../game/engine/traceLens';
import { rayIntersectsLensTolerant } from '../game/geometry/tolerance';
import { traceThroughLens, computeFocalLength, type LensGeometry } from '../game/physics/lens';
import { computeImagePoint } from '../game/physics/thinLens';
import { buildLensCapsule, rayIntersectsLensCapsule } from '../game/physics/lensCapsule';
import { getLevelTheme } from './levelThemes';

// Geometry
export { Vec2 } from '../game/geometry/vec2';
export { Ray } from '../game/geometry/ray';
export { raySegment, rayLine, rayCircle } from '../game/geometry/intersections';
export type { RaySegmentHit } from '../game/geometry/intersections';

// Angle utilities (for use in UI and other modules)
export function angleToNormal(dir: { x: number; y: number }, normal: { x: number; y: number }): number {
  const clampCos = (x: number) => Math.max(-1, Math.min(1, x));
  const toDeg = (r: number) => r * 180 / Math.PI;
  
  const dx = dir.x;
  const dy = dir.y;
  const nx = normal.x;
  const ny = normal.y;
  const len = Math.sqrt(dx * dx + dy * dy);
  const nlen = Math.sqrt(nx * nx + ny * ny);
  
  if (len < 1e-10 || nlen < 1e-10) return 0;
  
  const cos = clampCos(Math.abs((dx * nx + dy * ny) / (len * nlen)));
  return toDeg(Math.acos(cos));
}

export function headingDeg(v: { x: number; y: number }): number {
  const angle = Math.atan2(v.y, v.x) * 180 / Math.PI;
  return angle < 0 ? angle + 360 : angle;
}

/**
 * Compute normal vector needed for reflection to hit target
 * Given incident direction d and target direction r̂ from hitpoint to target,
 * compute the surface normal n̂ such that reflect(d, n̂) = r̂
 */
export function computeNormalToHit(d: { x: number; y: number }, rhat: { x: number; y: number }): { x: number; y: number } {
  const dx = d.x;
  const dy = d.y;
  const rx = rhat.x;
  const ry = rhat.y;
  
  // Normalize inputs
  const dlen = Math.sqrt(dx * dx + dy * dy);
  const rlen = Math.sqrt(rx * rx + ry * ry);
  
  if (dlen < 1e-10 || rlen < 1e-10) {
    return { x: 0, y: -1 }; // Default normal
  }
  
  const dNorm = { x: dx / dlen, y: dy / dlen };
  const rNorm = { x: rx / rlen, y: ry / rlen };
  
  // From reflection formula: r = d - 2(d·n)n
  // Solving for n: d - r = 2(d·n)n, so n ∝ normalize(d - r)
  const n = {
    x: dNorm.x - rNorm.x,
    y: dNorm.y - rNorm.y,
  };
  
  const nlen = Math.sqrt(n.x * n.x + n.y * n.y);
  if (nlen < 1e-10) {
    // d and r are parallel/antiparallel, use perpendicular to d
    return { x: -dNorm.y, y: dNorm.x };
  }
  
  const nNorm = { x: n.x / nlen, y: n.y / nlen };
  
  // Choose normal that faces the ray (dot product should be negative)
  const dot = dNorm.x * nNorm.x + dNorm.y * nNorm.y;
  if (dot > 0) {
    return { x: -nNorm.x, y: -nNorm.y };
  }
  
  return nNorm;
}

/**
 * Find closest point on line segment [a, b] to point c
 * Returns the closest point and parameter t (0-1)
 */
export function closestPointOnSegment(
  a: Point,
  b: Point,
  c: Point
): { point: Point; t: number; distance: number } {
  const ab = { x: b.x - a.x, y: b.y - a.y };
  const ac = { x: c.x - a.x, y: c.y - a.y };
  const abDotAb = ab.x * ab.x + ab.y * ab.y;
  
  if (abDotAb < 1e-10) {
    // Degenerate segment
    return { point: a, t: 0, distance: distance(a, c) };
  }
  
  const t = Math.max(0, Math.min(1, (ac.x * ab.x + ac.y * ab.y) / abDotAb));
  const closest = {
    x: a.x + ab.x * t,
    y: a.y + ab.y * t,
  };
  
  return {
    point: closest,
    t,
    distance: distance(closest, c),
  };
}

// Physics
export { reflect } from '../game/physics/reflection';
export { refract } from '../game/physics/refraction';
export { cauchyIndex, getRGBIndices, WAVELENGTHS } from '../game/physics/prism';
export type { Prism } from '../game/physics/prism';
export { computeFocalLength, traceThroughLens } from '../game/physics/lens';
export type { LensGeometry, LensType } from '../game/physics/lens';

// Engine
export { traceReflective, traceRefractive, traceLens, tracePrism } from '../game/engine/trace';
export { traceLensMixed } from '../game/engine/traceLens';
export type { LensElement } from '../game/engine/traceLens';
export type { BeamPath } from '../game/engine/trace';
export type { SceneObject, Mirror, Boundary, LensObject, PrismObject, Target, Source } from '../game/engine/scene';
export { mirrorLabLevels, refractionBayLevels, prismGardenLevels } from '../game/engine/levels';

// Legacy API for backward compatibility
export interface Point {
  x: number;
  y: number;
}

export interface Vector {
  x: number;
  y: number;
}

export interface OpticalElement {
  id: string;
  type: 'mirror' | 'lens' | 'prism' | 'block';
  position: Point;
  angle: number; // in degrees
  properties?: {
    refractiveIndex?: number;
    focalLength?: number;
    width?: number;
    height?: number;
    // Curved lens properties
    lensType?: 'biconvex' | 'biconcave' | 'planoconvex' | 'planoconcave';
    r1?: number; // Radius of curvature of first surface
    r2?: number; // Radius of curvature of second surface
    thickness?: number; // Lens thickness
    diameter?: number; // Lens diameter
    nLens?: number; // Lens material refractive index
    // Prism properties
    prismMaterial?: 'crown' | 'flint' | 'diamond';
    apexAngleDeg?: number; // Apex angle in degrees (default 60)
    prismWidth?: number; // Prism width/height (default 120)
  };
}

export interface LightRay {
  origin: Point;
  direction: Vector;
  color: string;
  intensity?: number;
}

export interface InteractionEvent {
  type: 'reflection' | 'refraction' | 'TIR' | 'target_hit';
  position: Point;
  elementId?: string;
  incidentAngle?: number;
  exitAngle?: number;
  reflectedAngle?: number;
  refractedAngle?: number;
  normal?: Vector;
  refractiveIndex?: number;
}

export interface SimulationResult {
  path: Point[];
  hitTarget: boolean;
  angles: number[];
  segments: Array<{
    start: Point;
    end: Point;
    type: 'incident' | 'reflected' | 'refracted' | 'dispersed';
    color: string;
  }>;
  reflectionCount: number;
  refractionCount: number;
  totalPathLength: number;
  events: InteractionEvent[];
  warnings: string[];
  // Prism Garden: multi-wavelength ray paths with color band information
  rayPaths?: Array<{
    band: string;
    color: string;
    hitTarget?: boolean;
  }>;
}

const EPSILON = 0.75;
const MIRROR_THICKNESS = 10.0;
const MIRROR_HALF_LENGTH = 56;
const INTERSECTION_TOLERANCE = 10.0;
const TARGET_HIT_RADIUS = 35;
const ROTATION_SNAP_INCREMENT = 15;
const SNAP_ASSIST_TOLERANCE = 12;

export const PHYSICS_CONSTANTS = {
  EPSILON,
  MIRROR_THICKNESS,
  MIRROR_HALF_LENGTH,
  INTERSECTION_TOLERANCE,
  TARGET_HIT_RADIUS,
  ROTATION_SNAP_INCREMENT,
  SNAP_ASSIST_TOLERANCE,
};

export function snapAngleToIncrement(angle: number, increment: number = ROTATION_SNAP_INCREMENT): number {
  return Math.round(angle / increment) * increment;
}

export function normalizeAngle(angle: number): number {
  let normalized = angle % 360;
  if (normalized < 0) normalized += 360;
  return normalized;
}

export function normalize(v: Vector): Vector {
  const length = Math.sqrt(v.x * v.x + v.y * v.y);
  if (length === 0) return { x: 0, y: 0 };
  return { x: v.x / length, y: v.y / length };
}

export function distance(p1: Point, p2: Point): number {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
}

export function dot(v1: Vector, v2: Vector): number {
  return v1.x * v2.x + v1.y * v2.y;
}

export function calculateReflection(incident: Vector, normal: Vector): Vector {
  const normalizedIncident = normalize(incident);
  const normalizedNormal = normalize(normal);
  const dotProduct = dot(normalizedIncident, normalizedNormal);
  
  return normalize({
    x: normalizedIncident.x - 2 * dotProduct * normalizedNormal.x,
    y: normalizedIncident.y - 2 * dotProduct * normalizedNormal.y,
  });
}

export function calculateRefraction(
  incident: Vector,
  normal: Vector,
  n1: number,
  n2: number
): Vector | null {
  const normalizedIncident = normalize(incident);
  const normalizedNormal = normalize(normal);
  const ratio = n1 / n2;
  const cosI = -dot(normalizedIncident, normalizedNormal);
  const sinT2 = ratio * ratio * (1.0 - cosI * cosI);
  
  if (sinT2 > 1.0) {
    return null; // TIR
  }
  
  const cosT = Math.sqrt(1.0 - sinT2);
  
  return normalize({
    x: ratio * normalizedIncident.x + (ratio * cosI - cosT) * normalizedNormal.x,
    y: ratio * normalizedIncident.y + (ratio * cosI - cosT) * normalizedNormal.y,
  });
}

export function angleBetweenVectors(v1: Vector, v2: Vector): number {
  const dotProduct = dot(v1, v2);
  const mag1 = Math.sqrt(v1.x * v1.x + v1.y * v1.y);
  const mag2 = Math.sqrt(v2.x * v2.x + v2.y * v2.y);
  
  if (mag1 === 0 || mag2 === 0) return 0;
  
  const cosAngle = dotProduct / (mag1 * mag2);
  return (Math.acos(Math.max(-1, Math.min(1, cosAngle))) * 180) / Math.PI;
}

export function pointToSegmentDistance(point: Point, segStart: Point, segEnd: Point): number {
  const dx = segEnd.x - segStart.x;
  const dy = segEnd.y - segStart.y;
  const lengthSquared = dx * dx + dy * dy;
  
  if (lengthSquared === 0) {
    return distance(point, segStart);
  }
  
  let t = ((point.x - segStart.x) * dx + (point.y - segStart.y) * dy) / lengthSquared;
  t = Math.max(0, Math.min(1, t));
  
  const closestPoint = {
    x: segStart.x + t * dx,
    y: segStart.y + t * dy,
  };
  
  return distance(point, closestPoint);
}

/**
 * Get surface normal from UI mirror angle
 * UI angle = surface rotation (0° = horizontal right, 90° = vertical down)
 * Normal is perpendicular to surface, so normal angle = surface angle - 90°
 */
export function getSurfaceNormal(angleDegrees: number): Vector {
  // Normal is perpendicular to surface
  // If surface is at angle θ, normal is at θ - 90°
  const normalAngleRad = ((angleDegrees - 90) * Math.PI) / 180;
  return normalize({
    x: Math.cos(normalAngleRad),
    y: Math.sin(normalAngleRad),
  });
}

export function getElementLine(element: OpticalElement): { start: Point; end: Point } {
  const angleRad = (element.angle * Math.PI) / 180;
  const halfLength = element.type === 'mirror' ? MIRROR_HALF_LENGTH : (element.properties?.width || 80) / 2;
  
  const dx = Math.cos(angleRad) * halfLength;
  const dy = Math.sin(angleRad) * halfLength;
  
  return {
    start: {
      x: element.position.x - dx,
      y: element.position.y - dy,
    },
    end: {
      x: element.position.x + dx,
      y: element.position.y + dy,
    },
  };
}

/**
 * Rotate mirror to match a given normal vector
 * Returns the UI angle (surface rotation) for the mirror segment
 * UI angle = surface rotation, normal = surface - 90°
 * So if normal is at angle φ, surface is at φ + 90°
 */
export function rotateMirrorToNormal(normal: { x: number; y: number }): number {
  // Normal vector
  const normalAngleRad = Math.atan2(normal.y, normal.x);
  
  // Surface is perpendicular to normal (surface = normal + 90°)
  // UI angle = surface rotation
  const surfaceAngleRad = normalAngleRad + Math.PI / 2;
  let surfaceAngleDeg = surfaceAngleRad * 180 / Math.PI;
  
  // Normalize to 0-360
  if (surfaceAngleDeg < 0) surfaceAngleDeg += 360;
  if (surfaceAngleDeg >= 360) surfaceAngleDeg -= 360;
  
  return surfaceAngleDeg;
}

/**
 * Check if path hits target using closest-point-on-segment logic
 */
export function pathHitsTarget(path: Point[], target: Point, targetRadius: number = TARGET_HIT_RADIUS): boolean {
  if (path.length === 0) return false;
  
  // Check if final point is within target
  const lastPoint = path[path.length - 1];
  if (distance(lastPoint, target) <= targetRadius + 6) {
    return true;
  }
  
  // Check all path segments
  for (let i = 0; i < path.length - 1; i++) {
    const segStart = path[i];
    const segEnd = path[i + 1];
    const closest = closestPointOnSegment(segStart, segEnd, target);
    
    if (closest.distance <= targetRadius + 6) {
      return true;
    }
  }
  
  return false;
}

/**
 * Calculate score based on performance
 */
export function calculateScore(
  hitTarget: boolean,
  timeRemaining: number,
  hintsUsed: number,
  elementsUsed: number,
  optimalElements: number,
  timeLimit?: number,
  refractionCount?: number,
  optimalRefractions?: number,
  spotRMSPx?: number, // Spot size for Lens Factory levels
  isLensFactory?: boolean, // True if this is a Lens Factory level
  mirrorRotations?: number // Number of mirror rotations for star calculation
): { totalScore: number; stars: number } {
  // Lens Factory: can succeed without hitting target if spot size is good
  if (!hitTarget && !isLensFactory) {
    return { totalScore: 0, stars: 0 };
  }
  
  // Base score
  let totalScore = 300;
  
  // Time pressure: score decreases with time spent
  if (timeLimit) {
    const timeSpent = timeLimit - timeRemaining;
    const timeDecay = Math.floor(timeSpent * 0.5); // Lose 0.5 points per second
    totalScore -= timeDecay;
    // Time bonus for fast completion
    if (timeSpent < timeLimit * 0.3) {
      totalScore += 50; // Bonus for completing in first 30% of time
    }
  } else {
    totalScore += Math.min(100, timeRemaining * 2);
  }
  
  // Accuracy bonus (perfect hit)
  totalScore += 100;
  
  // Hints penalty
  totalScore -= hintsUsed * 20;
  
  // Element efficiency bonus
  if (elementsUsed <= optimalElements) {
    totalScore += 50;
  } else {
    const excess = elementsUsed - optimalElements;
    totalScore -= excess * 10;
  }
  
  // Refraction bonus (for refraction levels)
  if (optimalRefractions !== undefined && refractionCount !== undefined) {
    const excessRefractions = Math.max(0, refractionCount - optimalRefractions);
    totalScore += Math.max(0, 100 - 20 * excessRefractions);
  }
  
  // Calculate stars based on performance
  let stars = 0;
  if (hitTarget) {
    const timeSpent = timeLimit ? (timeLimit - timeRemaining) : 0;
    const timeRatio = timeLimit ? timeSpent / timeLimit : 0;
    
    // 3 stars: Fast + No mistakes + No hints
    if (timeRatio < 0.5 && hintsUsed === 0 && (mirrorRotations || 0) < 5) {
      stars = 3;
    }
    // 2 stars: Medium performance
    else if (timeRatio < 0.8 && hintsUsed < 2) {
      stars = 2;
    }
    // 1 star: Completed but took long or used hints
    else {
      stars = 1;
    }
  }
  
  return { totalScore: Math.max(0, totalScore), stars };
}

// REMOVED: Lens Factory version of simulateLightPath - commented out
/*
export function simulateLightPath_LensFactory(
  source: Point,
  initialDirection: Vector,
  elements: OpticalElement[],
  targetPosition: Point,
  canvasWidth: number,
  canvasHeight: number,
  thinLensMode: boolean = false,
  nOutside: number = 1.0
): SimulationResult {
  // Ensure we have valid canvas dimensions (fallback for edge cases)
  const safeCanvasWidth = Math.max(canvasWidth, 800);
  const safeCanvasHeight = Math.max(canvasHeight, 600);
  
  const path: Point[] = [source];
  const segments: Array<{ start: Point; end: Point; type: 'incident' | 'reflected' | 'refracted' | 'dispersed'; color: string }> = [];
  const events: InteractionEvent[] = [];
  
  // Filter to curved lenses only (for Lens Factory)
  // For rectangular slab lenses (Refraction Bay), they should use traceLensMixed
  const curvedLenses = elements
    .filter(el => el.type === 'lens' && el.properties?.lensType)
    .map(el => {
      const props = el.properties!;
      // Determine radii based on lens type
      let r1 = props.r1 ?? 100;
      let r2 = props.r2 ?? -100;
      
      if (props.lensType === 'biconvex') {
        r1 = r1 || 100;
        r2 = r2 || -100;
      } else if (props.lensType === 'biconcave') {
        r1 = r1 || -100;
        r2 = r2 || 100;
      } else if (props.lensType === 'planoconvex') {
        r1 = Infinity;
        r2 = r2 || -100;
      } else if (props.lensType === 'planoconcave') {
        r1 = Infinity;
        r2 = r2 || 100;
      }
      
      const geometry: LensGeometry = {
        center: new Vec2(el.position.x, el.position.y),
        rotation: el.angle,
        type: props.lensType!,
        r1,
        r2,
        thickness: props.thickness ?? 5,
        diameter: props.diameter ?? 80,
        nLens: props.nLens ?? props.refractiveIndex ?? 1.5,
      };
      
      return { element: el, geometry };
    });
  
  if (curvedLenses.length === 0) {
    // Fallback to straight beam if no curved lenses
    const farPoint = {
      x: source.x + initialDirection.x * 2000,
      y: source.y + initialDirection.y * 2000,
    };
    path.push(farPoint);
    segments.push({
      start: source,
      end: farPoint,
      type: 'incident',
      color: '#fbbf24',
    });
    
    return {
      path,
      hitTarget: false,
      angles: [],
      segments,
      reflectionCount: 0,
      refractionCount: 0,
      totalPathLength: distance(source, farPoint),
      events: [],
      warnings: [],
    };
  }
  
  // THIN-LENS MODE: Direct image calculation
  // CRITICAL: First check if ray actually intersects the lens capsule
  if (thinLensMode && curvedLenses.length > 0) {
    const lensData = curvedLenses[0]; // Use first lens for thin-lens mode
    
    // Build ray from source
    const sourceVecForIntersection = new Vec2(source.x, source.y);
    const dirVec = new Vec2(initialDirection.x, initialDirection.y).norm();
    
    // Check if ray intersects lens capsule first (use rectangular lens bounds)
    const width = lensData.element.properties?.width || 140;
    const height = lensData.element.properties?.height || 28;
    const capsule = buildLensCapsule(
      lensData.geometry.center,
      (lensData.geometry.rotation * Math.PI) / 180,
      width,
      height
    );
    
    // Create a ray segment extending to canvas edge to test intersection
    const maxRayDistance = Math.max(safeCanvasWidth, safeCanvasHeight) * 1.5;
    const rayEnd = sourceVecForIntersection.add(dirVec.mul(maxRayDistance));
    const capsuleHit = rayIntersectsLensCapsule(sourceVecForIntersection, rayEnd, capsule);
    
    if (!capsuleHit.hit) {
      // No intersection - beam misses lens entirely
      // Use canvas bounds for far point, not arbitrary 3000px
      const maxDistance = Math.max(safeCanvasWidth, safeCanvasHeight) * 1.5;
      const farPoint = {
        x: Math.max(0, Math.min(safeCanvasWidth, source.x + initialDirection.x * maxDistance)),
        y: Math.max(0, Math.min(safeCanvasHeight, source.y + initialDirection.y * maxDistance)),
      };
      path.push(farPoint);
      segments.push({
        start: source,
        end: farPoint,
        type: 'incident',
        color: '#fbbf24',
      });
      
      // Calculate distance from beam to lens for helpful hint
      const beamY = source.y;
      const lensY = lensData.geometry.center.y;
      const distanceFromBeam = Math.abs(lensY - beamY);
      
      let warningMsg = `Lens at (${Math.round(lensData.geometry.center.x)}, ${Math.round(lensData.geometry.center.y)}) not intersecting beam`;
      if (distanceFromBeam < 50) {
        warningMsg += `. Close! Drag it ${distanceFromBeam < 20 ? 'slightly' : ''} to align with the beam path.`;
      } else {
        warningMsg += `. The beam passes ${Math.round(distanceFromBeam)}px away.`;
      }
      
      return {
        path,
        hitTarget: false,
        angles: [],
        segments,
        reflectionCount: 0,
        refractionCount: 0,
        totalPathLength: distance(source, farPoint),
        events: [],
        warnings: [warningMsg],
      };
    }
    
    // Ray intersects lens - now compute thin-lens image
    // CRITICAL: For thin-lens, object distance do is measured from hit point back-projected onto axis
    // Spec says: "objectPoint = intersection point back-projected along incoming direction onto axis plane"
    const entryPoint = capsuleHit.point || lensData.geometry.center;
    
    // Back-project entry point along incoming ray to find object point on axis plane
    // We need to project the incoming ray onto the lens axis plane (perpendicular to axis)
    const lensAxis = new Vec2(
      Math.cos((lensData.geometry.rotation * Math.PI) / 180),
      Math.sin((lensData.geometry.rotation * Math.PI) / 180)
    );
    
    // Object point is where incoming ray would intersect the plane perpendicular to axis passing through lens center
    // Simplified: use source point projected onto axis for do calculation
    const sourceVecForDo = new Vec2(source.x, source.y);
    const toLensFromSource = lensData.geometry.center.sub(sourceVecForDo);
    const do_signed = lensAxis.dot(toLensFromSource); // Signed distance along axis
    
    // Compute image using thin-lens equation
    const f = computeFocalLength(lensData.geometry, nOutside);
    
    // Handle parallel beam case (do → ∞)
    const isParallelBeam = Math.abs(do_signed) > 1e6 || Math.abs(dirVec.dot(lensAxis)) > 0.999;
    
    let di_signed: number;
    let imagePt: Vec2;
    let imageReal: boolean;
    let magnification: number;
    
    if (isParallelBeam || Math.abs(f) < 1e-6) {
      // Parallel beam → passes through F (image at infinity)
      di_signed = Infinity;
      imagePt = lensData.geometry.center.add(lensAxis.mul(f > 0 ? f : -Math.abs(f)));
      imageReal = f > 0;
      magnification = 1;
    } else {
      // Thin-lens equation: 1/f = 1/do + 1/di
      // di = (f * do) / (do - f)
      di_signed = (f * do_signed) / (do_signed - f);
      imagePt = lensData.geometry.center.add(lensAxis.mul(di_signed));
      imageReal = di_signed > 0;
      magnification = di_signed !== 0 ? Math.abs(-di_signed / do_signed) : 1;
    }
    
    if (imageReal || (isParallelBeam && f > 0)) {
      // Real image (or parallel): ray goes through image point (or F for parallel)
      // Compute outgoing direction from entry point to image/F point
      const targetPt = isParallelBeam && f > 0 
        ? lensData.geometry.center.add(lensAxis.mul(f))
        : imagePt;
      const toImage = targetPt.sub(entryPoint);
      const outgoingDir = toImage.norm();
      
      // Draw ray from source to entry point
      // Segment 1: Source to entry point (incident)
      path.push({ x: entryPoint.x, y: entryPoint.y });
      segments.push({
        start: source,
        end: { x: entryPoint.x, y: entryPoint.y },
        type: 'incident',
        color: '#fbbf24',
      });
      
      // Segment 2: Entry point to image point (converging)
      path.push({ x: imagePt.x, y: imagePt.y });
      segments.push({
        start: { x: entryPoint.x, y: entryPoint.y },
        end: { x: imagePt.x, y: imagePt.y },
        type: 'refracted',
        color: '#ff8c42', // Warm orange for converging
      });
      
      // Check if image point hits target
      const distToTarget = distance({ x: imagePt.x, y: imagePt.y }, targetPosition);
      const hitTarget = distToTarget <= TARGET_HIT_RADIUS + 10;
      
      // Compute angles for better event logging
      const toEntry = new Vec2(entryPoint.x - source.x, entryPoint.y - source.y).norm();
      const incidentAngle = Math.acos(Math.max(-1, Math.min(1, dirVec.dot(toEntry)))) * (180 / Math.PI);
      const refractedAngle = Math.acos(Math.max(-1, Math.min(1, toEntry.dot(outgoingDir)))) * (180 / Math.PI);
      
      events.push({
        type: 'refraction',
        position: { x: entryPoint.x, y: entryPoint.y },
        elementId: lensData.element.id,
        incidentAngle: incidentAngle || 0,
        refractedAngle: refractedAngle || 0,
        refractiveIndex: lensData.geometry.nLens,
      });
      
      return {
        path,
        hitTarget,
        angles: [incidentAngle || 0],
        segments,
        reflectionCount: 0,
        refractionCount: 1,
        totalPathLength: distance(source, { x: imagePt.x, y: imagePt.y }),
        events,
        warnings: [],
      };
    } else {
      // Virtual image (concave lens or convex with do < f): draw diverging rays
      // Entry point from capsule intersection
      const entryPoint = capsuleHit.point || lensData.geometry.center;
      
      // For virtual image, outgoing ray diverges as if from virtual image point
      // Direction: from entry point away from virtual image point
      const fromEntryToVirtual = entryPoint.sub(imagePt); // Vector from virtual image to entry
      const divergingDir = fromEntryToVirtual.norm(); // Points away from virtual image
      
      // Extend diverging ray to canvas edge
      const farPoint = {
        x: Math.max(0, Math.min(safeCanvasWidth, entryPoint.x + divergingDir.x * Math.max(safeCanvasWidth, safeCanvasHeight) * 1.5)),
        y: Math.max(0, Math.min(safeCanvasHeight, entryPoint.y + divergingDir.y * Math.max(safeCanvasWidth, safeCanvasHeight) * 1.5)),
      };
      
      path.push({ x: entryPoint.x, y: entryPoint.y });
      path.push(farPoint);
      
      segments.push({
        start: source,
        end: { x: entryPoint.x, y: entryPoint.y },
        type: 'incident',
        color: '#fbbf24',
      });
      
      // Diverging ray (cool color)
      segments.push({
        start: { x: entryPoint.x, y: entryPoint.y },
        end: farPoint,
        type: 'refracted',
        color: '#42d4f5', // Cool cyan for diverging
      });
      
      // Compute angles for debug
      const incidentAngle = Math.acos(Math.max(-1, Math.min(1, Math.abs(dirVec.dot(lensAxis))))) * (180 / Math.PI);
      const refractedAngle = Math.acos(Math.max(-1, Math.min(1, Math.abs(divergingDir.dot(lensAxis))))) * (180 / Math.PI);
      
      events.push({
        type: 'refraction',
        position: { x: entryPoint.x, y: entryPoint.y },
        elementId: lensData.element.id,
        incidentAngle: incidentAngle || 0,
        refractedAngle: refractedAngle || 0,
        refractiveIndex: lensData.geometry.nLens,
      });
      
      // Calculate actual path length
      const incidentLength = distance(source, { x: entryPoint.x, y: entryPoint.y });
      const refractedLength = distance({ x: entryPoint.x, y: entryPoint.y }, farPoint);
      const totalPathLength = incidentLength + refractedLength;
      
      return {
        path,
        hitTarget: false, // Virtual images don't form real images on targets
        angles: [incidentAngle || 0],
        segments,
        reflectionCount: 0,
        refractionCount: 1,
        totalPathLength,
        events,
        warnings: [],
      };
    }
  }
  
  // PHYSICAL MODE: Two-surface refraction (existing code)
  // Start ray from source
  const sourceRay = new Ray(
    new Vec2(source.x, source.y),
    new Vec2(initialDirection.x, initialDirection.y).norm()
  );
  
  let currentRay = sourceRay;
  let totalRefractions = 0;
  let totalReflections = 0;
  const processedLenses = new Set<string>();
  
  // Trace through each lens in order (closest first)
  for (const { element, geometry } of curvedLenses) {
    // CRITICAL: Check capsule intersection BEFORE calling traceThroughLens
    // This ensures we only process lenses that the ray actually passes through
    const width = element.properties?.width || 140;
    const height = element.properties?.height || 28;
    const capsule = buildLensCapsule(
      geometry.center,
      (geometry.rotation * Math.PI) / 180,
      width,
      height
    );
    
    // Test intersection with a ray segment extending to canvas edge
    const rayStart = currentRay.p;
    const maxRayDistance = Math.max(safeCanvasWidth, safeCanvasHeight) * 1.5;
    const rayEnd = currentRay.p.add(currentRay.dir.mul(maxRayDistance));
    const capsuleHit = rayIntersectsLensCapsule(rayStart, rayEnd, capsule);
    
    if (!capsuleHit.hit) {
      // Ray misses this lens - continue to next or skip
      continue;
    }
    
    const target = {
      center: new Vec2(targetPosition.x, targetPosition.y),
      radius: TARGET_HIT_RADIUS - 5,
    };
    
    const result = traceThroughLens(currentRay, geometry, nOutside, target);
    
    // Add segments and events
    result.segments.forEach(seg => {
      if (seg.from && seg.to) {
        const fromPoint = { x: seg.from.x, y: seg.from.y };
        const toPoint = { x: seg.to.x, y: seg.to.y };
        if (path.length === 0 || path[path.length - 1].x !== fromPoint.x || path[path.length - 1].y !== fromPoint.y) {
          path.push(fromPoint);
        }
        path.push(toPoint);
        segments.push({
          start: fromPoint,
          end: toPoint,
          type: seg.medium === 'inside' ? 'refracted' : 'incident',
          color: seg.medium === 'inside' ? '#46F0C2' : '#fbbf24',
        });
      }
    });
    
    // Each lens creates 2 refractions: entry + exit
    // traceThroughLens already returns events for both surfaces
    result.events.forEach(evt => {
      totalRefractions++; // Count each refraction event (entry + exit = 2 total)
      events.push({
        type: 'refraction',
        position: { x: evt.point.x, y: evt.point.y },
        elementId: element.id,
        incidentAngle: evt.thetaI,
        refractedAngle: evt.thetaT,
        refractiveIndex: evt.n2,
      });
    });
    
    processedLenses.add(element.id);
    
    // Update current ray to continue from exit
    // traceThroughLens returns segments: [entry, inside, exit]
    // The exit segment goes from hit2.point (exit surface) to farExitPoint
    if (result.segments.length > 0) {
      const lastSegment = result.segments[result.segments.length - 1];
      const secondLastSegment = result.segments[result.segments.length - 2];
      if (lastSegment.to && secondLastSegment?.from) {
        // Exit point is hit2.point (secondLastSegment.from)
        // Far point is lastSegment.to
        // Direction is from exit point to far point
        const exitPoint = secondLastSegment.from; // hit2.point (actual exit point)
        const farPoint = lastSegment.to;
        const exitDir = farPoint.sub(exitPoint).norm();
        currentRay = new Ray(exitPoint.add(exitDir.mul(1e-3)), exitDir);
      }
    }
    
    // Check if target was hit
    if (result.hitTarget) {
      const targetEvent: InteractionEvent = {
        type: 'target_hit',
        position: { x: targetPosition.x, y: targetPosition.y },
        elementId: undefined,
      };
      events.push(targetEvent);
      
      return {
        path: path.filter((p, i, arr) => i === 0 || p.x !== arr[i - 1].x || p.y !== arr[i - 1].y),
        hitTarget: true,
        angles: result.events.map(e => e.thetaI),
        segments,
        reflectionCount: totalReflections,
        refractionCount: totalRefractions,
        totalPathLength: result.segments.reduce((sum, seg) => {
          if (seg.from && seg.to) {
            return sum + distance({ x: seg.from.x, y: seg.from.y }, { x: seg.to.x, y: seg.to.y });
          }
          return sum;
        }, 0),
        events,
        warnings: [],
      };
    }
  }
  
  // If we get here, target wasn't hit - continue ray to canvas edge (not arbitrary 3000px)
  const lastPoint = path[path.length - 1];
  // Calculate a reasonable far point within canvas bounds
  const maxDistance = Math.max(safeCanvasWidth, safeCanvasHeight) * 1.5;
  const farPoint = {
    x: lastPoint.x + currentRay.dir.x * maxDistance,
    y: lastPoint.y + currentRay.dir.y * maxDistance,
  };
  
  // Clamp to canvas bounds
  const clampedFarPoint = {
    x: Math.max(0, Math.min(safeCanvasWidth, farPoint.x)),
    y: Math.max(0, Math.min(safeCanvasHeight, farPoint.y)),
  };
  
  path.push(clampedFarPoint);
  segments.push({
    start: lastPoint,
    end: clampedFarPoint,
    type: 'incident',
    color: '#fbbf24',
  });
  
  // Generate warnings for unused lenses with helpful messages
  const warnings: string[] = [];
  elements.forEach(el => {
    if (el.type === 'lens' && !processedLenses.has(el.id)) {
      // Calculate distance from beam to lens for helpful hint
      const beamY = source.y;
      const lensY = el.position.y;
      const distanceFromBeam = Math.abs(lensY - beamY);
      
      if (distanceFromBeam < 50) {
        warnings.push(`Lens at (${Math.round(el.position.x)}, ${Math.round(el.position.y)}) is close to beam but not intersecting. Drag it slightly to align with the beam path.`);
      } else {
        warnings.push(`Lens at (${Math.round(el.position.x)}, ${Math.round(el.position.y)}) not intersecting beam. The beam passes at distance ${Math.round(distanceFromBeam)}px away.`);
      }
    }
  });
  
  return {
    path: path.filter((p, i, arr) => i === 0 || p.x !== arr[i - 1].x || p.y !== arr[i - 1].y),
    hitTarget: false,
    angles: events.map(e => e.incidentAngle || 0),
    segments,
    reflectionCount: totalReflections,
    refractionCount: totalRefractions,
    totalPathLength: segments.reduce((sum, seg) => sum + distance(seg.start, seg.end), 0),
    events,
    warnings,
  };
}
*/ // END REMOVED Lens Factory version

// Legacy simulation function (kept for backward compatibility)
// Now uses the new traceReflective engine internally for accurate physics
export function simulateLightPath(
  source: Point,
  initialDirection: Vector,
  elements: OpticalElement[],
  targetPosition: Point,
  maxBounces: number = 15,
  canvasWidth: number = 800,
  canvasHeight: number = 600,
  levelId?: number,
  thinLensMode?: boolean,
  nOutside?: number
): SimulationResult {
  // Lens Factory removed - use standard simulation
  const theme = levelId ? getLevelTheme(levelId) : null;
  
  // Convert old format to new format
  const sourceObj: Source = {
    type: 'source',
    p: new Vec2(source.x, source.y),
    dir: new Vec2(initialDirection.x, initialDirection.y).norm(),
  };
  
  // Check if we have lens elements (refraction mode)
  const hasLenses = elements.some(el => el.type === 'lens');
  
  const mirrors: Mirror[] = elements
    .filter(el => el.type === 'mirror')
    .map(el => {
      const line = getElementLine(el);
      return {
        type: 'mirror' as const,
        a: new Vec2(line.start.x, line.start.y),
        b: new Vec2(line.end.x, line.end.y),
        movable: true,
      };
    });
  
  const lenses: LensElement[] = elements
    .filter(el => el.type === 'lens')
    .map(el => {
      return {
        id: el.id,
        type: 'lens' as const,
        position: new Vec2(el.position.x, el.position.y),
        width: el.properties?.width || 140,
        height: el.properties?.height || 28,
        rotation: el.angle,
        refractiveIndex: el.properties?.refractiveIndex ?? 1.5,
      };
    });
  
  const target: Target = {
    type: 'target',
    c: new Vec2(targetPosition.x, targetPosition.y),
    r: TARGET_HIT_RADIUS - 5,
  };
  
  // Use appropriate trace engine
  let beamPath;
  if (hasLenses) {
    // Mixed mode: mirrors + lenses
    const result = traceLensMixed(
      sourceObj,
      mirrors,
      lenses,
      target,
      { width: canvasWidth, height: canvasHeight }
    );
    // Convert to BeamPath format
    beamPath = {
      points: result.points,
      segments: result.segments,
      events: result.events.map(evt => ({
        type: evt.type,
        point: evt.point,
        normal: evt.normal,
        incidentAngle: evt.incidentAngle,
        reflectedAngle: evt.reflectedAngle || evt.refractedAngle,
        refractedAngle: evt.refractedAngle,
        refractiveIndex: evt.refractiveIndex,
      })),
      hitTarget: result.hitTarget,
      reflectionCount: result.reflections,
      refractionCount: result.refractions,
    };
  } else {
    // Mirror-only mode
    beamPath = traceReflective(
      sourceObj,
      mirrors,
      target,
      { width: canvasWidth, height: canvasHeight }
    );
  }
  
  // Convert back to legacy format
  const path: Point[] = beamPath.points.map(p => ({ x: p.x, y: p.y }));
  const segments: SimulationResult['segments'] = beamPath.segments.map(seg => ({
    start: { x: seg.start.x, y: seg.start.y },
    end: { x: seg.end.x, y: seg.end.y },
    type: seg.color === '#fbbf24' ? 'incident' : 'reflected',
    color: seg.color,
  }));
  
  const reflectionCount = beamPath.reflectionCount ?? beamPath.events.filter(e => e.type === 'reflection' || e.type === 'TIR').length;
  const refractionCount = beamPath.refractionCount ?? beamPath.events.filter(e => e.type === 'refraction').length;
  
  // Calculate total path length
  let totalPathLength = 0;
  for (let i = 0; i < path.length - 1; i++) {
    totalPathLength += distance(path[i], path[i + 1]);
  }
  
  // Convert events and track element usage with tolerant checks
  const events: InteractionEvent[] = beamPath.events.map((evt, idx) => {
    // Find matching element with improved tolerance for lenses
    const element = elements.find(el => {
      if (el.type === 'mirror') {
        const line = getElementLine(el);
        const dist = pointToSegmentDistance(
          { x: evt.point.x, y: evt.point.y },
          line.start,
          line.end
        );
        return dist < 10;
      } else if (el.type === 'lens') {
        // For lenses, use tolerant intersection check
        // Check all path segments to see if any pass through the lens
        for (let i = 0; i < path.length - 1; i++) {
          const segmentStart = new Vec2(path[i].x, path[i].y);
          const segmentEnd = new Vec2(path[i + 1].x, path[i + 1].y);
          const lensCenter = new Vec2(el.position.x, el.position.y);
          const width = el.properties?.width || 140;
          const height = el.properties?.height || 28;
          const rotation = el.angle || 0;
          
          const intersection = rayIntersectsLensTolerant(
            segmentStart,
            segmentEnd,
            lensCenter,
            width,
            height,
            rotation
          );
          
          if (intersection.intersects) {
            // Also verify this event point is close (within tolerance of the segment)
            const dist = pointToSegmentDistance(
              { x: evt.point.x, y: evt.point.y },
              { x: segmentStart.x, y: segmentStart.y },
              { x: segmentEnd.x, y: segmentEnd.y }
            );
            if (dist < 15) {
              return true;
            }
          }
        }
        return false;
      }
      return false;
    });
    
    return {
      type: evt.type === 'reflection' || evt.type === 'TIR' ? 'reflection' : evt.type === 'refraction' ? 'refraction' : 'target_hit',
      position: { x: evt.point.x, y: evt.point.y },
      elementId: element?.id,
      incidentAngle: evt.incidentAngle,
      exitAngle: evt.reflectedAngle || (evt as any).refractedAngle,
      reflectedAngle: evt.reflectedAngle,
      normal: evt.normal ? { x: evt.normal.x, y: evt.normal.y } : undefined,
      refractiveIndex: (evt as any).refractiveIndex,
    };
  });
  
  // Generate warnings for mirrors and lenses not hit (using tolerant checks for lenses)
  const warnings: string[] = [];
  const hitElementIds = new Set(events.map(e => e.elementId).filter(Boolean));
  
  elements.forEach(el => {
    if (el.type === 'mirror' && !hitElementIds.has(el.id)) {
      warnings.push(`Mirror at (${Math.round(el.position.x)}, ${Math.round(el.position.y)}) not intersecting beam`);
    } else if (el.type === 'lens' && !hitElementIds.has(el.id)) {
      // Use tolerant check for lenses
      let isNearMiss = false;
      let minDistance = Infinity;
      
      for (let i = 0; i < path.length - 1; i++) {
        const segmentStart = new Vec2(path[i].x, path[i].y);
        const segmentEnd = new Vec2(path[i + 1].x, path[i + 1].y);
        const lensCenter = new Vec2(el.position.x, el.position.y);
        const width = el.properties?.width || 140;
        const height = el.properties?.height || 28;
        const rotation = el.angle || 0;
        
        const intersection = rayIntersectsLensTolerant(
          segmentStart,
          segmentEnd,
          lensCenter,
          width,
          height,
          rotation
        );
        
        if (intersection.intersects) {
          isNearMiss = false;
          break;
        } else if (intersection.isNearMiss) {
          isNearMiss = true;
          minDistance = Math.min(minDistance, intersection.distance);
        }
      }
      
      if (!isNearMiss) {
        warnings.push(`Lens at (${Math.round(el.position.x)}, ${Math.round(el.position.y)}) not intersecting beam`);
      }
    }
  });
  
  return {
    path,
    hitTarget: beamPath.hitTarget || false,
    angles: events.map(e => e.incidentAngle || 0),
    segments,
    reflectionCount,
    refractionCount,
    totalPathLength: Math.round(totalPathLength),
    events,
    warnings,
  };
}
