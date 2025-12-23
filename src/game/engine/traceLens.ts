import { Vec2 } from '../geometry/vec2';
import { Ray } from '../geometry/ray';
import { raySegment, rayCircle } from '../geometry/intersections';
import { rayBoxIntersect } from '../geometry/boxIntersect';
import { reflect } from '../physics/reflection';
import { refract } from '../physics/refraction';
import { Source, Target, Mirror } from './scene';

/**
 * Media constants
 */
const N_AIR = 1.00;
const N_WATER = 1.33;
const N_GLASS = 1.50;
const N_DIAMOND = 2.42;

/**
 * Lens element for refraction (rectangular slab)
 */
export interface LensElement {
  id: string;
  type: 'lens';
  position: Vec2; // Center of lens
  width: number;
  height: number;
  rotation: number; // degrees
  refractiveIndex: number; // Material refractive index
}

const EPSILON = 1e-4; // Stable epsilon for stepping after hits
const MAX_STEPS = 64;

// Helper functions for proper coordinate transforms
const deg2rad = (d: number) => (d * Math.PI) / 180;

function rot(v: Vec2, cos: number, sin: number): Vec2 {
  return new Vec2(
    v.x * cos - v.y * sin,
    v.x * sin + v.y * cos
  );
}

function worldDirToLocal(d: Vec2, rotDeg: number): Vec2 {
  const c = Math.cos(deg2rad(rotDeg));
  const s = Math.sin(deg2rad(rotDeg));
  return rot(d, c, s);
}

function localNormalToWorld(nLocal: Vec2, rotDeg: number): Vec2 {
  const c = Math.cos(deg2rad(rotDeg));
  const s = Math.sin(deg2rad(rotDeg));
  // inverse rotation for normal: local→world by -θ
  return rot(nLocal, c, -s);
}

/**
 * Compute angle between direction vector and normal (in degrees)
 */
const toDeg = (r: number) => r * 180 / Math.PI;
const clampCos = (x: number) => Math.max(-1, Math.min(1, x));

function angleToNormal(dir: Vec2, normal: Vec2): number {
  const n = normal.norm();
  const d = dir.norm();
  const cos = clampCos(Math.abs(d.dot(n)));
  return toDeg(Math.acos(cos));
}

/**
 * Check if any segment in the path hits the target
 * Uses closest-point-on-segment logic with tolerance (r + 6px)
 * Also checks if the final point is within target bounding box for better detection
 */
function pathHitsTarget(path: Vec2[], target: Target): boolean {
  const tolerance = target.r + 6;
  const toleranceSq = tolerance * tolerance;
  
  // Check if final point is within target bounds (quick check)
  if (path.length > 0) {
    const lastPoint = path[path.length - 1];
    const dx = lastPoint.x - target.c.x;
    const dy = lastPoint.y - target.c.y;
    const distSq = dx * dx + dy * dy;
    if (distSq <= toleranceSq) {
      return true;
    }
  }
  
  // Check all segments for closest-point intersection
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i];
    const b = path[i + 1];
    const c = target.c;
    
    const ab = b.sub(a);
    const ac = c.sub(a);
    const abLenSq = ab.dot(ab);
    
    // Degenerate segment (zero length) - check point distance
    if (abLenSq < 1e-10) {
      const dx = a.x - c.x;
      const dy = a.y - c.y;
      const distSq = dx * dx + dy * dy;
      if (distSq <= toleranceSq) return true;
      continue;
    }
    
    // Project target center onto segment (t clamped to [0,1])
    const t = Math.max(0, Math.min(1, ac.dot(ab) / abLenSq));
    const closest = a.add(ab.mul(t));
    
    // Distance from closest point on segment to target center
    const dx = closest.x - c.x;
    const dy = closest.y - c.y;
    const distSq = dx * dx + dy * dy;
    
    if (distSq <= toleranceSq) {
      return true;
    }
  }
  return false;
}

/**
 * Trace ray through scene with mirrors and lenses (refraction)
 * Handles both reflection (mirrors) and refraction (lenses with two faces)
 */
