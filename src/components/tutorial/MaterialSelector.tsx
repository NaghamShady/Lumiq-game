import React from 'react';
import { motion } from 'motion/react';
import { Droplet } from 'lucide-react';
import { Card } from '../ui/card';
import { Label } from '../ui/label';

export interface Material {
  name: string;
  index: number;
  color: string;
}

export const MATERIALS: Material[] = [
  { name: 'Air', index: 1.0, color: '#94a3b8' },
  { name: 'Water', index: 1.33, color: '#3b82f6' },
  { name: 'Glass', index: 1.5, color: '#a855f7' },
];

interface MaterialSelectorProps {
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  compact?: boolean;
}

export function MaterialSelector({ value, onChange, disabled = false, compact = false }: MaterialSelectorProps) {
  const currentMaterial = MATERIALS.find(m => Math.abs(m.index - value) < 0.1) || MATERIALS[0];
  
  return (
    <Card className={`bg-slate-900/80 backdrop-blur-sm border-2 ${compact ? 'p-2' : 'p-4'}`} style={{ borderColor: `${currentMaterial.color}40` }}>
      {!compact && (
        <div className="flex flex-col gap-1 mb-4">
          <div className="flex items-center gap-2">
            <Droplet className="w-5 h-5" style={{ color: currentMaterial.color }} />
            <Label className="font-semibold" style={{ color: currentMaterial.color }}>
              Material (Refractive Index)
            </Label>
          </div>
        </div>
      )}
      
      <div className={`${compact ? 'space-y-2' : 'space-y-3'}`}>
        {MATERIALS.map((material) => {
          const isSelected = Math.abs(value - material.index) < 0.01;
          return (
            <motion.button
              key={material.name}
              onClick={() => !disabled && onChange(material.index)}
              disabled={disabled}
              className={`w-full px-4 py-3 rounded-lg font-semibold text-sm transition-all ${
                isSelected
                  ? 'bg-gradient-to-r from-slate-800 to-slate-700 text-white'
                  : 'bg-slate-800/50 text-slate-300 hover:bg-slate-700/50'
              } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              style={{
                border: `2px solid ${isSelected ? material.color : 'transparent'}`,
                boxShadow: isSelected ? `0 0 20px ${material.color}40` : 'none',
              }}
              whileHover={!disabled ? { scale: 1.02 } : {}}
              whileTap={!disabled ? { scale: 0.98 } : {}}
            >
              <div className="flex items-center justify-between">
                <span>{material.name}</span>
                <span className="text-xs opacity-70">n = {material.index.toFixed(2)}</span>
              </div>
            </motion.button>
          );
        })}
      </div>
      
      {!compact && (
        <div className="mt-3 pt-3 border-t border-slate-700/50">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Current: {currentMaterial.name}</span>
            <span className="font-mono">{value.toFixed(2)}</span>
          </div>
        </div>
      )}
    </Card>
  );
}

