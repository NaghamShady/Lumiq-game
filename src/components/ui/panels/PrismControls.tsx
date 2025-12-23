/**
 * Prism controls panel for Prism Garden
 * Allows adjusting material, apex angle, and size
 */

import React from 'react';
import { DISPERSION_MATERIALS, type DispersiveMaterial } from '../../../game/physics/dispersion';

export interface PrismControlsProps {
  material: DispersiveMaterial;
  apexAngleDeg: number;
  width: number;
  onChange: (updates: Partial<{ material: DispersiveMaterial; apexAngleDeg: number; width: number }>) => void;
}

export const PrismControls: React.FC<PrismControlsProps> = ({
  material,
  apexAngleDeg,
  width,
  onChange,
}) => {
  return (
    <div className="space-y-4 text-sm">
      <div className="font-semibold text-cyan-300">Prism Settings</div>

      {/* Material selector */}
      <label className="block">
        <span className="text-xs text-slate-300 mb-2 block">Material</span>
        <select
          className="w-full mt-1 rounded bg-slate-800/50 border border-slate-600 p-2 text-white focus:border-cyan-500 focus:ring-cyan-500/50"
          value={material}
          onChange={(e) => onChange({ material: e.target.value as DispersiveMaterial })}
        >
          {Object.entries(DISPERSION_MATERIALS).map(([key, value]) => (
            <option key={key} value={key}>
              {value.label}
            </option>
          ))}
        </select>
        <p className="text-xs text-slate-400 mt-1">
          Higher dispersion = larger color separation
        </p>
      </label>

      {/* Apex angle slider */}
      <label className="block">
        <span className="text-xs text-slate-300 mb-2 block">
          Apex Angle: {apexAngleDeg}°
        </span>
        <input
          type="range"
          min={40}
          max={75}
          step={1}
          value={apexAngleDeg}
          onChange={(e) => onChange({ apexAngleDeg: Number(e.target.value) })}
          className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
        />
        <div className="flex justify-between text-xs text-slate-400 mt-1">
          <span>40°</span>
          <span>75°</span>
        </div>
      </label>

      {/* Size slider */}
      <label className="block">
        <span className="text-xs text-slate-300 mb-2 block">
          Size: {width}px
        </span>
        <input
          type="range"
          min={80}
          max={160}
          step={1}
          value={width}
          onChange={(e) => onChange({ width: Number(e.target.value) })}
          className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
        />
        <div className="flex justify-between text-xs text-slate-400 mt-1">
          <span>Small</span>
          <span>Large</span>
        </div>
      </label>

      {/* Info text */}
      <div className="mt-4 p-3 bg-slate-800/30 rounded border border-slate-700/50">
        <p className="text-xs text-slate-300 leading-relaxed">
          <strong className="text-cyan-300">Dispersion:</strong> Shorter wavelengths (violet/blue) bend more than longer wavelengths (red).
        </p>
      </div>
    </div>
  );
};

