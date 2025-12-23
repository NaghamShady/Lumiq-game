import React, { useState, useRef, useEffect } from 'react';
import { Card } from '../ui/card';
import { Label } from '../ui/label';
import { Slider } from '../ui/slider';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Checkbox } from '../ui/checkbox';
import { Gauge, Droplet, Focus, Palette as PaletteIcon, Activity, Wavelength, Target, Lock, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';

interface AngleMeterProps {
  angle: number;
  onChange: (angle: number) => void;
  color?: string;
  targetAngle?: number;
  selectedElement?: string | null;
  compact?: boolean; // Show semicircle instead of full circle
}

export function AngleMeter({ angle, onChange, color = '#22d3ee', targetAngle, selectedElement, compact = false }: AngleMeterProps) {
  const currentAngle = angle;
  const [isDragging, setIsDragging] = useState(false);
  const lastAngleRef = useRef<number>(angle);

  // Update lastAngleRef when angle prop changes
  useEffect(() => {
    lastAngleRef.current = angle;
  }, [angle]);
  
  const handleDialClick = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!selectedElement) return;
    
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const x = e.clientX - rect.left - centerX;
    const y = e.clientY - rect.top - centerY;
    
    const angleRad = Math.atan2(y, x);
    const angleDeg = (angleRad * 180 / Math.PI + 90 + 360) % 360;
    const roundedAngle = Math.round(angleDeg);
    
    // Play sound if angle actually changed
    if (roundedAngle !== lastAngleRef.current) {
      if (!isSoundMuted() && Math.random() > 0.3) { // Play sound 70% of the time to avoid too much noise
        playMirrorClick();
      }
      lastAngleRef.current = roundedAngle;
    }
    
    onChange(roundedAngle);
  };

  const handleDialDrag = (e: React.MouseEvent<SVGSVGElement>) => {
    if (!selectedElement || !isDragging) return;
    handleDialClick(e);
  };

  const presetAngles = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <Card className={`bg-slate-900/80 backdrop-blur-sm border-2 ${compact ? 'p-1' : 'p-4'}`} style={{ borderColor: `${color}40` }}>
      {!compact && (
        <div className="flex flex-col gap-1 mb-4">
          <div className="flex items-center gap-2">
            <Gauge className="w-5 h-5" style={{ color }} />
            <Label className="font-semibold" style={{ color }}>Angle Control (from Normal)</Label>
          </div>
        </div>
      )}
      
      {!selectedElement ? (
        <div className="text-sm text-slate-400 text-center py-6 rounded-lg bg-slate-800/50 border border-slate-700/50">
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 rounded-full bg-slate-700/50 flex items-center justify-center">
              <Gauge className="w-6 h-6 text-slate-500" />
            </div>
            <span>Click an element to adjust its angle</span>
          </div>
        </div>
      ) : (
        <div className={`${compact ? 'space-y-1' : 'space-y-4'}`}>
          {/* Modern Circular Dial */}
          <div className={`relative flex items-center justify-center ${compact ? '' : ''}`}>
            <svg
              width={compact ? "120" : "200"}
              height={compact ? "120" : "200"}
              viewBox="0 0 200 200"
              className="cursor-pointer"
              onClick={handleDialClick}
              onMouseDown={() => setIsDragging(true)}
              onMouseMove={handleDialDrag}
              onMouseUp={() => setIsDragging(false)}
              onMouseLeave={() => setIsDragging(false)}
              style={compact ? { overflow: 'hidden' } : {}}
            >
              <defs>
                <radialGradient id="dialGradient">
                  <stop offset="0%" stopColor={color} stopOpacity="0.2" />
                  <stop offset="100%" stopColor={color} stopOpacity="0.05" />
                </radialGradient>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
                  <feMerge>
                    <feMergeNode in="coloredBlur"/>
                    <feMergeNode in="SourceGraphic"/>
                  </feMerge>
                </filter>
              </defs>
              
              <g>
              {/* Outer ring */}
              <circle
                cx="100"
                cy={compact ? "100" : "100"}
                r="85"
            fill="none"
                stroke={`${color}30`}
            strokeWidth="2"
          />
          
              {/* Inner gradient circle */}
              <circle
                cx="100"
                cy={compact ? "100" : "100"}
                r="75"
                fill="url(#dialGradient)"
                opacity="0.5"
              />
              
              {/* Major degree marks (every 45°) */}
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
                const rad = (deg - 90) * (Math.PI / 180);
                const x1 = 100 + 75 * Math.cos(rad);
                const y1 = 100 + 75 * Math.sin(rad);
                const x2 = 100 + 85 * Math.cos(rad);
                const y2 = 100 + 85 * Math.sin(rad);
                return (
                  <line
                    key={deg}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke={color}
                    strokeWidth="2"
                    opacity="0.6"
                  />
                );
              })}
              
              {/* Minor degree marks (every 15°) */}
              {Array.from({ length: 24 }, (_, i) => {
                const deg = i * 15;
                if (deg % 45 === 0) return null; // Skip major marks
                const rad = (deg - 90) * (Math.PI / 180);
                const x1 = 100 + 78 * Math.cos(rad);
                const y1 = 100 + 78 * Math.sin(rad);
                const x2 = 100 + 82 * Math.cos(rad);
                const y2 = 100 + 82 * Math.sin(rad);
            return (
              <line
                    key={deg}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                    stroke={`${color}40`}
                    strokeWidth="1"
              />
            );
          })}
              
              {/* Center dot */}
              <circle
                cx="100"
                cy="100"
                r="4"
                fill={color}
                filter="url(#glow)"
              />
          
          {/* Current angle indicator */}
          <motion.line
            x1="100"
                y1="100"
                x2={100 + 70 * Math.cos((currentAngle - 90) * (Math.PI / 180))}
                y2={100 + 70 * Math.sin((currentAngle - 90) * (Math.PI / 180))}
                stroke={color}
                strokeWidth="4"
                strokeLinecap="round"
                filter="url(#glow)"
            initial={false}
            animate={{
                  x2: 100 + 70 * Math.cos((currentAngle - 90) * (Math.PI / 180)),
                  y2: 100 + 70 * Math.sin((currentAngle - 90) * (Math.PI / 180)),
            }}
                transition={{ duration: 0.2, type: 'spring', stiffness: 300 }}
          />
          
          {/* Target angle indicator (if provided) */}
          {targetAngle !== undefined && (
            <line
              x1="100"
                  y1="100"
                  x2={100 + 60 * Math.cos((targetAngle - 90) * (Math.PI / 180))}
                  y2={100 + 60 * Math.sin((targetAngle - 90) * (Math.PI / 180))}
              stroke="#fbbf24"
              strokeWidth="2"
              strokeDasharray="4,4"
                  opacity="0.7"
                  strokeLinecap="round"
            />
          )}
              
              {/* Angle value display */}
              <text
                x="100"
                y="100"
                textAnchor="middle"
                dominantBaseline="middle"
                fill={color}
                fontSize={compact ? "16" : "24"}
                fontWeight="bold"
                className="pointer-events-none"
                style={{ textShadow: `0 0 10px ${color}` }}
              >
                {Math.round(currentAngle)}°
              </text>
              </g>
        </svg>
      </div>
      
          {/* Quick preset buttons */}
          <div className={`grid grid-cols-4 ${compact ? 'gap-1' : 'gap-2'}`}>
            {presetAngles.map((presetAngle) => {
              const isActive = Math.abs(currentAngle - presetAngle) < 1;
              return (
                <Button
                  key={presetAngle}
                  onClick={() => {
                    // Play sound if angle actually changes
                    if (Math.round(presetAngle) !== Math.round(lastAngleRef.current)) {
                      if (!isSoundMuted() && Math.random() > 0.3) {
                        playMirrorClick();
                      }
                      lastAngleRef.current = presetAngle;
                    }
                    onChange(presetAngle);
                  }}
                  variant="outline"
                  size="sm"
                  className={`${compact ? 'text-[10px] px-1.5 py-1 h-7' : 'text-xs px-3 py-1.5 h-8'} transition-all duration-300 font-semibold rounded-lg ${
                    isActive
                      ? 'text-white border-2'
                      : 'bg-slate-800/60 text-slate-300 border-slate-600/50 hover:bg-slate-700/70 hover:border-slate-500 hover:text-white'
                  }`}
                  style={{
                    backgroundColor: isActive ? color : undefined,
                    borderColor: isActive ? color : undefined,
                    boxShadow: isActive 
                      ? `0 0 15px ${color}80, 0 0 30px ${color}40, inset 0 0 10px ${color}60` 
                      : '0 1px 3px rgba(0, 0, 0, 0.3)',
                    transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  }}
                >
                  {presetAngle}°
                </Button>
              );
            })}
        </div>
        
          {/* Fine control slider */}
          <div className={compact ? "space-y-1" : "space-y-2"}>
            <Slider
              value={[currentAngle]}
              onValueChange={([v]) => onChange(v)}
              min={0}
              max={359}
              step={1}
              style={{
                // Slider thumb styling via CSS variables
                '--slider-thumb-color': color,
                '--slider-thumb-border': color,
                '--slider-thumb-shadow': `0 0 20px ${color}80`,
              } as React.CSSProperties}
              className="[&_[role=slider]]:shadow-lg"
            />
            <div className={`flex justify-between items-center ${compact ? 'text-[10px]' : 'text-xs'} text-slate-400`}>
              <span>0°</span>
              <span className="font-semibold" style={{ color }}>{Math.round(currentAngle)}°</span>
              <span>359°</span>
            </div>
            {targetAngle !== undefined && (
              <div className={`flex items-center justify-center gap-2 ${compact ? 'mt-1' : 'mt-2'}`}>
                <Badge className={`bg-yellow-600/20 text-yellow-300 border-yellow-500/30 ${compact ? 'text-[10px]' : 'text-xs'}`}>
                  Target: {targetAngle.toFixed(0)}°
                </Badge>
              </div>
            )}
            {!compact && (
              <div className="text-xs text-slate-500 text-center mt-1">
                Click dial or use ←/→ (5°) ↑/↓ (1°)
              </div>
            )}
            </div>
          </div>
        )}
    </Card>
  );
}

