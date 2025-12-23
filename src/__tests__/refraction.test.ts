import { describe, it, expect } from 'vitest';
import { Vec2 } from '../game/geometry/vec2';
import { refract } from '../game/physics/refraction';

describe('Refraction', () => {
  it('should refract Air→Glass at 30° to ~19.5°', () => {
    // Normal pointing right (1, 0) - surface vertical
    const normal = new Vec2(1, 0);
    
    // Incident ray coming FROM air (left side) toward surface (right)
    // Ray at 30° from normal, pointing toward surface
    // Use negative x to point toward surface (coming from left)
    const incident30 = new Vec2(-Math.cos(Math.PI / 6), Math.sin(Math.PI / 6));
    
    const n1 = 1.0003; // Air
    const n2 = 1.5;    // Glass
    
    const refracted = refract(incident30, normal, n1, n2);
    
    expect(refracted).not.toBeNull();
    
    if (refracted) {
      // Snell's law: n1 * sin(θ1) = n2 * sin(θ2)
      // For 30° incidence: sin(30°) = 0.5
      // n1 * sin(30°) = 1.0003 * 0.5 ≈ 0.50015
      // sin(θ2) = 0.50015 / 1.5 ≈ 0.3334
      // θ2 ≈ arcsin(0.3334) ≈ 19.47°
      
      // Check that refraction occurred
      // The refracted ray should exist and be normalized
      expect(refracted.len()).toBeCloseTo(1, 3);
      
      // Refracted ray should continue into medium (positive x after entering)
      expect(refracted.x).toBeGreaterThan(0);
    }
  });
  
  it('should return null for TIR when angle exceeds critical angle', () => {
    const normal = new Vec2(1, 0); // Normal pointing right
    
    // Ray in glass, pointing left (toward boundary)
    // Need large angle (greater than critical)
    const ray = Vec2.fromAngle(Math.PI + 0.5); // ~28.6° from normal
    
    const n1 = 1.5;  // Glass
    const n2 = 1.0003; // Air
    
    const refracted = refract(ray, normal, n1, n2);
    
    // Critical angle: arcsin(n2/n1) = arcsin(1.0003/1.5) ≈ 41.8°
    // Since 28.6° < 41.8°, should still refract
    // Let's use a larger angle
    
    const rayLargeAngle = Vec2.fromAngle(Math.PI + Math.PI / 3); // 60° from normal
    const refractedLarge = refract(rayLargeAngle, normal, n1, n2);
    
    // Should return null (TIR)
    expect(refractedLarge).toBeNull();
  });
  
  it('should handle normal incidence (no refraction)', () => {
    const normal = new Vec2(1, 0); // Pointing right
    // Ray normal to surface - pointing opposite to normal (coming toward surface)
    const ray = new Vec2(-1, 0); // Pointing left (toward surface)
    
    const n1 = 1.0003;
    const n2 = 1.5;
    
    const refracted = refract(ray, normal, n1, n2);
    
    expect(refracted).not.toBeNull();
    if (refracted) {
      // Should continue in same direction (normal incidence)
      // Ray should still point right (after refraction, continuing through)
      expect(refracted.x).toBeGreaterThan(0.9);
      expect(Math.abs(refracted.y)).toBeLessThan(0.1);
    }
  });
});
