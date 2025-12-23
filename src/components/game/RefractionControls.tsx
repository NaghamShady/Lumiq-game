import React, { useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { Card } from '../ui/card';
import { Label } from '../ui/label';
import { Slider } from '../ui/slider';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Gauge, RotateCw } from 'lucide-react';
import type { OpticalElement } from '../../utils/physics';
import { playMirrorClick, isSoundMuted } from '../../utils/sounds';

type Props = {
  selected?: OpticalElement | null;
  onChange: (updates: Partial<OpticalElement>) => void;
};

const PRESETS = [
  { label: 'Air', n: 1.00 },
  { label: 'Water', n: 1.33 },
  { label: 'Glass', n: 1.50 },
  { label: 'Diamond', n: 2.42 },
];

export default function RefractionControls({ selected, onChange }: Props) {
  if (!selected || selected.type !== 'lens') {
    return null;
  }

  const n = selected.properties?.refractiveIndex ?? 1.5;
  const angle = selected.angle ?? 0;
  const lastAngleRef = useRef<number>(angle);
  const lastRefractiveIndexRef = useRef<number>(n);

  // Update refs when props change
  useEffect(() => {
    lastAngleRef.current = angle;
    lastRefractiveIndexRef.current = n;
  }, [angle, n]);

  const handleSliderChange = (value: number[]) => {
    const newRefractiveIndex = value[0];
    // Play sound if refractive index actually changed
    if (Math.abs(newRefractiveIndex - lastRefractiveIndexRef.current) > 0.01) {
      if (!isSoundMuted() && Math.random() > 0.3) { // Play sound 70% of the time
        playMirrorClick();
      }
      lastRefractiveIndexRef.current = newRefractiveIndex;
    }
    onChange({
      properties: {
        ...selected.properties,
        refractiveIndex: newRefractiveIndex,
      },
    });
  };

  const handlePresetClick = (presetN: number) => {
    // Play sound if refractive index actually changes
    if (Math.abs(presetN - lastRefractiveIndexRef.current) > 0.01) {
      if (!isSoundMuted() && Math.random() > 0.3) {
        playMirrorClick();
      }
      lastRefractiveIndexRef.current = presetN;
    }
    onChange({
      properties: {
        ...selected.properties,
        refractiveIndex: presetN,
      },
    });
  };

  const handleAngleChange = (value: number[]) => {
    const newAngle = value[0];
    // Play sound if angle actually changed
    if (Math.round(newAngle) !== Math.round(lastAngleRef.current)) {
      if (!isSoundMuted() && Math.random() > 0.3) { // Play sound 70% of the time
        playMirrorClick();
      }
      lastAngleRef.current = newAngle;
    }
    onChange({
      angle: newAngle,
    });
  };

  return (
    <Card 
      className="bg-slate-800/50 backdrop-blur-sm border-2 border-purple-500/30 p-4 mt-4"
      style={{
        boxShadow: '0 0 0 2px rgba(70,240,194,0.6) inset, 0 0 20px rgba(70,240,194,0.2)',
        animation: 'pulse 2s ease-in-out infinite',
      }}
    >
      <div className="flex items-center gap-2 mb-3">
        <Gauge className="w-5 h-5 text-purple-400" />
        <Label className="text-purple-300">Refractive Index</Label>
        <Badge className="ml-auto bg-[#46F0C2]/20 border-[#46F0C2]/50 text-[#46F0C2] text-xs">
          Refraction ✓
        </Badge>
      </div>

      <div className="mb-4">
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm text-slate-400">n = {n.toFixed(2)}</span>
          <Badge className="bg-purple-600/80 border-purple-400/50">
            {n >= 2.0 ? 'Diamond' : n >= 1.5 ? 'Glass' : n >= 1.33 ? 'Water' : 'Air'}
          </Badge>
        </div>
        <motion.div
          animate={{
            boxShadow: [
              '0 0 0 0px rgba(70,240,194,0.4)',
              '0 0 0 2px rgba(70,240,194,0.6)',
              '0 0 0 0px rgba(70,240,194,0.4)',
            ],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="rounded-lg p-2"
        >
          <Slider
            value={[n]}
            onValueChange={handleSliderChange}
            min={1.0}
            max={2.42}
            step={0.01}
            className="w-full"
          />
        </motion.div>
      </div>

      <div className="grid grid-cols-2 gap-2 mb-4">
        {PRESETS.map((preset) => (
          <Button
            key={preset.label}
            variant={Math.abs(n - preset.n) < 0.01 ? 'default' : 'outline'}
            size="sm"
            onClick={() => handlePresetClick(preset.n)}
            className={
              Math.abs(n - preset.n) < 0.01
                ? 'bg-purple-600/80 border-purple-400/50 text-white'
                : 'border-slate-600 text-slate-300 hover:bg-purple-900/30'
            }
          >
            {preset.label}
          </Button>
        ))}
      </div>

      {/* Lens Angle Control */}
      <div className="pt-4 border-t border-slate-700">
        <div className="flex items-center gap-2 mb-3">
          <RotateCw className="w-5 h-5 text-purple-400" />
          <Label className="text-purple-300">Rotation Angle</Label>
        </div>
        <div className="flex items-center gap-3">
          <Slider
            value={[angle]}
            onValueChange={handleAngleChange}
            min={0}
            max={359}
            step={1}
            className="flex-1"
          />
          <div className="flex items-center gap-2 min-w-[80px]">
            <Badge className="bg-purple-600/80 border-purple-400/50 font-mono">
              {Math.round(angle)}°
            </Badge>
          </div>
        </div>
        <div className="text-xs text-slate-400 mt-2 text-center">
          Use ←/→ arrow keys for 15° snaps, Shift+←/→ for 1° fine control
        </div>
      </div>
    </Card>
  );
}