interface RefractiveIndexSliderProps {
  value: number;
  onChange: (value: number) => void;
  color?: string;
}

export function RefractiveIndexSlider({ value, onChange, color = '#a855f7' }: RefractiveIndexSliderProps) {
  const materials = [
    { name: 'Air', index: 1.0 },
    { name: 'Water', index: 1.33 },
    { name: 'Glass', index: 1.5 },
    { name: 'Diamond', index: 2.42 },
  ];
  
  const currentMaterial = materials.find(m => Math.abs(m.index - value) < 0.1) || { name: 'Custom', index: value };
  
  return (
    <Card className="bg-slate-800/50 backdrop-blur-sm border-2 border-purple-500/30 p-4">
      <div className="flex items-center gap-2 mb-3">
        <Droplet className="w-5 h-5 text-purple-400" />
        <Label className="text-purple-300">Refractive Index</Label>
      </div>
      
      <div className="space-y-4">
        <Slider
          value={[value]}
          onValueChange={([v]) => onChange(v)}
          min={1.0}
          max={2.5}
          step={0.01}
          className="[&_[role=slider]]:bg-purple-500 [&_[role=slider]]:border-purple-300"
        />
        
        <div className="flex justify-between items-center">
          <span className="text-purple-400 text-lg">{value.toFixed(2)}</span>
          <Badge className="bg-purple-600/20 text-purple-300 border-purple-500/30">
            {currentMaterial.name}
          </Badge>
        </div>
        
        {/* Material presets */}
        <div className="grid grid-cols-4 gap-2">
          {materials.map((material) => (
            <button
              key={material.name}
              onClick={() => onChange(material.index)}
              className={`px-2 py-1 rounded text-xs transition-all ${
                Math.abs(value - material.index) < 0.01
                  ? 'bg-purple-600 text-white'
                  : 'bg-slate-700/50 text-slate-300 hover:bg-slate-600/50'
              }`}
            >
              {material.name}
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}

interface FocalLengthSliderProps {
  value: number;
  onChange: (value: number) => void;
  color?: string;
}

export function FocalLengthSlider({ value, onChange, color = '#6366f1' }: FocalLengthSliderProps) {
  const lensType = value > 0 ? 'Converging' : value < 0 ? 'Diverging' : 'Flat';
  
  return (
    <Card className="bg-slate-800/50 backdrop-blur-sm border-2 border-indigo-500/30 p-4">
      <div className="flex items-center gap-2 mb-3">
        <Focus className="w-5 h-5 text-indigo-400" />
        <Label className="text-indigo-300">Focal Length</Label>
      </div>
      
      <div className="space-y-4">
        <Slider
          value={[value]}
          onValueChange={([v]) => onChange(v)}
          min={-200}
          max={200}
          step={5}
          className="[&_[role=slider]]:bg-indigo-500 [&_[role=slider]]:border-indigo-300"
        />
        
        <div className="flex justify-between items-center">
          <span className="text-indigo-400 text-lg">{value.toFixed(0)} mm</span>
          <Badge className={`border ${
            value > 0
              ? 'bg-green-600/20 text-green-300 border-green-500/30'
              : value < 0
              ? 'bg-red-600/20 text-red-300 border-red-500/30'
              : 'bg-slate-600/20 text-slate-300 border-slate-500/30'
          }`}>
            {lensType}
          </Badge>
        </div>
        
        {/* Visual lens indicator */}
        <div className="h-16 bg-slate-900/50 rounded-lg border border-indigo-500/20 flex items-center justify-center">
          <svg width="100" height="60" viewBox="0 0 100 60">
            {value > 0 ? (
              // Converging lens
              <>
                <path
                  d="M 20 5 Q 30 30 20 55"
                  fill="none"
                  stroke="#818cf8"
                  strokeWidth="2"
                />
                <path
                  d="M 80 5 Q 70 30 80 55"
                  fill="none"
                  stroke="#818cf8"
                  strokeWidth="2"
                />
                <line x1="20" y1="30" x2="80" y2="30" stroke="#4f46e5" strokeWidth="1" opacity="0.3" />
              </>
            ) : value < 0 ? (
              // Diverging lens
              <>
                <path
                  d="M 20 5 Q 10 30 20 55"
                  fill="none"
                  stroke="#818cf8"
                  strokeWidth="2"
                />
                <path
                  d="M 80 5 Q 90 30 80 55"
                  fill="none"
                  stroke="#818cf8"
                  strokeWidth="2"
                />
                <line x1="20" y1="30" x2="80" y2="30" stroke="#4f46e5" strokeWidth="1" opacity="0.3" />
              </>
            ) : (
              // Flat
              <line x1="50" y1="5" x2="50" y2="55" stroke="#818cf8" strokeWidth="2" />
            )}
          </svg>
        </div>
      </div>
    </Card>
  );
}

interface RGBControlPanelProps {
  red: number;
  green: number;
  blue: number;
  onChange: (r: number, g: number, b: number) => void;
  color?: string;
}

export function RGBControlPanel({ red, green, blue, onChange, color = '#ec4899' }: RGBControlPanelProps) {
  return (
    <Card className="bg-slate-800/50 backdrop-blur-sm border-2 border-pink-500/30 p-4">
      <div className="flex items-center gap-2 mb-3">
        <PaletteIcon className="w-5 h-5 text-pink-400" />
        <Label className="text-pink-300">RGB Control Panel</Label>
      </div>
      
      <div className="space-y-4">
        {/* Red Channel */}
        <div>
          <div className="flex justify-between mb-2">
            <Label className="text-red-400">Red</Label>
            <span className="text-red-400">{red}</span>
          </div>
          <Slider
            value={[red]}
            onValueChange={([v]) => onChange(v, green, blue)}
            min={0}
            max={255}
            step={1}
            className="[&_[role=slider]]:bg-red-500 [&_[role=slider]]:border-red-300"
          />
        </div>
        
        {/* Green Channel */}
        <div>
          <div className="flex justify-between mb-2">
            <Label className="text-green-400">Green</Label>
            <span className="text-green-400">{green}</span>
          </div>
          <Slider
            value={[green]}
            onValueChange={([v]) => onChange(red, v, blue)}
            min={0}
            max={255}
            step={1}
            className="[&_[role=slider]]:bg-green-500 [&_[role=slider]]:border-green-300"
          />
        </div>
        
        {/* Blue Channel */}
        <div>
          <div className="flex justify-between mb-2">
            <Label className="text-blue-400">Blue</Label>
            <span className="text-blue-400">{blue}</span>
          </div>
          <Slider
            value={[blue]}
            onValueChange={([v]) => onChange(red, green, v)}
            min={0}
            max={255}
            step={1}
            className="[&_[role=slider]]:bg-blue-500 [&_[role=slider]]:border-blue-300"
          />
        </div>
        
        {/* Color Preview */}
        <div className="space-y-2">
          <Label className="text-slate-300">Preview</Label>
          <div
            className="h-16 rounded-lg border-2 border-white/20 shadow-lg"
            style={{
              backgroundColor: `rgb(${red}, ${green}, ${blue})`,
              boxShadow: `0 0 20px rgba(${red}, ${green}, ${blue}, 0.5)`,
            }}
          />
          <div className="text-center">
            <Badge className="bg-slate-700/50 text-slate-300">
              rgb({red}, {green}, {blue})
            </Badge>
          </div>
        </div>
      </div>
    </Card>
  );
}

interface PhaseControlProps {
  phase: number;
  onChange: (phase: number) => void;
  color?: string;
}

export function PhaseControl({ phase, onChange, color = '#14b8a6' }: PhaseControlProps) {
  return (
    <Card className="bg-slate-800/50 backdrop-blur-sm border-2 border-teal-500/30 p-4">
      <div className="flex items-center gap-2 mb-3">
        <Activity className="w-5 h-5 text-teal-400" />
        <Label className="text-teal-300">Phase Control</Label>
      </div>
      
      <div className="space-y-4">
        <Slider
          value={[phase]}
          onValueChange={([v]) => onChange(v)}
          min={0}
          max={360}
          step={5}
          className="[&_[role=slider]]:bg-teal-500 [&_[role=slider]]:border-teal-300"
        />
        
        <div className="flex justify-between items-center">
          <span className="text-teal-400 text-lg">{phase.toFixed(0)}°</span>
          <Badge className="bg-teal-600/20 text-teal-300 border-teal-500/30">
            {phase === 0 || phase === 360 ? 'In Phase' : phase === 180 ? 'Opposite Phase' : 'Phase Shifted'}
          </Badge>
        </div>
        
        {/* Wave visualization */}
        <div className="h-20 bg-slate-900/50 rounded-lg border border-teal-500/20 p-2">
          <svg width="100%" height="100%" viewBox="0 0 200 50">
            {/* Reference wave */}
            <path
              d={`M 0 25 ${Array.from({ length: 40 }, (_, i) => {
                const x = i * 5;
                const y = 25 + 15 * Math.sin((i * 18) * (Math.PI / 180));
                return `L ${x} ${y}`;
              }).join(' ')}`}
              fill="none"
              stroke="#475569"
              strokeWidth="1.5"
              strokeDasharray="3,3"
            />
            
            {/* Phase-shifted wave */}
            <path
              d={`M 0 ${25 + 15 * Math.sin(phase * (Math.PI / 180))} ${Array.from({ length: 40 }, (_, i) => {
                const x = i * 5;
                const y = 25 + 15 * Math.sin((i * 18 + phase) * (Math.PI / 180));
                return `L ${x} ${y}`;
              }).join(' ')}`}
              fill="none"
              stroke="#5eead4"
              strokeWidth="2"
            />
          </svg>
        </div>
      </div>
    </Card>
  );
}

interface TargetControlsProps {
  onNewTarget?: () => void;
  lockTarget?: boolean;
  onLockChange?: (locked: boolean) => void;
  attempt?: number;
  seed?: string;
  showDebug?: boolean;
  dailyMode?: boolean;
  onDailyModeChange?: (enabled: boolean) => void;
}

export function TargetControls({
  onNewTarget,
  lockTarget = false,
  onLockChange,
  attempt,
  seed,
  showDebug = false,
  dailyMode = false,
  onDailyModeChange,
}: TargetControlsProps) {
  return (
    <Card className="bg-slate-800/50 backdrop-blur-sm border-2 border-cyan-500/30 p-4">
      <div className="flex items-center gap-2 mb-3">
        <Target className="w-5 h-5 text-cyan-400" />
        <Label className="text-cyan-300">Target Controls</Label>
      </div>
      
      <div className="space-y-3">
        <div className="flex gap-2">
          <Button
            onClick={onNewTarget}
            disabled={lockTarget}
            variant="outline"
            size="sm"
            className="flex-1 bg-slate-700/50 hover:bg-slate-600/50 text-slate-200 border-cyan-500/50 disabled:opacity-50"
          >
            <RefreshCw className="w-4 h-4 mr-2" />
            New Target
          </Button>
        </div>
        
        <div className="flex items-center gap-2">
          <Checkbox
            id="lock-target"
            checked={lockTarget}
            onCheckedChange={(checked) => onLockChange?.(checked === true)}
          />
          <Label htmlFor="lock-target" className="text-slate-300 text-sm cursor-pointer flex items-center gap-2">
            <Lock className="w-4 h-4" />
            Lock Target
          </Label>
        </div>
        
        {onDailyModeChange && (
          <div className="flex items-center gap-2">
            <Checkbox
              id="daily-mode"
              checked={dailyMode}
              onCheckedChange={(checked) => onDailyModeChange(checked === true)}
            />
            <Label htmlFor="daily-mode" className="text-slate-300 text-sm cursor-pointer">
              Daily Mode (same target for all players today)
            </Label>
          </div>
        )}
        
        {showDebug && (attempt !== undefined || seed) && (
          <div className="pt-2 border-t border-slate-700 space-y-1">
            <div className="text-xs text-slate-400">
              {attempt !== undefined && <div>Attempt: {attempt}</div>}
              {seed && <div>Seed: {seed}</div>}
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
