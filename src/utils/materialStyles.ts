/**
 * Material-specific styles and properties for lenses
 */

export interface MaterialStyle {
  name: string;
  n: number;
  color: string;
  opacity: number;
  glowColor: string;
  borderColor: string;
  borderRadius: number; // percentage or specific value
  shape: 'ellipse' | 'rounded-rect' | 'hexagon';
  bloomIntensity: number;
  rippleEnabled: boolean;
  dispersionEnabled: boolean;
}

export const MATERIALS: Record<string, MaterialStyle> = {
  air: {
    name: 'Air',
    n: 1.00,
    color: '#87CEEB', // Sky blue
    opacity: 0.2,
    glowColor: '#87CEEB80',
    borderColor: '#87CEEB',
    borderRadius: 4,
    shape: 'rounded-rect',
    bloomIntensity: 0.1,
    rippleEnabled: false,
    dispersionEnabled: false,
  },
  water: {
    name: 'Water',
    n: 1.33,
    color: '#06B6D4', // Cyan
    opacity: 0.6,
    glowColor: '#06B6D4A0',
    borderColor: '#22D3EE',
    borderRadius: 50, // Ellipse
    shape: 'ellipse',
    bloomIntensity: 0.3,
    rippleEnabled: true,
    dispersionEnabled: false,
  },
  glass: {
    name: 'Glass',
    n: 1.50,
    color: '#E0F2FE', // Light blue-white
    opacity: 0.7,
    glowColor: '#60A5FA80',
    borderColor: '#93C5FD',
    borderRadius: 8,
    shape: 'rounded-rect',
    bloomIntensity: 0.6,
    rippleEnabled: false,
    dispersionEnabled: false,
  },
  diamond: {
    name: 'Diamond',
    n: 2.42,
    color: '#FFFFFF',
    opacity: 0.85,
    glowColor: '#FFFFFFA0',
    borderColor: '#F3F4F6',
    borderRadius: 0, // Sharp corners
    shape: 'hexagon',
    bloomIntensity: 0.9,
    rippleEnabled: false,
    dispersionEnabled: true,
  },
};

/**
 * Get material style from refractive index
 */
export function getMaterialFromN(n: number): MaterialStyle {
  if (n >= 2.0) return MATERIALS.diamond;
  if (n >= 1.5) return MATERIALS.glass;
  if (n >= 1.33) return MATERIALS.water;
  return MATERIALS.air;
}

/**
 * Calculate beam intensity based on refractive index
 * intensity = 1 / n (Diamond = dimmer but sharper, Water = brighter and softer)
 */
export function getBeamIntensity(n: number): number {
  const baseIntensity = 1 / n;
  // Normalize to 0.4 - 1.0 range for visible beams
  return Math.max(0.4, Math.min(1.0, baseIntensity * 1.33));
}

/**
 * Calculate beam sharpness based on refractive index
 * Higher n = sharper beam edges
 */
export function getBeamSharpness(n: number): number {
  // Diamond beams have sharper edges (more defined)
  return Math.min(1.0, n / 2.42);
}

