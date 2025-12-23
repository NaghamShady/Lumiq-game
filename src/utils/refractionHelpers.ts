import { Vec2 } from '../game/geometry/vec2';
import { Ray } from '../game/geometry/ray';
import { refract } from '../game/physics/refraction';
import { rayBoxIntersect } from '../game/geometry/boxIntersect';
import { Point, Vector } from './physics';

const N_AIR = 1.00;

/**
 * Find optimal lens rotation angle to hit target
 * Returns angle in degrees, or null if unreachable
 */
export function findLensAngleToHitTarget(
  source: Point,
  target: Point,
  lensPosition: Point,
  lensWidth: number,
  lensHeight: number,
  refractiveIndex: number
): { angle: number; hitPoint: Point } | null {
  // Sample rotations from -89° to +89° in 1° steps
  let bestAngle: number | null = null;
  let bestHitPoint: Point | null = null;
  let minDistance = Infinity;

  // Create ray from source pointing toward lens center
  const sourceVec = new Vec2(source.x, source.y);
  const dirToLens = new Vec2(
    lensPosition.x - source.x,
    lensPosition.y - source.y
  ).norm();
  const sourceRay = new Ray(sourceVec, dirToLens);

  for (let angle = -89; angle <= 89; angle++) {
    // Test box intersection at this angle
    const lensCenter = new Vec2(lensPosition.x, lensPosition.y);
    const hit = rayBoxIntersect(
      sourceRay,
      lensCenter,
      lensWidth,
      lensHeight,
      angle
    );

    if (!hit || !hit.isEntry) continue;

    // Compute refraction at entry face
    const incidentDir = sourceRay.dir;
    const normal = hit.normal;
    
    // Ensure normal opposes incoming ray
    let n = normal;
    if (n.dot(incidentDir) > 0) {
      n = n.mul(-1);
    }

    const { dir: refractedDir, tir } = refract(incidentDir, n, N_AIR, refractiveIndex);
    
    if (tir) continue; // Skip TIR cases for now

    // Create refracted ray
    const refractedRay = new Ray(hit.point, refractedDir);
    
    // Check if refracted ray hits target
    const targetCenter = new Vec2(target.x, target.y);
    const targetRadius = 15; // Approximate target radius
    
    // Segment-circle intersection test
    const toTarget = targetCenter.sub(refractedRay.p);
    const proj = toTarget.dot(refractedRay.dir);
    
    if (proj > 0) {
      const projPoint = refractedRay.p.add(refractedRay.dir.mul(proj));
      const distToCenter = projPoint.sub(targetCenter).len();
      
      if (distToCenter <= targetRadius + 5) {
        // This angle works! Use the distance as tiebreaker (prefer closer angles)
        const angleDist = Math.abs(angle);
        if (distToCenter < minDistance) {
          minDistance = distToCenter;
          bestAngle = angle;
          bestHitPoint = { x: hit.point.x, y: hit.point.y };
        }
      }
    }
  }

  if (bestAngle !== null && bestHitPoint) {
    return { angle: bestAngle, hitPoint: bestHitPoint };
  }

  return null;
}

/**
 * Compute refracted direction for a lens at given angle
 */
export function computeLensRefraction(
  source: Point,
  lensPosition: Point,
  lensWidth: number,
  lensHeight: number,
  lensAngle: number,
  refractiveIndex: number
): { hitPoint: Point; refractedDir: Vector; normal: Vector } | null {
  const sourceVec = new Vec2(source.x, source.y);
  const dirToLens = new Vec2(
    lensPosition.x - source.x,
    lensPosition.y - source.y
  ).norm();
  const sourceRay = new Ray(sourceVec, dirToLens);

  const lensCenter = new Vec2(lensPosition.x, lensPosition.y);
  const hit = rayBoxIntersect(
    sourceRay,
    lensCenter,
    lensWidth,
    lensHeight,
    lensAngle
  );

  if (!hit || !hit.isEntry) return null;

  let normal = hit.normal;
  if (normal.dot(sourceRay.dir) > 0) {
    normal = normal.mul(-1);
  }

  const { dir: refractedDir, tir } = refract(sourceRay.dir, normal, N_AIR, refractiveIndex);
  
  if (tir) return null;

  return {
    hitPoint: { x: hit.point.x, y: hit.point.y },
    refractedDir: { x: refractedDir.x, y: refractedDir.y },
    normal: { x: normal.x, y: normal.y },
  };
}

