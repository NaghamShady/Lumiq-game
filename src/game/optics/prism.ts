/**
 * Prism geometry and utilities
 * Triangular prism elements for dispersion simulation
 */

import { Vec2 } from '../geometry/vec2';
import type { DispersiveMaterial } from '../physics/dispersion';

export interface Prism {
  id: string;
  kind: 'prism';
  center: Vec2;
  rotation: number;         // radians
  apexAngleDeg: number;     // default 60
  material: DispersiveMaterial; // default 'crown'
  width: number;            // tip-to-base "height" of triangle, default ~120
}

/**
 * Rotate a point around origin
 */
function rotatePoint(p: Vec2, angle: number): Vec2 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return new Vec2(
    p.x * c - p.y * s,
    p.x * s + p.y * c
  );
}

/**
 * Returns triangle vertices in world space, CCW
 * Apex is at top, base is at bottom
 */
export function prismVertices(p: Prism): [Vec2, Vec2, Vec2] {
  // Build in local space with apex at (0,0) and base centered on x-axis
  const apex = new Vec2(0, 0);
  const halfApex = (p.apexAngleDeg * Math.PI / 180) / 2;
  const baseHalfWidth = p.width * Math.tan(halfApex);
  const v2 = new Vec2(-baseHalfWidth, p.width);
  const v3 = new Vec2(baseHalfWidth, p.width);

  // Rotate + translate to center
  const verts: [Vec2, Vec2, Vec2] = [
    rotatePoint(apex, p.rotation).add(new Vec2(p.center.x, p.center.y)),
    rotatePoint(v2, p.rotation).add(new Vec2(p.center.x, p.center.y)),
    rotatePoint(v3, p.rotation).add(new Vec2(p.center.x, p.center.y)),
  ];

  return verts;
}

/**
 * Prism edge normals pointing OUT of the polygon (screen-space CCW)
 */
export function prismEdgeNormals(verts: [Vec2, Vec2, Vec2]): [Vec2, Vec2, Vec2] {
  const n = (a: Vec2, b: Vec2): Vec2 => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    // outward normal for CCW polygon is (dy, -dx)
    return new Vec2(dy / len, -dx / len);
  };
  return [
    n(verts[0], verts[1]),
    n(verts[1], verts[2]),
    n(verts[2], verts[0])
  ];
}

/**
 * Check if a point is inside the prism triangle
 */
export function pointInPrism(point: Vec2, verts: [Vec2, Vec2, Vec2]): boolean {
  const [v0, v1, v2] = verts;
  
  // Barycentric coordinates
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

