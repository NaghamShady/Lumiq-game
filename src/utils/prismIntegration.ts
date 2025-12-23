/**
 * Integration helpers for Prism Garden
 * Converts between OpticalElement and Prism types, handles multi-wavelength simulation
 */

import { Vec2 } from '../game/geometry/vec2';
import type { OpticalElement, Point } from './physics';
import type { Prism } from '../game/optics/prism';
import type { DispersiveMaterial } from '../game/physics/dispersion';
import { traceMultiWavelength, type RayPath, type Scene, type Source } from '../game/engine/traceMulti';
import type { SimulationResult } from './physics';
import { distance } from './physics';
import { getPrismLevel } from '../worlds/prismGarden/levels';

/**
 * Convert OpticalElement to Prism format for tracing
 */
export function elementToPrism(element: OpticalElement): Prism {
  const material = (element.properties?.prismMaterial || 'crown') as DispersiveMaterial;
  const apexAngleDeg = element.properties?.apexAngleDeg || 60;
  const width = element.properties?.prismWidth || 120;
  
  return {
    id: element.id,
    kind: 'prism',
    center: new Vec2(element.position.x, element.position.y),
    rotation: (element.angle * Math.PI) / 180,
    apexAngleDeg,
    material,
    width,
  };
}

/**
 * Convert RayPath[] to SimulationResult format
 */
export function rayPathsToSimulationResult(
  paths: RayPath[],
  source: Point,
  target?: Point
): SimulationResult {
  // Combine all paths into a single result
  const allPoints: Point[] = [];
  const allSegments: SimulationResult['segments'] = [];
  const allEvents: SimulationResult['events'] = [];
  
  let totalRefractions = 0;
  let totalReflections = 0;
  let hitTarget = false;
  
  // Use the first path's structure for the main path
  // For multi-wavelength, we'll render all paths separately but track overall stats
  if (paths.length > 0) {
    const firstPath = paths[0];
    allPoints.push(...firstPath.points.map(p => ({ x: p.x, y: p.y })));
    
    paths.forEach(path => {
      path.segments.forEach(seg => {
        allSegments.push({
          start: { x: seg.start.x, y: seg.start.y },
          end: { x: seg.end.x, y: seg.end.y },
          type: 'dispersed' as const,
          color: seg.color,
        });
      });
      
      path.events.forEach(evt => {
        allEvents.push({
          type: evt.type === 'TIR' ? 'TIR' : 'refraction',
          position: { x: evt.point.x, y: evt.point.y },
          refractedAngle: evt.thetaT,
          incidentAngle: evt.thetaI,
          refractiveIndex: evt.n2,
        });
        if (evt.type === 'refraction') {
          totalRefractions++;
        } else if (evt.type === 'TIR') {
          totalReflections++;
        }
      });
      
      if (path.hitTarget) {
        hitTarget = true;
      }
    });
  }
  
  // Calculate total path length (use longest path or average)
  const totalPathLength = paths.reduce((max, path) => {
    let pathLength = 0;
    for (let i = 0; i < path.points.length - 1; i++) {
      pathLength += distance(
        { x: path.points[i].x, y: path.points[i].y },
        { x: path.points[i + 1].x, y: path.points[i + 1].y }
      );
    }
    return Math.max(max, pathLength);
  }, 0);
  
  return {
    path: allPoints,
    hitTarget: target ? hitTarget : false,
    angles: allEvents.map(e => e.incidentAngle || 0),
    segments: allSegments,
    reflectionCount: totalReflections,
    refractionCount: totalRefractions,
    totalPathLength,
    events: allEvents,
    warnings: [],
    // Store ray paths with color band info for Prism Garden completion checking
    rayPaths: paths.map(p => ({
      band: p.band,
      color: p.color,
      hitTarget: p.hitTarget || false,
    })),
  };
}

/**
 * Simulate light path for Prism Garden (multi-wavelength)
 */
export function simulatePrismGardenPath(
  source: Point,
  initialDirection: { x: number; y: number },
  elements: OpticalElement[],
  target?: Point,
  canvasWidth: number = 800,
  canvasHeight: number = 600
): { result: SimulationResult; rayPaths: RayPath[] } {
  // Filter to prisms only (for now; mirrors can be added later)
  const prisms = elements
    .filter(el => el.type === 'prism')
    .map(elementToPrism);
  
  const scene: Scene = { prisms };
  
  const sourceVec = new Vec2(source.x, source.y);
  const dirVec = new Vec2(initialDirection.x, initialDirection.y).norm();
  
  const src: Source = {
    pos: sourceVec,
    dir: dirVec,
    isWhite: true, // Always white light in Prism Garden
  };
  
  // Trace multi-wavelength paths
  const rayPaths = traceMultiWavelength(scene, src);
  
  // Check target hits for each band
  if (target) {
    const targetRadius = 22; // Standard target radius
    rayPaths.forEach(path => {
      // Check if any segment of this path hits the target
      for (let i = 0; i < path.points.length - 1; i++) {
        const segStart = path.points[i];
        const segEnd = path.points[i + 1];
        const dist = distancePointToSegment(
          { x: target.x, y: target.y },
          { x: segStart.x, y: segStart.y },
          { x: segEnd.x, y: segEnd.y }
        );
        if (dist <= targetRadius) {
          path.hitTarget = true;
          break;
        }
      }
    });
  }
  
  const result = rayPathsToSimulationResult(rayPaths, source, target);
  
  // Debug logging for "C" band bug
  console.log('🌈 PRISM SIMULATION DEBUG:', { 
    rayPaths: rayPaths.map(p => ({ band: p.band, hitTarget: p.hitTarget, pointsCount: p.points?.length }))
  });
  
  return { result, rayPaths };
}

/**
 * Distance from point to line segment
 */
function distancePointToSegment(
  point: Point,
  segStart: Point,
  segEnd: Point
): number {
  const dx = segEnd.x - segStart.x;
  const dy = segEnd.y - segStart.y;
  const lengthSq = dx * dx + dy * dy;
  
  if (lengthSq === 0) {
    return distance(point, segStart);
  }
  
  const t = Math.max(0, Math.min(1, 
    ((point.x - segStart.x) * dx + (point.y - segStart.y) * dy) / lengthSq
  ));
  
  const closest = {
    x: segStart.x + t * dx,
    y: segStart.y + t * dy,
  };
  
  return distance(point, closest);
}

