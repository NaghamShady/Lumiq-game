import { describe, it, expect } from 'vitest';
import { Vec2 } from '../game/geometry/vec2';
import { Ray } from '../game/geometry/ray';
import { imageDistance, objectDistance } from '../game/physics/lens';

describe('Lens', () => {
  it('should calculate image distance for do=200, f=100 → di=200', () => {
    const do_ = 200;
    const f = 100;
    
    // 1/f = 1/do + 1/di
    // 1/100 = 1/200 + 1/di
    // 1/di = 1/100 - 1/200 = 1/200
    // di = 200
    
    const di = imageDistance(do_, f);
    
    expect(di).not.toBeNull();
    expect(di).toBeCloseTo(200, 1);
  });
  
  it('should calculate object distance for di=200, f=100 → do=200', () => {
    const di = 200;
    const f = 100;
    
    const do_ = objectDistance(di, f);
    
    expect(do_).not.toBeNull();
    expect(do_).toBeCloseTo(200, 1);
  });
  
  it('should handle thin lens equation correctly', () => {
    const f = 100;
    const do_ = 300;
    
    // 1/f = 1/do + 1/di
    // 1/100 = 1/300 + 1/di
    // 1/di = 1/100 - 1/300 = 2/300 = 1/150
    // di = 150
    
    const di = imageDistance(do_, f);
    
    expect(di).not.toBeNull();
    expect(di).toBeCloseTo(150, 1);
  });
  
  it('should return null for invalid focal length', () => {
    const do_ = 200;
    const f = 0;
    
    const di = imageDistance(do_, f);
    
    expect(di).toBeNull();
  });
});
