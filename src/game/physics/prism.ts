import { Vec2 } from '../geometry/vec2';

/**
 * Cauchy equation for BK7 glass
 * n(λ) = 1.5046 + 0.00420 / (λ²)
 * λ in micrometers
 */

export const WAVELENGTHS = {
  RED: 0.700,    // μm
  GREEN: 0.546,  // μm
  BLUE: 0.435,   // μm
} as const;

/**
 * Calculate refractive index using Cauchy equation
 */
export function cauchyIndex(wavelength: number): number {
  // n(λ) = 1.5046 + 0.00420 / (λ²)
  const lambdaSq = wavelength * wavelength;
  return 1.5046 + 0.00420 / lambdaSq;
}

/**
 * Get refractive indices for RGB
 */
export function getRGBIndices(): { r: number; g: number; b: number } {
  return {
    r: cauchyIndex(WAVELENGTHS.RED),
    g: cauchyIndex(WAVELENGTHS.GREEN),
    b: cauchyIndex(WAVELENGTHS.BLUE),
  };
}

/**
 * Prism geometry
 */
export interface Prism {
  vertices: Vec2[];  // Triangle vertices
  rotation: number;  // Rotation in radians
}
