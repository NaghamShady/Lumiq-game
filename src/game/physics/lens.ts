/**
 * Lens physics: curved surface refraction and thin-lens equation
 */

import { Vec2 } from '../geometry/vec2';
import { Ray } from '../geometry/ray';
import { refract } from './refraction';
import { rayBoxIntersect } from '../geometry/boxIntersect';

/**
 * Lens types
 */
export type LensType = 'biconvex' | 'biconcave' | 'planoconvex' | 'planoconcave';

/**
 * Lens geometry definition
 */
export interface LensGeometry {
  center: Vec2;
  rotation: number; // degrees
  type: LensType;
  r1: number; // Radius of curvature of first surface (∞ for plano)
  r2: number; // Radius of curvature of second surface (∞ for plano)
  thickness: number; // Physical thickness at center
  diameter: number; // Effective diameter
  nLens: number; // Refractive index of lens material
}

/**
 * Compute focal length using Lensmaker's equation (simplified thin lens)
 * 1/f = (n - 1) * (1/R1 - 1/R2)
 * For thick lens: 1/f = (n - 1) * (1/R1 - 1/R2 + (n-1)*t/(n*R1*R2))
 */
export function computeFocalLength(
  lens: LensGeometry,
  nOutside: number
): number {
  const nRatio = lens.nLens / nOutside;
  const term1 = nRatio - 1;
  
  // Handle plano surfaces (R = ∞)
  const invR1 = lens.r1 === Infinity || Math.abs(lens.r1) > 1e6 ? 0 : 1 / lens.r1;
  const invR2 = lens.r2 === Infinity || Math.abs(lens.r2) > 1e6 ? 0 : 1 / lens.r2;
  
  let curvature = invR1 - invR2;
  
  // Thick lens correction (small if t is small)
  if (lens.thickness > 1e-3 && Math.abs(lens.r1) < 1e6 && Math.abs(lens.r2) < 1e6) {
    const thickCorrection = ((nRatio - 1) * lens.thickness) / (nRatio * lens.r1 * lens.r2);
    curvature += thickCorrection;
  }
  
  const invF = term1 * curvature;
  
  if (Math.abs(invF) < 1e-6) {
    return Infinity; // No focusing power
  }
  
  return nOutside / invF; // Convert to world units (pixels)
}

/**
 * Intersection result with a curved surface
 */
export interface CurvedSurfaceHit {
  point: Vec2;
  normal: Vec2;
  t: number; // Parameter along ray
  isEntry: boolean; // True if entering lens, false if exiting
}

/**
 * Intersect ray with a circular arc (curved lens surface)
 * For a thin lens model: surface is a circle/arc at the lens boundary
 * Positive r = convex (bending toward ray), negative = concave (bending away)
 * Surface position is at lens center ± half thickness along lens axis
 */
