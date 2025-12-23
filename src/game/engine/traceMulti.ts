/**
 * Multi-wavelength ray tracing for Prism Garden
 * Traces white light through prisms, splitting into colored rays
 */

import { Vec2 } from '../geometry/vec2';
import { Ray } from '../geometry/ray';
import { raySegment } from '../geometry/intersections';
import { refract } from '../physics/refraction';
import { WAVELENGTHS, nOf, type Band } from '../physics/dispersion';
import { prismVertices, prismEdgeNormals, type Prism } from '../optics/prism';

export interface RayPath {
  band: Band;
  color: string;
  points: Vec2[];
  segments: Array<{
    start: Vec2;
    end: Vec2;
    color: string;
  }>;
  events: Array<{
    type: 'refraction' | 'TIR' | 'exit';
    point: Vec2;
    lambda: number;
    n1: number;
    n2: number;
    thetaI?: number;
    thetaT?: number;
  }>;
  hitTarget?: boolean;
}

export interface Scene {
  prisms: Prism[];
}

export interface Source {
  pos: Vec2;
  dir: Vec2; // unit vector (normalized)
  isWhite: boolean; // true for white light (spawns 6 rays)
}

const MAX_BOUNCES = 8;
const MAX_DISTANCE = 5000; // px

/**
 * Trace a single wavelength ray through prisms
 */
function traceBand(scene: Scene, src: Source, band: Band, lambdaNm: number, color: string): RayPath {
  let pos = src.pos.clone();
  let dir = src.dir.norm();
  let mediumN = 1.0; // air
  const points: Vec2[] = [pos.clone()];
  const segments: RayPath['segments'] = [];
  const events: RayPath['events'] = [];

  let distanceTraveled = 0;
  let bounces = 0;

  while (bounces < MAX_BOUNCES && distanceTraveled < MAX_DISTANCE) {
    // Find closest intersection with any prism edge
    let best: {
      t: number;
      prism: Prism;
      edgeIdx: number;
      hit: Vec2;
      normal: Vec2;
      entering: boolean;
    } | null = null;

    for (const prism of scene.prisms) {
      const verts = prismVertices(prism);
      const norms = prismEdgeNormals(verts);

      // Three edges: 0-1, 1-2, 2-0
      const edges: Array<[Vec2, Vec2, number]> = [
        [verts[0], verts[1], 0],
        [verts[1], verts[2], 1],
        [verts[2], verts[0], 2],
      ];

      for (const [a, b, idx] of edges) {
        const ray = new Ray(pos, dir);
        const hit = raySegment(ray, a, b);
        // Use more lenient threshold - allow intersections up to 0.5px away
        if (!hit || hit.t < 0.1) continue;

        const hitPoint = hit.point;
        const normal = hit.normal;

        // Determine if entering or exiting
        // Check if previous point was inside or outside prism
        const prevInside = isPointInsidePrism(pos, verts);
        const entering = !prevInside;

        // Normal should point from current medium to next medium
        const correctNormal = entering ? normal.mul(-1) : normal;

        if (!best || hit.t < best.t) {
          best = {
            t: hit.t,
            prism,
            edgeIdx: idx,
            hit: hitPoint,
            normal: correctNormal,
            entering,
          };
        }
      }
    }

    if (!best) {
      // No more intersections; extend ray to screen edge
      const farPoint = pos.add(dir.mul(2000));
      points.push(farPoint);
      segments.push({
        start: points[points.length - 2],
        end: farPoint,
        color,
      });
      break;
    }

    // Move to hit point
    const hitPoint = best.hit;
    const segmentStart = points[points.length - 1];
    points.push(hitPoint.clone());
    segments.push({
      start: segmentStart,
      end: hitPoint,
      color,
    });

    distanceTraveled += best.t;
    pos = hitPoint;

    // Compute refractive indices
    const nOut = 1.0; // air
    const nIn = nOf(best.prism.material, lambdaNm);
    const n1 = best.entering ? mediumN : nIn;
    const n2 = best.entering ? nIn : nOut;

    // Compute angles for debug
    const incidentAngle = Math.acos(Math.max(-1, Math.min(1, -dir.dot(best.normal))));
    const thetaI = incidentAngle * 180 / Math.PI;

    // Apply refraction
    const { dir: newDir, tir } = refract(dir, best.normal, n1, n2);

    if (tir) {
      // Total Internal Reflection
      const reflected = dir.sub(best.normal.mul(2 * dir.dot(best.normal)));
      dir = reflected.norm();
      
      events.push({
        type: 'TIR',
        point: hitPoint.clone(),
        lambda: lambdaNm,
        n1,
        n2,
        thetaI,
      });
      // Medium unchanged
    } else {
      dir = newDir;
      mediumN = n2;
      
      const transmittedAngle = Math.acos(Math.max(-1, Math.min(1, -dir.dot(best.normal))));
      const thetaT = transmittedAngle * 180 / Math.PI;
      
      events.push({
        type: 'refraction',
        point: hitPoint.clone(),
        lambda: lambdaNm,
        n1,
        n2,
        thetaI,
        thetaT,
      });
    }

    bounces++;
  }

  return {
    band,
    color,
    points,
    segments,
    events,
    hitTarget: false, // Set by external target check
  };
}

/**
 * Check if point is inside prism triangle
 */
function isPointInsidePrism(point: Vec2, verts: [Vec2, Vec2, Vec2]): boolean {
  const [v0, v1, v2] = verts;
  
  const v0v1 = v1.sub(v0);
  const v0v2 = v2.sub(v0);
  const v0p = point.sub(v0);
  
  const dot00 = v0v2.dot(v0v2);
  const dot01 = v0v2.dot(v0v1);
  const dot02 = v0v2.dot(v0p);
  const dot11 = v0v1.dot(v0v1);
  const dot12 = v0v1.dot(v0p);
  
  const invDenom = 1 / (dot00 * dot11 - dot01 * dot01);
  const u = (dot11 * dot02 - dot01 * dot12) * invDenom;
  const v = (dot00 * dot12 - dot01 * dot02) * invDenom;
  
  return u >= 0 && v >= 0 && u + v <= 1;
}

/**
 * Trace white light through scene, splitting into colored rays
 */
export function traceMultiWavelength(scene: Scene, src: Source): RayPath[] {
  if (!src.isWhite) {
    // Fallback: treat as white light
    return traceMultiWavelength(scene, { ...src, isWhite: true });
  }

  return WAVELENGTHS.map(w => traceBand(scene, src, w.band, w.lambda, w.color));
}

