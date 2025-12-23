/**
 * Lens Factory Physics API
 * Matches specification: physics/lens.ts
 * 
 * This file provides the API functions specified in the requirements
 */

import { Vec2 as Vec2Class } from '../geometry/vec2';
import { Ray } from '../geometry/ray';
import { refract } from './refraction';
import type { Lens, ThinLensResult, FMarkers, RefractionEvent, Vec2 } from '../../types/optics';
import { LensType } from '../../types/optics';
import { computeFocalLength as computeFFromGeometry, traceThroughLens } from './lens';
import type { LensGeometry } from './lens';

/**
 * Convert simplified Lens to LensGeometry (for compatibility)
 */
function lensToGeometry(lens: Lens, nOut: number): LensGeometry {
  const f = lens.focalLengthPx;
  
  // Determine lens type and radii
  let r1: number;
  let r2: number;
  
  if (lens.type === LensType.Convex) {
    // For convex: estimate radii from focal length
    // Using thin lens: 1/f ≈ (n-1)(1/R1 - 1/R2)
    // Simplification: assume symmetric biconvex
    const nLens = lens.nLens ?? 1.5;
    const nRatio = nLens / nOut;
    const curvature = f > 0 ? 1 / (f * (nRatio - 1)) : 0;
    r1 = curvature > 0 ? 100 : -100;
    r2 = -r1;
  } else {
    // Concave
    const nLens = lens.nLens ?? 1.5;
    const nRatio = nLens / nOut;
    const curvature = f < 0 ? 1 / (Math.abs(f) * (nRatio - 1)) : 0;
    r1 = -100;
    r2 = 100;
  }
  
  return {
    center: new Vec2Class(lens.center.x, lens.center.y),
    rotation: lens.angleRad * (180 / Math.PI), // Convert to degrees
    type: lens.type === LensType.Convex ? 'biconvex' : 'biconcave',
    r1,
    r2,
    thickness: 5,
    diameter: Math.min(lens.widthPx, lens.heightPx),
    nLens: lens.nLens ?? 1.5,
  };
}

/**
 * Thin-lens refraction using 1/f = 1/do + 1/di
 * 
 * @param incoming Ray approaching the lens
 * @param lens Lens definition
 * @returns Outgoing ray and image properties
 */
export function thinLensRefraction(
  incoming: { origin: Vec2; dir: Vec2 } | Ray,
  lens: Lens,
  nOut: number = 1.0
): ThinLensResult {
  const f = lens.focalLengthPx;
  
  // Lens optical axis direction
  const axisDir = new Vec2Class(
    Math.cos(lens.angleRad),
    Math.sin(lens.angleRad)
  );
  
  // Project incoming ray origin onto optical axis to find object point
  // Note: geometry Ray uses .p for point, optics Ray uses .origin
  const rayOrigin = 'origin' in incoming ? new Vec2Class(incoming.origin.x, incoming.origin.y) : incoming.p;
  const toLens = new Vec2Class(
    lens.center.x - rayOrigin.x,
    lens.center.y - rayOrigin.y
  );
  
  // Object distance: distance from lens center along axis
  const do_signed = axisDir.dot(toLens);
  const objectDistance = Math.abs(do_signed);
  
  // Handle degenerate cases
  if (Math.abs(f) < 1e-6 || Math.abs(objectDistance) < 1e-6) {
    return {
      outgoing: null,
      do: objectDistance,
      di: Infinity,
      imageReal: false,
    };
  }
  
  // Thin-lens equation: 1/f = 1/do + 1/di
  // Solving for di: di = (f * do) / (do - f)
  const di_signed = (f * do_signed) / (do_signed - f);
  const imageDistance = di_signed;
  const imageReal = imageDistance > 0;
  
  // Image point location
  const imagePoint = new Vec2Class(
    lens.center.x + axisDir.x * di_signed,
    lens.center.y + axisDir.y * di_signed
  );
  
  // Construct outgoing ray (using optics Ray format: { origin, dir })
  let outgoing: { origin: Vec2; dir: Vec2 } | null = null;
  
  if (imageReal) {
    // Real image: ray passes through image point
    // For convex lens with object beyond focus
    const fromLensToImage = new Vec2Class(
      imagePoint.x - lens.center.x,
      imagePoint.y - lens.center.y
    );
    const dir = fromLensToImage.norm();
    outgoing = {
      origin: { x: lens.center.x, y: lens.center.y } as Vec2,
      dir: { x: dir.x, y: dir.y } as Vec2,
    };
  } else {
    // Virtual image: ray diverges as if from virtual point
    // For concave or object inside focus of convex
    const fromLensToImage = new Vec2Class(
      imagePoint.x - lens.center.x,
      imagePoint.y - lens.center.y
    );
    const dir = fromLensToImage.norm();
    // Ray direction away from lens center through virtual image
    outgoing = {
      origin: { x: lens.center.x, y: lens.center.y } as Vec2,
      dir: { x: dir.x, y: dir.y } as Vec2,
    };
  }
  
  const magnification = di_signed !== 0 ? -di_signed / do_signed : 1;
  
  return {
    outgoing: outgoing as any, // Type assertion for compatibility
    do: objectDistance,
    di: di_signed,
    imageReal,
    magnification: Math.abs(magnification),
  };
}