export function intersectRayWithCurvedSurface(
  ray: Ray,
  center: Vec2,
  r: number,
  rotation: number,
  diameter: number,
  thickness: number,
  isFirstSurface: boolean // true for entry, false for exit
): CurvedSurfaceHit | null {
  // Transform ray to lens-local space (rotate so lens axis is horizontal)
  const rotRad = (rotation * Math.PI) / 180;
  const cos = Math.cos(-rotRad);
  const sin = Math.sin(-rotRad);
  
  // Transform ray origin and direction to local space
  const localOrigin = ray.p.sub(center);
  const localOriginRot = new Vec2(
    localOrigin.x * cos - localOrigin.y * sin,
    localOrigin.x * sin + localOrigin.y * cos
  );
  
  const localDir = new Vec2(
    ray.dir.x * cos - ray.dir.y * sin,
    ray.dir.x * sin + ray.dir.y * cos
  );
  
  // For a surface, the center of curvature is at distance |r| from the surface
  // For convex (r > 0): center is to the right
  // For concave (r < 0): center is to the left
  const curvatureCenterX = Math.abs(r);
  const curvatureCenter = new Vec2(curvatureCenterX, 0);
  
  // Find intersection with circle of radius |r| centered at curvature center
  // Ray: p = localOriginRot + t * localDir
  // Circle: (x - curvatureCenterX)^2 + y^2 = r^2
  const oc = localOriginRot.sub(curvatureCenter);
  const a = localDir.dot(localDir);
  const b = 2 * oc.dot(localDir);
  const c = oc.dot(oc) - r * r;
  
  const disc = b * b - 4 * a * c;
  if (disc < 0) {
    return null;
  }
  
  const sqrt = Math.sqrt(disc);
  const t1 = (-b - sqrt) / (2 * a);
  const t2 = (-b + sqrt) / (2 * a);
  
  // Find the valid intersection (positive t, on the correct side)
  let t = -1;
  for (const candidateT of [t1, t2]) {
    if (candidateT > 1e-4) {
      const hit = localOriginRot.add(localDir.mul(candidateT));
      
      // Check if hit is within the lens diameter (clip to circular aperture)
      if (Math.abs(hit.y) <= diameter / 2) {
        // Surface is at x = 0 in local space for a thin approximation
        // Or more precisely, check if we're hitting the front (x ≈ 0) or back surface
        const surfaceX = r > 0 ? -Math.abs(r) : Math.abs(r);
        const distToSurface = Math.abs(hit.x - surfaceX);
        
        if (distToSurface < 5) { // Tolerance for surface position
          t = candidateT;
          break;
        }
      }
    }
  }
  
  if (t < 0) {
    return null;
  }
  
  const localHit = localOriginRot.add(localDir.mul(t));
  const localToCurvature = localHit.sub(curvatureCenter);
  const localNormal = localToCurvature.norm();
  
  // For convex surface (r > 0), normal points toward curvature center
  // For concave (r < 0), normal points away
  if (r < 0) {
    localNormal.x = -localNormal.x;
    localNormal.y = -localNormal.y;
  }
  
  // Ensure normal opposes incoming ray (for Snell's law)
  if (localDir.dot(localNormal) > 0) {
    localNormal.x = -localNormal.x;
    localNormal.y = -localNormal.y;
  }
  
  // Transform back to world space
  const worldHit = new Vec2(
    localHit.x * cos - localHit.y * sin,
    localHit.x * sin + localHit.y * cos
  ).add(center);
  
  const worldNormal = new Vec2(
    localNormal.x * cos - localNormal.y * sin,
    localNormal.x * sin + localNormal.y * cos
  );
  
  // Determine if this is entry (ray coming from outside) or exit
  // Entry: ray.x < surface position in local space
  const isEntry = localOriginRot.x < 0;
  
  return {
    point: worldHit,
    normal: worldNormal,
    t,
    isEntry,
  };
}

/**
 * Trace a ray through a curved lens (two-surface refraction)
 * Returns array of ray segments and events
 */
export interface LensTraceResult {
  segments: Array<{ from: Vec2; to: Vec2; medium: 'outside' | 'inside' }>;
  events: Array<{
    type: 'refraction';
    point: Vec2;
    thetaI: number;
    thetaT: number;
    n1: number;
    n2: number;
    surface: 'entry' | 'exit';
  }>;
  hitTarget: boolean;
  totalRefractions: number;
}

