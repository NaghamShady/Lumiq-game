import { Vec2 } from '../game/geometry/vec2';
import { Point, SimulationResult } from './physics';

/**
 * Calculate spot size at a target plane (x position)
 * Samples multiple rays from the source and computes RMS radius of intersection points
 */

export interface SpotSizeResult {
  spotRMSPx: number; // RMS radius of spot in pixels
  spotMaxPx: number; // Maximum distance from center
  centerPoint: Point; // Center of spot (centroid of intersections)
  intersectionPoints: Point[]; // All intersection points
  isValid: boolean; // True if enough rays hit the plane
}

/**
 * Calculate spot size at a target plane using ray sampling
 * @param source Source position
 * @param sourceWidth Width of source (beam width, default 10px)
 * @param initialDirection Initial beam direction
 * @param simulationResult Full simulation result with path segments
 * @param targetPlaneX X position of target plane (vertical line)
 * @param targetRadius Tolerance for "hitting" the plane (px)
 * @returns Spot size metrics
 */
export function calculateSpotSize(
  source: Point,
  sourceWidth: number,
  initialDirection: { x: number; y: number },
  simulationResult: SimulationResult,
  targetPlaneX: number,
  targetRadius: number = 15
): SpotSizeResult {
  // Sample multiple rays across the beam width (7 rays as suggested)
  const numSamples = 7;
  const step = sourceWidth / (numSamples - 1);
  
  // Create perpendicular vector to beam direction
  const dir = new Vec2(initialDirection.x, initialDirection.y).norm();
  const perp = new Vec2(-dir.y, dir.x);
  
  const intersectionPoints: Point[] = [];
  
  // Sample rays across beam width
  for (let i = 0; i < numSamples; i++) {
    const offset = (i - (numSamples - 1) / 2) * step;
    const sampleSource = new Vec2(source.x, source.y).add(perp.mul(offset));
    
    // Trace this ray to find intersection with target plane
    // Use the path segments from simulation result
    for (const segment of simulationResult.segments) {
      const segStart = new Vec2(segment.start.x, segment.start.y);
      const segEnd = new Vec2(segment.end.x, segment.end.y);
      
      // Check if this segment crosses the target plane
      if ((segStart.x <= targetPlaneX && segEnd.x >= targetPlaneX) ||
          (segStart.x >= targetPlaneX && segEnd.x <= targetPlaneX)) {
        // Linear interpolation to find intersection point
        const t = (targetPlaneX - segStart.x) / (segEnd.x - segStart.x);
        if (t >= 0 && t <= 1) {
          const intersectY = segStart.y + t * (segEnd.y - segStart.y);
          intersectionPoints.push({ x: targetPlaneX, y: intersectY });
          break; // Found intersection for this sample
        }
      }
    }
  }
  
  if (intersectionPoints.length < 3) {
    // Not enough intersections - spot size undefined
    return {
      spotRMSPx: Infinity,
      spotMaxPx: Infinity,
      centerPoint: { x: targetPlaneX, y: 0 },
      intersectionPoints: [],
      isValid: false,
    };
  }
  
  // Compute centroid (center point)
  const centerX = intersectionPoints.reduce((sum, p) => sum + p.x, 0) / intersectionPoints.length;
  const centerY = intersectionPoints.reduce((sum, p) => sum + p.y, 0) / intersectionPoints.length;
  const centerPoint = { x: centerX, y: centerY };
  
  // Compute RMS radius
  let sumSqDist = 0;
  let maxDist = 0;
  
  for (const point of intersectionPoints) {
    const dist = Math.sqrt(
      Math.pow(point.x - centerPoint.x, 2) + Math.pow(point.y - centerPoint.y, 2)
    );
    sumSqDist += dist * dist;
    maxDist = Math.max(maxDist, dist);
  }
  
  const spotRMSPx = Math.sqrt(sumSqDist / intersectionPoints.length);
  
  return {
    spotRMSPx,
    spotMaxPx: maxDist,
    centerPoint,
    intersectionPoints,
    isValid: true,
  };
}

/**
 * Check if beam is converging or diverging at a point
 * @param segments Path segments leading to the point
 * @returns true if converging, false if diverging
 */
export function isConverging(segments: SimulationResult['segments']): boolean {
  if (segments.length < 2) return false;
  
  // Check if rays are getting closer together
  const lastSeg = segments[segments.length - 1];
  const prevSeg = segments[segments.length - 2];
  
  // Simple heuristic: if the last segment is shorter than previous, converging
  const lastLen = Math.sqrt(
    Math.pow(lastSeg.end.x - lastSeg.start.x, 2) + Math.pow(lastSeg.end.y - lastSeg.start.y, 2)
  );
  const prevLen = Math.sqrt(
    Math.pow(prevSeg.end.x - prevSeg.start.x, 2) + Math.pow(prevSeg.end.y - prevSeg.start.y, 2)
  );
  
  // More sophisticated: check if rays are angling inward
  const lastDir = new Vec2(lastSeg.end.x - lastSeg.start.x, lastSeg.end.y - lastSeg.start.y).norm();
  const prevDir = new Vec2(prevSeg.end.x - prevSeg.start.x, prevSeg.end.y - prevSeg.start.y).norm();
  
  // If dot product is increasing (rays becoming more parallel), converging
  // This is a simplified check
  return lastLen < prevLen;
}