/**
 * Physical Snell's law refraction through both surfaces
 * 
 * @param incoming Ray approaching the lens
 * @param lens Lens definition
 * @param nOut Outside medium refractive index
 * @param nLens Lens material refractive index
 * @returns Outgoing ray and refraction events
 */
export function snellRefractionThroughLens(
  incoming: { origin: Vec2; dir: Vec2 } | Ray,
  lens: Lens,
  nOut: number = 1.0,
  nLens: number = 1.5
): { outgoing: { origin: Vec2; dir: Vec2 } | null; events: RefractionEvent[] } {
  const geometry = lensToGeometry(lens, nOut);
  const geometryWithNLens = { ...geometry, nLens };
  
  // Convert Ray to geometry Ray
  // Handle both optics Ray ({ origin, dir }) and geometry Ray ({ p, dir })
  const rayOrigin = 'origin' in incoming ? new Vec2Class(incoming.origin.x, incoming.origin.y) : incoming.p;
  const rayDir = 'origin' in incoming ? new Vec2Class(incoming.dir.x, incoming.dir.y).norm() : incoming.dir;
  const ray = new Ray(rayOrigin, rayDir);
  
  // Use existing traceThroughLens function
  const target = undefined; // No target check in this function
  const result = traceThroughLens(ray, geometryWithNLens, nOut, target);
  
  // Convert result to API format
  const events: RefractionEvent[] = result.events.map(evt => ({
    p: { x: evt.point.x, y: evt.point.y },
    thetaI: evt.thetaI,
    thetaT: evt.thetaT,
    n1: evt.n1,
    n2: evt.n2,
    surface: evt.surface,
  }));
  
  // Get outgoing ray from last segment (return as optics Ray format)
  let outgoing: { origin: Vec2; dir: Vec2 } | null = null;
  if (result.segments.length > 0) {
    const lastSeg = result.segments[result.segments.length - 1];
    if (lastSeg.to) {
      const dir = lastSeg.to.sub(lastSeg.from).norm();
      outgoing = {
        origin: { x: lastSeg.from.x, y: lastSeg.from.y } as Vec2,
        dir: { x: dir.x, y: dir.y } as Vec2,
      };
    }
  }
  
  return { outgoing: outgoing as any, events };
}

/**
 * Check if ray intersects lens
 * 
 * @param r Ray to check
 * @param lens Lens definition
 * @returns Intersection result
 */