export function traceThroughLens(
  ray: Ray,
  lens: LensGeometry,
  nOutside: number,
  target?: { center: Vec2; radius: number }
): LensTraceResult {
  const segments: Array<{ from: Vec2; to: Vec2; medium: 'outside' | 'inside' }> = [];
  const events: Array<{
    type: 'refraction';
    point: Vec2;
    thetaI: number;
    thetaT: number;
    n1: number;
    n2: number;
    surface: 'entry' | 'exit';
  }> = [];
  
  let currentRay = ray;
  let currentMedium = nOutside;
  let hitTarget = false;
  let totalRefractions = 0;
  
  // Intersect with first surface
  const hit1 = intersectRayWithCurvedSurface(
    currentRay,
    lens.center,
    lens.r1,
    lens.rotation,
    lens.diameter,
    lens.thickness,
    true
  );
  
  if (!hit1) {
    // Ray misses lens entirely - continue straight
    // For rectangular lenses, also check box intersection as fallback
    // This handles cases where curved surface intersection fails but box intersection works
    const width = (lens as any).widthPx || lens.diameter;
    const height = (lens as any).heightPx || lens.diameter * 0.2;
    
    const boxHit = rayBoxIntersect(currentRay, lens.center, width, height, lens.rotation);
    
    if (!boxHit || !boxHit.isEntry) {
      // No intersection at all - continue straight
      const farPoint = currentRay.p.add(currentRay.dir.mul(2000));
      segments.push({
        from: currentRay.p,
        to: farPoint,
        medium: 'outside',
      });
      
      if (target) {
        // Check if this segment hits target
        const toTarget = target.center.sub(currentRay.p);
        const dist = toTarget.len();
        if (dist <= target.radius + 6) {
          hitTarget = true;
        }
      }
      
      return { segments, events, hitTarget, totalRefractions };
    }
    
    // Use box intersection result for entry
    // We'll treat the box entry as the first surface
    const entryPoint = boxHit.point;
    const entryNormal = boxHit.normal.mul(-1); // Flip to point inward for refraction
    
    // Compute refraction at entry
    const incidentAngle = Math.acos(
      Math.max(-1, Math.min(1, -currentRay.dir.dot(entryNormal)))
    );
    const sinThetaI = Math.sin(incidentAngle);
    const sinThetaT = (nOutside / lens.nLens) * sinThetaI;
    
    if (Math.abs(sinThetaT) > 1) {
      // Total internal reflection at entry
      return { segments, events, hitTarget: false, totalRefractions };
    }
    
    const thetaT = Math.asin(sinThetaT);
    const { dir: refractedDir, tir } = refract(currentRay.dir, entryNormal, nOutside, lens.nLens);
    
    if (tir) {
      return { segments, events, hitTarget: false, totalRefractions };
    }
    
    totalRefractions++;
    events.push({
      type: 'refraction',
      point: entryPoint,
      thetaI: incidentAngle * (180 / Math.PI),
      thetaT: thetaT * (180 / Math.PI),
      n1: nOutside,
      n2: lens.nLens,
      surface: 'entry',
    });
    
    // Find exit point on opposite face
    const rayInside = new Ray(entryPoint.add(refractedDir.mul(1e-3)), refractedDir);
    const exitNormal = entryNormal.mul(-1); // Exit normal points outward
    const exitRefraction = refract(rayInside.dir, exitNormal, lens.nLens, nOutside);
    
    if (exitRefraction.tir) {
      return { segments, events, hitTarget: false, totalRefractions };
    }
    
    // Find exit point using box intersection for exit face
    const exitHit = rayBoxIntersect(rayInside, lens.center, width, height, lens.rotation);
    if (!exitHit || exitHit.isEntry) {
      return { segments, events, hitTarget: false, totalRefractions };
    }
    
    const exitPoint = exitHit.point;
    const exitIncidentAngle = Math.acos(
      Math.max(-1, Math.min(1, -rayInside.dir.dot(exitHit.normal)))
    );
    const exitSinThetaI = Math.sin(exitIncidentAngle);
    const exitSinThetaT = (lens.nLens / nOutside) * exitSinThetaI;
    const exitThetaT = Math.asin(exitSinThetaT);
    
    totalRefractions++;
    events.push({
      type: 'refraction',
      point: exitPoint,
      thetaI: exitIncidentAngle * (180 / Math.PI),
      thetaT: exitThetaT * (180 / Math.PI),
      n1: lens.nLens,
      n2: nOutside,
      surface: 'exit',
    });
    
    // Add segments
    segments.push({
      from: currentRay.p,
      to: entryPoint,
      medium: 'outside',
    });
    segments.push({
      from: entryPoint,
      to: exitPoint,
      medium: 'inside',
    });
    
    const exitDir = exitRefraction.dir;
    // Use reasonable extension, not fixed 2000px sentinel
    const exitExtensionDist = Math.max(lens.diameter * 10, 500);
    const farExitPoint = exitPoint.add(exitDir.mul(exitExtensionDist));
    segments.push({
      from: exitPoint,
      to: farExitPoint,
      medium: 'outside',
    });
    
    // Check target hit
    if (target) {
      const toTarget = target.center.sub(exitPoint);
      const alongRay = exitDir.mul(exitDir.dot(toTarget));
      const perpendicular = toTarget.sub(alongRay);
      const dist = perpendicular.len();
      
      if (dist <= target.radius + 6 && exitDir.dot(toTarget) > 0) {
        hitTarget = true;
      }
    }
    
    return { segments, events, hitTarget, totalRefractions };
  }
  
  // First refraction (entry)
  const incidentAngle = Math.acos(
    Math.max(-1, Math.min(1, -currentRay.dir.dot(hit1.normal)))
  );
  const sinThetaI = Math.sin(incidentAngle);
  const sinThetaT = (currentMedium / lens.nLens) * sinThetaI;
  
  if (Math.abs(sinThetaT) > 1) {
    // Total internal reflection at entry (shouldn't happen for normal cases)
    return { segments, events, hitTarget: false, totalRefractions };
  }
  
  const thetaT = Math.asin(sinThetaT);
  const { dir: refractedDir, tir } = refract(currentRay.dir, hit1.normal, currentMedium, lens.nLens);
  
  if (tir) {
    // Total internal reflection
    return { segments, events, hitTarget: false, totalRefractions };
  }
  
  totalRefractions++;
  events.push({
    type: 'refraction',
    point: hit1.point,
    thetaI: incidentAngle * (180 / Math.PI),
    thetaT: thetaT * (180 / Math.PI),
    n1: currentMedium,
    n2: lens.nLens,
    surface: 'entry',
  });
  
  // Add segment from ray start to first surface
  segments.push({
    from: currentRay.p,
    to: hit1.point,
    medium: 'outside',
  });
  
  // Ray inside lens - find exit surface
  const rayInside = new Ray(hit1.point.add(refractedDir.mul(1e-3)), refractedDir);
  const hit2 = intersectRayWithCurvedSurface(
    rayInside,
    lens.center,
    lens.r2,
    lens.rotation,
    lens.diameter,
    lens.thickness,
    false
  );
  
  if (!hit2) {
    // Ray doesn't exit (edge case)
    return { segments, events, hitTarget: false, totalRefractions };
  }
  
  // Second refraction (exit)
  const incidentAngle2 = Math.acos(
    Math.max(-1, Math.min(1, -rayInside.dir.dot(hit2.normal)))
  );
  const sinThetaI2 = Math.sin(incidentAngle2);
  const sinThetaT2 = (lens.nLens / nOutside) * sinThetaI2;
  
  if (Math.abs(sinThetaT2) > 1) {
    // Total internal reflection at exit
    return { segments, events, hitTarget: false, totalRefractions };
  }
  
  const thetaT2 = Math.asin(sinThetaT2);
  const { dir: refractedDir2, tir: tir2 } = refract(rayInside.dir, hit2.normal, lens.nLens, nOutside);
  
  if (tir2) {
    // Total internal reflection at exit
    return { segments, events, hitTarget: false, totalRefractions };
  }
  
  totalRefractions++;
  events.push({
    type: 'refraction',
    point: hit2.point,
    thetaI: incidentAngle2 * (180 / Math.PI),
    thetaT: thetaT2 * (180 / Math.PI),
    n1: lens.nLens,
    n2: nOutside,
    surface: 'exit',
  });
  
  // Segment inside lens
  segments.push({
    from: hit1.point,
    to: hit2.point,
    medium: 'inside',
  });
  
  // Ray exits lens - continue to target or canvas edge (not fixed 2000px sentinel)
  const exitRay = new Ray(hit2.point.add(refractedDir2.mul(1e-3)), refractedDir2);
  const exitExtensionDist = Math.max(lens.diameter * 10, 500); // Dynamic, not fixed
  const farExitPoint = exitRay.p.add(exitRay.dir.mul(exitExtensionDist));
  segments.push({
    from: hit2.point,
    to: farExitPoint,
    medium: 'outside',
  });
  
  // Check target hit
  if (target) {
    const toTarget = target.center.sub(hit2.point);
    const alongRay = refractedDir2.mul(refractedDir2.dot(toTarget));
    const perpendicular = toTarget.sub(alongRay);
    const dist = perpendicular.len();
    
    if (dist <= target.radius + 6 && refractedDir2.dot(toTarget) > 0) {
      hitTarget = true;
    }
  }
  
  return { segments, events, hitTarget, totalRefractions };
}