export function traceLensMixed(
  source: Source,
  mirrors: Mirror[],
  lenses: LensElement[],
  target?: Target,
  bounds?: { width: number; height: number }
) {
  const points: Vec2[] = [source.p];
  const segments: Array<{ start: Vec2; end: Vec2; color: string }> = [];
  const events: Array<{
    type: 'reflection' | 'refraction' | 'TIR' | 'hit';
    point: Vec2;
    normal?: Vec2;
    incidentAngle?: number;
    reflectedAngle?: number;
    refractedAngle?: number;
    refractiveIndex?: number;
    tir?: boolean;
  }> = [];
  
  let currentRay = new Ray(source.p, source.dir.norm());
  let hitTargetFlag = false;
  let reflections = 0;
  let refractions = 0;
  let currentMedium = N_AIR; // Start in air
  const insideLens = new Map<string, boolean>(); // Track which lens we're inside
  
  for (let step = 0; step < MAX_STEPS; step++) {
    // Check target hit first (clamp t >= 0 to avoid projecting behind ray)
    if (target) {
      const targetHit = rayCircle(currentRay, target.c, target.r + 5);
      if (targetHit && targetHit.t >= 0 && targetHit.t < 1000) {
        const hitPoint = currentRay.at(targetHit.t);
        points.push(hitPoint);
        segments.push({
          start: currentRay.p,
          end: hitPoint,
          color: step === 0 ? '#fbbf24' : '#22d3ee',
        });
        hitTargetFlag = true;
        events.push({
          type: 'hit',
          point: hitPoint,
        });
        break;
      }
    }
    
    // Find nearest intersection (mirror or lens)
    let nearestHit: { t: number; point: Vec2; normal: Vec2; distance: number; isEntry?: boolean } | null = null;
    let nearestElement: Mirror | LensElement | null = null;
    let elementType: 'mirror' | 'lens' = 'mirror';
    let minDist = Infinity;
    
    // Check mirrors
    for (const mirror of mirrors) {
      const hit = raySegment(currentRay, mirror.a, mirror.b);
      if (hit && hit.distance > EPSILON && hit.distance < minDist) {
        nearestHit = hit;
        nearestElement = mirror;
        elementType = 'mirror';
        minDist = hit.distance;
      }
    }
    
    // Check lenses (box intersection)
    for (const lens of lenses) {
      const hit = rayBoxIntersect(
        currentRay,
        lens.position,
        lens.width,
        lens.height,
        lens.rotation
      );
      if (hit && hit.distance > EPSILON && hit.distance < minDist) {
        nearestHit = hit;
        nearestElement = lens;
        elementType = 'lens';
        minDist = hit.distance;
      }
    }
    
    // Check bounds if no hit
    if (!nearestHit && bounds) {
      const tX = currentRay.dir.x !== 0 
        ? (currentRay.dir.x > 0 ? (bounds.width - currentRay.p.x) : -currentRay.p.x) / currentRay.dir.x
        : Infinity;
      const tY = currentRay.dir.y !== 0
        ? (currentRay.dir.y > 0 ? (bounds.height - currentRay.p.y) : -currentRay.p.y) / currentRay.dir.y
        : Infinity;
      
      const t = Math.min(tX, tY);
      if (t > EPSILON && t < 1000) {
        const endPoint = currentRay.at(t);
        points.push(endPoint);
        segments.push({
          start: currentRay.p,
          end: endPoint,
          color: step === 0 ? '#fbbf24' : '#22d3ee',
        });
        break;
      }
    }
    
    // No intersection found
    if (!nearestHit) break;
    
    // Add hit point to path
    points.push(nearestHit.point);
    segments.push({
      start: currentRay.p,
      end: nearestHit.point,
      color: step === 0 ? '#fbbf24' : '#22d3ee',
    });
    
    // Handle based on element type
    if (elementType === 'mirror' && nearestElement) {
      const mirror = nearestElement as Mirror;
      // Ensure normal points toward incoming ray
      let normal = nearestHit.normal;
      if (normal.dot(currentRay.dir) > 0) {
        normal = normal.mul(-1);
      }
      
      // Check for grazing incidence
      if (Math.abs(currentRay.dir.dot(normal)) < 1e-3) {
        break;
      }
      
      const thetaIn = angleToNormal(currentRay.dir.norm(), normal);
      const reflectedDir = reflect(currentRay.dir, normal);
      const thetaOut = angleToNormal(reflectedDir, normal);
      
      events.push({
        type: 'reflection',
        point: nearestHit.point,
        normal: normal,
        incidentAngle: thetaIn,
        reflectedAngle: thetaOut,
      });
      
      currentRay = new Ray(
        nearestHit.point.add(reflectedDir.mul(EPSILON)),
        reflectedDir.norm()
      );
      reflections++;
      
    } else if (elementType === 'lens' && nearestElement) {
      const lens = nearestElement as LensElement;
      const wasInside = insideLens.get(lens.id) || false;
      const isEntry = nearestHit.isEntry !== false; // Default to entry if not specified
      
      // Get world-space normal from intersection (already computed for the specific face)
      let n = nearestHit.normal;
      
      // Normal should oppose incoming ray for Snell's law
      // The normal from boxIntersect already points correctly (outward for exit, inward for entry)
      // But we need it to oppose the incoming ray
      if (n.dot(currentRay.dir) > 0) {
        n = n.mul(-1);
      }
      
      // Check for grazing incidence (nearly parallel to surface)
      if (Math.abs(currentRay.dir.dot(n)) < 1e-3) {
        break;
      }
      
      // Determine media: entering or exiting?
      let n1: number;
      let n2: number;
      
      if (wasInside || !isEntry) {
        // Exiting lens: material → air
        n1 = lens.refractiveIndex;
        n2 = N_AIR;
      } else {
        // Entering lens: air → material
        n1 = N_AIR;
        n2 = lens.refractiveIndex;
      }
      
      const thetaIn = angleToNormal(currentRay.dir.norm(), n);
      const { dir: refractedDir, tir } = refract(currentRay.dir, n, n1, n2);
      
      if (tir) {
        // Total Internal Reflection - treat as reflection
        const reflectedDir = reflect(currentRay.dir, n);
        const thetaOut = angleToNormal(reflectedDir, n);
        events.push({
          type: 'TIR',
          point: nearestHit.point,
          normal: n,
          incidentAngle: thetaIn,
          reflectedAngle: thetaOut,
          tir: true,
          refractiveIndex: n2,
        });
        currentRay = new Ray(
          nearestHit.point.add(reflectedDir.mul(EPSILON)),
          reflectedDir.norm()
        );
        reflections++; // TIR counts as reflection
        // TIR doesn't change inside state
      } else {
        // Normal refraction
        const thetaOut = angleToNormal(refractedDir, n);
        events.push({
          type: 'refraction',
          point: nearestHit.point,
          normal: n,
          incidentAngle: thetaIn,
          refractedAngle: thetaOut,
          refractiveIndex: n2,
        });
        
        // Create new ray from exit point
        currentRay = new Ray(
          nearestHit.point.add(refractedDir.mul(EPSILON)),
          refractedDir.norm()
        );
        
        // Update medium and inside state
        if (wasInside || !isEntry) {
          // Exiting: back to air
          currentMedium = N_AIR;
          insideLens.delete(lens.id);
          refractions++;
        } else {
          // Entering: into lens material - NOW FIND EXIT POINT IMMEDIATELY
          currentMedium = lens.refractiveIndex;
          insideLens.set(lens.id, true);
          refractions++; // Count entry refraction
          
          // Continue tracing from inside to find exit point on opposite face
          // Find exit intersection with the same lens
          const exitHit = rayBoxIntersect(
            currentRay,
            lens.position,
            lens.width,
            lens.height,
            lens.rotation
          );
          
          if (exitHit && exitHit.isEntry === false) {
            // Found exit point - add it to path
            points.push(exitHit.point);
            segments.push({
              start: currentRay.p,
              end: exitHit.point,
              color: step === 0 ? '#fbbf24' : '#22d3ee',
            });
            
            // Get exit face normal
            let exitNormal = exitHit.normal;
            if (exitNormal.dot(currentRay.dir) > 0) {
              exitNormal = exitNormal.mul(-1);
            }
            
            // Check for grazing at exit
            if (Math.abs(currentRay.dir.dot(exitNormal)) >= 1e-3) {
              // Refract at exit: material → air
              const exitThetaIn = angleToNormal(currentRay.dir.norm(), exitNormal);
              const { dir: exitDir, tir: exitTir } = refract(currentRay.dir, exitNormal, lens.refractiveIndex, N_AIR);
              
              if (!exitTir) {
                const exitThetaOut = angleToNormal(exitDir, exitNormal);
                events.push({
                  type: 'refraction',
                  point: exitHit.point,
                  normal: exitNormal,
                  incidentAngle: exitThetaIn,
                  refractedAngle: exitThetaOut,
                  refractiveIndex: lens.refractiveIndex, // Keep lens material for consistency (exit is back to air, but we track the lens material)
                });
                
                // Continue from exit point
                currentRay = new Ray(
                  exitHit.point.add(exitDir.mul(EPSILON)),
                  exitDir.norm()
                );
                currentMedium = N_AIR;
                insideLens.delete(lens.id);
                refractions++; // Count exit refraction
                
                // Skip to next iteration (don't process this as a separate step)
                continue;
              } else {
                // TIR at exit (rare but possible)
                const reflectedDir = reflect(currentRay.dir, exitNormal);
                events.push({
                  type: 'TIR',
                  point: exitHit.point,
                  normal: exitNormal,
                  incidentAngle: exitThetaIn,
                  reflectedAngle: angleToNormal(reflectedDir, exitNormal),
                  tir: true,
                  refractiveIndex: N_AIR,
                });
                currentRay = new Ray(
                  exitHit.point.add(reflectedDir.mul(EPSILON)),
                  reflectedDir.norm()
                );
                reflections++;
                continue;
              }
            }
          }
          // If exit not found immediately, continue normally (will find it next iteration)
        }
      }
    }
  }
  
  // Final target check
  if (target && !hitTargetFlag) {
    hitTargetFlag = pathHitsTarget(points, target);
  }
  
  return {
    points,
    segments,
    events,
    hitTarget: hitTargetFlag,
    reflections,
    refractions,
  };
}