export function rayIntersectsLens(
  r: { origin: Vec2; dir: Vec2 } | Ray,
  lens: Lens
): { hit: boolean; point?: Vec2 } {
  // Simple bounding box check
  // Handle both optics Ray ({ origin, dir }) and geometry Ray ({ p, dir })
  const rayOrigin = 'origin' in r ? new Vec2Class(r.origin.x, r.origin.y) : r.p;
  const rayDir = 'origin' in r ? new Vec2Class(r.dir.x, r.dir.y) : r.dir;
  
  const axisDir = new Vec2Class(
    Math.cos(lens.angleRad),
    Math.sin(lens.angleRad)
  );
  const perpDir = new Vec2Class(-axisDir.y, axisDir.x);
  
  const halfWidth = lens.widthPx / 2;
  const halfHeight = lens.heightPx / 2;
  
  // Transform ray to lens-local space
  const toLens = new Vec2Class(
    lens.center.x - rayOrigin.x,
    lens.center.y - rayOrigin.y
  );
  
  // Project to lens-local coordinates
  const localX = axisDir.dot(toLens);
  const localY = perpDir.dot(toLens);
  
  // Check if ray can intersect lens bounding box
  // This is a simplified check - full implementation would use ray-box intersection
  const rayDirLocalX = axisDir.dot(rayDir);
  const rayDirLocalY = perpDir.dot(rayDir);
  
  // For now, use a simple proximity check
  // Full implementation would compute actual intersection point
  const distToCenter = Math.sqrt(localX * localX + localY * localY);
  const withinBounds = Math.abs(localX) <= halfWidth && Math.abs(localY) <= halfHeight;
  
  if (withinBounds || distToCenter < Math.max(halfWidth, halfHeight)) {
    // Simplified: intersection point is where ray crosses lens center plane
    // Full implementation would compute actual intersection
    const t = Math.abs(rayDirLocalX) > 1e-6 ? localX / rayDirLocalX : 0;
    if (t > 0) {
      const hitPoint = new Vec2Class(
        rayOrigin.x + rayDir.x * t,
        rayOrigin.y + rayDir.y * t
      );
      return { hit: true, point: { x: hitPoint.x, y: hitPoint.y } as Vec2 };
    }
  }
  
  return { hit: false };
}

/**
 * Compute F and 2F markers for lens visualization
 * 
 * @param lens Lens definition
 * @returns Focus marker positions
 */
export function computeFMarkers(lens: Lens): FMarkers {
  const f = Math.abs(lens.focalLengthPx);
  const axisDir = new Vec2Class(
    Math.cos(lens.angleRad),
    Math.sin(lens.angleRad)
  );
  
  // F markers (one focal length from center)
  const F1 = new Vec2Class(
    lens.center.x - axisDir.x * f,
    lens.center.y - axisDir.y * f
  );
  const F2 = new Vec2Class(
    lens.center.x + axisDir.x * f,
    lens.center.y + axisDir.y * f
  );
  
  // 2F markers (two focal lengths)
  const twoF1 = new Vec2Class(
    lens.center.x - axisDir.x * 2 * f,
    lens.center.y - axisDir.y * 2 * f
  );
  const twoF2 = new Vec2Class(
    lens.center.x + axisDir.x * 2 * f,
    lens.center.y + axisDir.y * 2 * f
  );
  
  return {
    F1: { x: F1.x, y: F1.y } as Vec2,
    F2: { x: F2.x, y: F2.y } as Vec2,
    twoF1: { x: twoF1.x, y: twoF1.y } as Vec2,
    twoF2: { x: twoF2.x, y: twoF2.y } as Vec2,
  };
}

/**
 * Compute spot size at target (simplified)
 * 
 * @param ray Outgoing ray
 * @param targetCircle Target definition
 * @returns Spot size in pixels
 */
export function spotSizeAtTarget(
  ray: { origin: Vec2; dir: Vec2 } | Ray,
  targetCircle: { c: Vec2; r: number }
): number {
  // Simplified: just return distance from ray to target center
  // Full implementation would sample multiple rays and compute RMS
  // Handle both optics Ray ({ origin, dir }) and geometry Ray ({ p, dir })
  const rayOrigin = 'origin' in ray ? new Vec2Class(ray.origin.x, ray.origin.y) : ray.p;
  const rayDir = 'origin' in ray ? new Vec2Class(ray.dir.x, ray.dir.y) : ray.dir;
  
  const targetCenter = new Vec2Class(targetCircle.c.x, targetCircle.c.y);
  const toTarget = targetCenter.sub(rayOrigin);
  
  const alongRay = rayDir.mul(rayDir.dot(toTarget));
  const perpendicular = toTarget.sub(alongRay);
  
  return Math.max(0, perpendicular.len() - targetCircle.r);
}

// Re-export types
export type { Lens, LensType, ThinLensResult, FMarkers, RefractionEvent };

