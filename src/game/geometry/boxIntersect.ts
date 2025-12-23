import { Vec2 } from './vec2';
import { Ray } from './ray';

const EPSILON = 1e-6;

export interface BoxHit {
  t: number;
  point: Vec2;
  normal: Vec2; // World-space normal
  face: 'left' | 'right' | 'top' | 'bottom';
  distance: number;
  isEntry: boolean; // true if entering, false if exiting
}

/**
 * Intersect ray with axis-aligned box
 * Returns nearest positive intersection
 */
export function rayBoxIntersect(
  ray: Ray,
  center: Vec2,
  width: number,
  height: number,
  rotation: number
): BoxHit | null {
  const halfW = width / 2;
  const halfH = height / 2;

  // Transform ray to local space (box's local coordinates)
  const cos = Math.cos((rotation * Math.PI) / 180);
  const sin = Math.sin((rotation * Math.PI) / 180);

  // Transform ray origin to local space
  const localOrigin = ray.p.sub(center);
  const localOx = localOrigin.x * cos + localOrigin.y * sin;
  const localOy = -localOrigin.x * sin + localOrigin.y * cos;

  // Transform ray direction to local space (pure rotation)
  const localDx = ray.dir.x * cos + ray.dir.y * sin;
  const localDy = -ray.dir.x * sin + ray.dir.y * cos;

  // AABB intersection in local space
  const tMinX = localDx !== 0 ? (-halfW - localOx) / localDx : Infinity;
  const tMaxX = localDx !== 0 ? (halfW - localOx) / localDx : Infinity;
  const tMinY = localDy !== 0 ? (-halfH - localOy) / localDy : Infinity;
  const tMaxY = localDy !== 0 ? (halfH - localOy) / localDy : Infinity;

  const tNearX = Math.min(tMinX, tMaxX);
  const tFarX = Math.max(tMinX, tMaxX);
  const tNearY = Math.min(tMinY, tMaxY);
  const tFarY = Math.max(tMinY, tMaxY);

  const tNear = Math.max(tNearX, tNearY);
  const tFar = Math.min(tFarX, tFarY);

  if (tFar < 0 || tNear > tFar || tNear < EPSILON) {
    return null;
  }

  // Determine which face to use: entry (tNear) or exit (tFar)
  // Check if ray origin is inside box
  const isInside = localOx >= -halfW && localOx <= halfW && 
                   localOy >= -halfH && localOy <= halfH;
  
  const t = isInside ? (tFar >= 0 ? tFar : tNear) : (tNear >= 0 ? tNear : tFar);
  if (t < EPSILON) return null;

  // Find which face was hit
  const hitPointLocal = new Vec2(localOx + localDx * t, localOy + localDy * t);
  let face: 'left' | 'right' | 'top' | 'bottom';
  let normalLocal: Vec2;

  const distToLeft = Math.abs(hitPointLocal.x - (-halfW));
  const distToRight = Math.abs(hitPointLocal.x - halfW);
  const distToTop = Math.abs(hitPointLocal.y - (-halfH));
  const distToBottom = Math.abs(hitPointLocal.y - halfH);

  const minDist = Math.min(distToLeft, distToRight, distToTop, distToBottom);

  if (Math.abs(minDist - distToLeft) < 1e-6) {
    face = 'left';
    normalLocal = isInside ? new Vec2(1, 0) : new Vec2(-1, 0); // Exit points out, entry points in
  } else if (Math.abs(minDist - distToRight) < 1e-6) {
    face = 'right';
    normalLocal = isInside ? new Vec2(-1, 0) : new Vec2(1, 0);
  } else if (Math.abs(minDist - distToTop) < 1e-6) {
    face = 'top';
    normalLocal = isInside ? new Vec2(0, 1) : new Vec2(0, -1);
  } else {
    face = 'bottom';
    normalLocal = isInside ? new Vec2(0, -1) : new Vec2(0, 1);
  }

  // Transform normal back to world space (inverse rotation)
  const normalWorld = new Vec2(
    normalLocal.x * cos - normalLocal.y * sin,
    normalLocal.x * sin + normalLocal.y * cos
  );

  // Transform hit point back to world space
  const hitPointWorld = new Vec2(
    hitPointLocal.x * cos - hitPointLocal.y * sin,
    hitPointLocal.x * sin + hitPointLocal.y * cos
  ).add(center);

  return {
    t,
    point: hitPointWorld,
    normal: normalWorld.norm(),
    face,
    distance: t,
    isEntry: !isInside,
  };
}

