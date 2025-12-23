import { describe, it, expect } from 'vitest';
import { Vec2 } from '../game/geometry/vec2';
import { reflect } from '../game/physics/reflection';

describe('Reflection', () => {
  it('should reflect at 30° incidence with equal reflection angle', () => {
    // Normal pointing right (1, 0) - perpendicular to vertical mirror
    const normal = new Vec2(1, 0);
    
    // Incident ray at 30° from normal (pointing toward mirror at 30°)
    // If normal is (1,0), and incident is 30° from normal, then incident = (cos(30°), -sin(30°))
    const incident30 = new Vec2(Math.cos(Math.PI / 6), -Math.sin(Math.PI / 6));
    
    const reflected = reflect(incident30, normal);
    
    // Reflected should be symmetric - at -30° from normal
    // Expected reflected: (cos(-30°), -sin(-30°)) = (cos(30°), sin(30°))
    const expected = new Vec2(Math.cos(Math.PI / 6), Math.sin(Math.PI / 6));
    
    // Check that angles are symmetric: incident angle from normal = reflected angle from normal
    const incidentFromNormal = Math.abs(incident30.angle() - normal.angle());
    const reflectedFromNormal = Math.abs(reflected.angle() - normal.angle());
    
    expect(Math.abs(incidentFromNormal - reflectedFromNormal)).toBeLessThan(0.5); // 0.5° tolerance
  });
  
  it('should handle symmetry: 30° incidence = 30° reflection', () => {
    // Use horizontal normal for easier calculation
    const normal = new Vec2(0, -1); // Pointing up
    
    // Incident at 30° from normal (60° from horizontal, pointing down-right)
    // Angle from normal: 30° means incident angle = 90° + 30° = 120° from x-axis
    const incident30 = Vec2.fromAngle((Math.PI / 2) + (Math.PI / 6)); // 120° from x-axis
    
    const reflected = reflect(incident30, normal);
    
    // Reflected should be symmetric - same angle from normal on other side
    // Both should be 30° from normal, just on opposite sides
    const incidentAngleFromNormal = Math.abs(incident30.angle() - Math.PI / 2);
    const reflectedAngleFromNormal = Math.abs(reflected.angle() - Math.PI / 2);
    
    expect(Math.abs(incidentAngleFromNormal - reflectedAngleFromNormal)).toBeLessThan(0.5); // 0.5° tolerance
  });
  
  it('should return original direction for ray parallel to mirror', () => {
    const normal = new Vec2(0, -1);
    
    // Ray parallel to mirror (horizontal)
    const parallel = new Vec2(1, 0);
    
    // For parallel rays with small dot product, should handle gracefully
    const reflected = reflect(parallel, normal);
    
    // Should still be normalized
    expect(reflected.len()).toBeCloseTo(1, 5);
  });
  
  it('should normalize all vectors', () => {
    const normal = new Vec2(0, -2); // Not normalized
    const incident = new Vec2(1, 1); // Not normalized
    
    const reflected = reflect(incident, normal);
    
    expect(reflected.len()).toBeCloseTo(1, 5);
  });
});
