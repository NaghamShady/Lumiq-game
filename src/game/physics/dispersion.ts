/**
 * Dispersion physics for Prism Garden
 * Wavelength-based refractive index calculations using Cauchy equation
 */

export type DispersiveMaterial = 'crown' | 'flint' | 'diamond';

export const DISPERSION_MATERIALS: Record<DispersiveMaterial, { A: number; B: number; label: string }> = {
  crown:   { A: 1.5046, B: 0.00420, label: 'Crown (BK7)' },   // low/medium dispersion
  flint:   { A: 1.6200, B: 0.01350, label: 'Flint' },         // higher dispersion
  diamond: { A: 2.4100, B: 0.02000, label: 'Diamond' },       // very high dispersion (stylized)
};

export const WAVELENGTHS = [
  { band: 'R' as const, lambda: 700, color: '#ff3b30' },
  { band: 'O' as const, lambda: 620, color: '#ff9500' },
  { band: 'Y' as const, lambda: 580, color: '#ffd60a' },
  { band: 'G' as const, lambda: 546, color: '#34c759' },
  { band: 'B' as const, lambda: 486, color: '#0a84ff' },
  { band: 'V' as const, lambda: 436, color: '#af52de' },
] as const;

export type Band = typeof WAVELENGTHS[number]['band'];

/**
 * Cauchy equation: n(λ) = A + B / λ^2, λ in micrometers
 * @param material Material type
 * @param lambdaNm Wavelength in nanometers
 * @returns Refractive index
 */
export function nOf(material: DispersiveMaterial, lambdaNm: number): number {
  const { A, B } = DISPERSION_MATERIALS[material];
  const microns = lambdaNm / 1_000;
  return A + B / (microns * microns);
}

/**
 * Get all refractive indices for a material (useful for debugging)
 */
export function getIndicesForMaterial(material: DispersiveMaterial): Record<Band, number> {
  const result = {} as Record<Band, number>;
  for (const w of WAVELENGTHS) {
    result[w.band] = nOf(material, w.lambda);
  }
  return result;
}

