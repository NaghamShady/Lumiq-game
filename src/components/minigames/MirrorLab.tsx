import React, { useState, useEffect } from 'react';
import { Vec2 } from '../../game/geometry/vec2';
import { Ray } from '../../game/geometry/ray';
import { traceReflective } from '../../game/engine/trace';
import { SceneObject, Source, Mirror, Target } from '../../game/engine/scene';
import { SimulationCanvas } from '../game/SimulationCanvas';
import { Point } from '../../utils/physics';

interface MirrorLabProps {
  level: number;
  onComplete: (score: number, stars: number) => void;
  onBack: () => void;
}

export function MirrorLab({ level, onComplete, onBack }: MirrorLabProps) {
  const [elements, setElements] = useState<SceneObject[]>([]);
  const [source, setSource] = useState<Source | null>(null);
  const [target, setTarget] = useState<Target | null>(null);
  const [mirrors, setMirrors] = useState<Mirror[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [step, setStep] = useState<'predict' | 'simulate' | 'compare'>('predict');

  // Load level data
  useEffect(() => {
    // This would load from levels.ts
    // For now, create a simple level
    const src: Source = {
      type: 'source',
      p: new Vec2(100, 300),
      dir: new Vec2(1, 0),
    };
    
    const tgt: Target = {
      type: 'target',
      c: new Vec2(750, 400),
      r: 24,
    };
    
    const mirror: Mirror = {
      type: 'mirror',
      a: new Vec2(400, 300),
      b: new Vec2(500, 350),
      movable: true,
    };
    
    setSource(src);
    setTarget(tgt);
    setMirrors([mirror]);
    setElements([src, tgt, mirror]);
  }, [level]);

  // Live preview in predict mode
  useEffect(() => {
    if (step === 'predict' && source && mirrors.length > 0) {
      // Trace beam path for live preview
      const path = traceReflective(source, mirrors, target || undefined, {
        width: 800,
        height: 600,
      });
      
      // Update visualization (this would be handled by canvas)
    }
  }, [step, source, mirrors, target]);

  const handleSimulate = () => {
    setIsSimulating(true);
    setStep('simulate');
  };

  const handleReset = () => {
    setIsSimulating(false);
    setStep('predict');
  };

  // Score calculation: ★★★ ≤2, ★★ ≤3, ★ otherwise
  const calculateStars = (bounceCount: number): number => {
    if (bounceCount <= 2) return 3;
    if (bounceCount <= 3) return 2;
    return 1;
  };

  // Convert SceneObject to old OpticalElement format for compatibility
  const convertToOldFormat = (): any[] => {
    return elements.map((el, idx) => {
      if (el.type === 'mirror') {
        return {
          id: `mirror-${idx}`,
          type: 'mirror',
          position: { x: el.a.x, y: el.a.y },
          angle: Math.atan2(el.b.y - el.a.y, el.b.x - el.a.x) * 180 / Math.PI,
        };
      }
      return null;
    }).filter(Boolean);
  };

  return (
    <div className="w-full h-full">
      {/* This is a placeholder - full implementation would integrate with SimulationCanvas */}
      <div className="text-white p-4">
        <h2>Mirror Lab - Level {level}</h2>
        <button onClick={handleSimulate}>Simulate</button>
        <button onClick={handleReset}>Reset</button>
      </div>
    </div>
  );
}
