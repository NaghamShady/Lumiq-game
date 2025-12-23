import { describe, it, expect } from 'vitest';
import { cauchyIndex, getRGBIndices, WAVELENGTHS } from '../game/physics/prism';

describe('Prism Dispersion', () => {
  it('should calculate different indices for R/G/B (blue > green > red)', () => {
    const indices = getRGBIndices();
    
    // Cauchy equation: n(λ) = 1.5046 + 0.00420 / (λ²)
    // Blue has shorter wavelength → higher index
    // Red has longer wavelength → lower index
    
    expect(indices.b).toBeGreaterThan(indices.g);
    expect(indices.g).toBeGreaterThan(indices.r);
    
    // Verify values
    const nR = cauchyIndex(WAVELENGTHS.RED);
    const nG = cauchyIndex(WAVELENGTHS.GREEN);
    const nB = cauchyIndex(WAVELENGTHS.BLUE);
    
    expect(nB).toBeGreaterThan(nG);
    expect(nG).toBeGreaterThan(nR);
  });
  
  it('should produce higher index for shorter wavelength', () => {
    const n700 = cauchyIndex(0.700); // Red
    const n546 = cauchyIndex(0.546); // Green
    const n435 = cauchyIndex(0.435); // Blue
    
    expect(n435).toBeGreaterThan(n546);
    expect(n546).toBeGreaterThan(n700);
  });
  
  it('should match expected values for BK7 glass', () => {
    const nR = cauchyIndex(WAVELENGTHS.RED);
    const nG = cauchyIndex(WAVELENGTHS.GREEN);
    const nB = cauchyIndex(WAVELENGTHS.BLUE);
    
    // Expected: n = 1.5046 + 0.00420 / (λ²)
    const expectedR = 1.5046 + 0.00420 / (0.700 * 0.700); // ≈ 1.5131
    const expectedG = 1.5046 + 0.00420 / (0.546 * 0.546); // ≈ 1.5187
    const expectedB = 1.5046 + 0.00420 / (0.435 * 0.435); // ≈ 1.5266
    
    expect(nR).toBeCloseTo(expectedR, 4);
    expect(nG).toBeCloseTo(expectedG, 4);
    expect(nB).toBeCloseTo(expectedB, 4);
  });
});
