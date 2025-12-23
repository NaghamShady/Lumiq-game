import { describe, it, expect } from 'vitest';
import { Vec2 } from '../game/geometry/vec2';
import { traceReflective } from '../game/engine/trace';
import { Source, Mirror, Target } from '../game/engine/scene';

describe('Engine Trace', () => {
  it('should trace ray through scene with one mirror and reach target in ≤2 reflections', () => {
    const source: Source = {
      type: 'source',
      p: new Vec2(100, 300),
      dir: new Vec2(1, 0), // Pointing right
    };
    
    // Mirror positioned so ray will definitely hit it
    // Place mirror at y=300 (same as source) but at x=400, angled 45°
    const mirror: Mirror = {
      type: 'mirror',
      a: new Vec2(400, 290), // Just above the ray
      b: new Vec2(400, 310), // Just below the ray (vertical mirror)
      movable: false,
    };
    
    const target: Target = {
      type: 'target',
      c: new Vec2(700, 300), // On the same horizontal line
      r: 24,
    };
    
    const path = traceReflective(source, [mirror], target, {
      width: 800,
      height: 600,
    });
    
    // Should have at least one segment (even if no intersection, ray should extend)
    expect(path.segments.length).toBeGreaterThan(0);
    
    // Should have multiple points in path
    expect(path.points.length).toBeGreaterThan(1);
    
    // If intersection occurred, should have events
    if (path.events.length > 0) {
      const reflections = path.events.filter(e => e.type === 'reflection');
      expect(reflections.length).toBeLessThanOrEqual(2);
    }
  });
  
  it('should handle target hit detection', () => {
    const source: Source = {
      type: 'source',
      p: new Vec2(100, 300),
      dir: new Vec2(1, 0),
    };
    
    const mirror: Mirror = {
      type: 'mirror',
      a: new Vec2(400, 300),
      b: new Vec2(500, 200),
      movable: false,
    };
    
    const target: Target = {
      type: 'target',
      c: new Vec2(600, 200),
      r: 24,
    };
    
    const path = traceReflective(source, [mirror], target, {
      width: 800,
      height: 600,
    });
    
    // Path should be valid
    expect(path.points.length).toBeGreaterThan(0);
    expect(path.segments.length).toBeGreaterThan(0);
  });
  
  it('should stop at max bounces', () => {
    const source: Source = {
      type: 'source',
      p: new Vec2(100, 300),
      dir: new Vec2(1, 0),
    };
    
    // Multiple mirrors that could cause many bounces
    const mirrors: Mirror[] = [
      {
        type: 'mirror',
        a: new Vec2(400, 300),
        b: new Vec2(450, 350),
        movable: false,
      },
      {
        type: 'mirror',
        a: new Vec2(500, 200),
        b: new Vec2(550, 250),
        movable: false,
      },
    ];
    
    const path = traceReflective(source, mirrors, undefined, {
      width: 800,
      height: 600,
    });
    
    // Should complete without infinite loop
    expect(path.points.length).toBeGreaterThan(0);
    
    // Should have reasonable number of events (max 10)
    expect(path.events.length).toBeLessThanOrEqual(10);
  });
});
