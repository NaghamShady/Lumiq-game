import { Vec2 } from '../geometry/vec2';
import { Ray } from '../geometry/ray';
import type { LensGeometry } from './lens';
import { computeFocalLength } from './lens';

/**
 * Thin-lens mode: Direct image calculation using 1/f = 1/do + 1/di
 * This mode bypasses ray tracing and directly computes where the image forms.
 */

export interface ThinLensResult {
  imagePoint: Vec2 | null; // Real image point (for convex/positive f)
  virtualImagePoint: Vec2 | null; // Virtual image point (for concave/negative f)
  magnification: number; // Image size / object size
  imageDistance: number; // |di| in pixels
  objectDistance: number; // do in pixels
  focalLength: number; // f in pixels
}

/**
 * Compute image point using thin-lens equation: 1/f = 1/do + 1/di
 * @param objectPoint Position of object (source)
 * @param lens Lens geometry
 * @param nOutside Refractive index of surrounding medium
 * @returns Image point and related info
 */
export function computeImagePoint(
  objectPoint: Vec2,
  lens: LensGeometry,
  nOutside: number = 1.0
): ThinLensResult {
  const f = computeFocalLength(lens, nOutside);
  
  // Object distance: distance from object to lens center along principal axis
  const lensAxis = new Vec2(
    Math.cos((lens.rotation * Math.PI) / 180),
    Math.sin((lens.rotation * Math.PI) / 180)
  );
  
  // Project object point onto lens principal axis
  const toLens = lens.center.sub(objectPoint);
  const alongAxis = lensAxis.mul(lensAxis.dot(toLens));
  const do_actual = alongAxis.len(); // Object distance (signed)
  const do_signed = lensAxis.dot(toLens) < 0 ? do_actual : -do_actual;
  
  if (Math.abs(f) < 1e-6 || Math.abs(do_signed) < 1e-6) {
    // Degenerate case: infinite or zero focal length, or object at lens
    return {
      imagePoint: null,
      virtualImagePoint: null,
      magnification: 1,
      imageDistance: Infinity,
      objectDistance: do_actual,
      focalLength: f,
    };
  }
  
  // Thin-lens equation: 1/f = 1/do + 1/di
  // Solving for di: 1/di = 1/f - 1/do
  // di = 1 / (1/f - 1/do) = (f * do) / (do - f)
  const di_signed = (f * do_signed) / (do_signed - f);
  
  // Image point is along the axis from lens center
  const imagePointAlongAxis = lensAxis.mul(di_signed);
  const imagePoint = lens.center.add(imagePointAlongAxis);
  
  // Magnification: M = -di/do (negative means inverted)
  const magnification = -di_signed / do_signed;
  
  // For concave lenses (f < 0), if di < 0, the image is virtual
  const isVirtual = di_signed < 0;
  
  return {
    imagePoint: isVirtual ? null : imagePoint,
    virtualImagePoint: isVirtual ? imagePoint : null,
    magnification: Math.abs(magnification),
    imageDistance: Math.abs(di_signed),
    objectDistance: do_actual,
    focalLength: f,
  };
}

/**
 * Trace parallel rays through a thin lens (for principal ray visualization)
 * Returns the focus point where parallel rays converge (or diverge from for concave)
 */
export function getFocusPoint(
  lens: LensGeometry,
  nOutside: number = 1.0,
  direction: Vec2 // Direction of incoming parallel rays
): { realFocus: Vec2 | null; virtualFocus: Vec2 | null } {
  const f = computeFocalLength(lens, nOutside);
  
  if (Math.abs(f) < 1e-6) {
    return { realFocus: null, virtualFocus: null };
  }
  
  // Principal axis direction
  const lensAxis = new Vec2(
    Math.cos((lens.rotation * Math.PI) / 180),
    Math.sin((lens.rotation * Math.PI) / 180)
  );
  
  // For convex (f > 0): parallel rays converge at F on the opposite side
  // For concave (f < 0): parallel rays appear to diverge from F on the same side (virtual)
  const focusDistance = Math.abs(f);
  const focusPoint = lens.center.add(lensAxis.mul(f > 0 ? focusDistance : -focusDistance));
  
  return {
    realFocus: f > 0 ? focusPoint : null,
    virtualFocus: f < 0 ? focusPoint : null,
  };
}

/**
 * Get 2F points (twice focal length) for principal ray visualization
 */
export function get2FPoints(
  lens: LensGeometry,
  nOutside: number = 1.0
): { f2Front: Vec2; f2Back: Vec2 } {
  const f = computeFocalLength(lens, nOutside);
  const lensAxis = new Vec2(
    Math.cos((lens.rotation * Math.PI) / 180),
    Math.sin((lens.rotation * Math.PI) / 180)
  );
  
  const f2 = Math.abs(f) * 2;
  const f2Front = lens.center.sub(lensAxis.mul(f2));
  const f2Back = lens.center.add(lensAxis.mul(f2));
  
  return { f2Front, f2Back };
}

