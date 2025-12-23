import React from 'react';
import { motion } from 'motion/react';
import { RotateCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';

interface FloatingAngleControlProps {
  angle: number;
  onChange: (angle: number) => void;
  position: { x: number; y: number };
  color?: string;
  onClose?: () => void;
}

export function FloatingAngleControl({
  angle,
  onChange,
  position,
  color = '#22d3ee',
  onClose,
}: FloatingAngleControlProps) {
  const handleAngleChange = (delta: number) => {
    const newAngle = (angle + delta + 360) % 360;
    onChange(newAngle);
  };

  // Calculate position to keep control on screen
  // Control width is approximately 320px, height is approximately 100px
  const controlWidth = 320;
  const controlHeight = 100;
  const canvasWidth = typeof window !== 'undefined' ? window.innerWidth * 0.6 : 800; // Approximate canvas width
  const canvasHeight = typeof window !== 'undefined' ? window.innerHeight * 0.7 : 600; // Approximate canvas height
  
  // Determine if we should show on left or right side of mirror
  const showOnLeft = position.x > canvasWidth * 0.6;
  const offsetX = showOnLeft ? -controlWidth - 20 : 80;
  const offsetY = -40;
  
  // Clamp Y position to keep it on screen
  const clampedY = Math.max(10, Math.min(position.y + offsetY, canvasHeight - controlHeight - 10));

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, y: -10 }}
      animate={{ 
        opacity: 1, 
        scale: 1, 
        y: 0,
        boxShadow: [
          `0 0 20px ${color}60`,
          `0 0 40px ${color}80`,
          `0 0 20px ${color}60`,
        ],
      }}
      transition={{
        boxShadow: {
          duration: 2,
          repeat: Infinity,
          ease: "easeInOut",
        },
      }}
      exit={{ opacity: 0, scale: 0.8, y: -10 }}
      className="absolute z-[200] pointer-events-auto"
      style={{
        left: position.x + offsetX,
        top: clampedY,
      }}
    >
      <Card 
        className="bg-slate-900/98 backdrop-blur-md border-2 p-2 shadow-2xl"
        style={{ 
          borderColor: color,
          borderWidth: '2px',
          boxShadow: `0 0 30px ${color}60, 0 0 50px ${color}40, 0 4px 16px rgba(0, 0, 0, 0.5), inset 0 0 15px ${color}15`,
          backgroundColor: 'rgba(15, 23, 42, 0.98)',
        }}
      >
        <div className="flex items-center gap-2">
          {/* Angle display - more compact */}
          <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-md" style={{ backgroundColor: `${color}20`, border: `1.5px solid ${color}60` }}>
            <RotateCw className="w-4 h-4" style={{ color, filter: `drop-shadow(0 0 3px ${color})` }} />
            <span 
              className="font-black text-lg min-w-[45px] text-center"
              style={{ 
                textShadow: `0 0 8px ${color}, 0 0 15px ${color}50`,
                color: color,
              }}
            >
              {Math.round(angle)}°
            </span>
          </div>

          {/* Decrease button - smaller */}
          <Button
            onClick={() => handleAngleChange(-15)}
            variant="outline"
            size="sm"
            className="h-8 w-8 p-0 border-2 hover:scale-110 transition-all"
            style={{ 
              borderColor: color,
              borderWidth: '2px',
              backgroundColor: `${color}20`,
              boxShadow: `0 0 10px ${color}50, inset 0 0 8px ${color}10`,
            }}
            title="Rotate -15°"
          >
            <ChevronLeft className="w-4 h-4" style={{ color, filter: `drop-shadow(0 0 2px ${color})` }} />
          </Button>

          {/* Fine decrease button - smaller */}
          <Button
            onClick={() => handleAngleChange(-1)}
            variant="outline"
            size="sm"
            className="h-8 w-8 p-0 border border-slate-600 hover:scale-110 transition-all"
            style={{ 
              borderColor: `${color}70`,
              borderWidth: '1.5px',
              backgroundColor: `${color}12`,
              boxShadow: `0 0 8px ${color}35`,
            }}
            title="Rotate -1°"
          >
            <span className="text-xs font-bold" style={{ color, textShadow: `0 0 3px ${color}` }}>-1°</span>
          </Button>

          {/* Fine increase button - smaller */}
          <Button
            onClick={() => handleAngleChange(1)}
            variant="outline"
            size="sm"
            className="h-8 w-8 p-0 border border-slate-600 hover:scale-110 transition-all"
            style={{ 
              borderColor: `${color}70`,
              borderWidth: '1.5px',
              backgroundColor: `${color}12`,
              boxShadow: `0 0 8px ${color}35`,
            }}
            title="Rotate +1°"
          >
            <span className="text-xs font-bold" style={{ color, textShadow: `0 0 3px ${color}` }}>+1°</span>
          </Button>

          {/* Increase button - smaller */}
          <Button
            onClick={() => handleAngleChange(15)}
            variant="outline"
            size="sm"
            className="h-8 w-8 p-0 border-2 hover:scale-110 transition-all"
            style={{ 
              borderColor: color,
              borderWidth: '2px',
              backgroundColor: `${color}20`,
              boxShadow: `0 0 10px ${color}50, inset 0 0 8px ${color}10`,
            }}
            title="Rotate +15°"
          >
            <ChevronRight className="w-4 h-4" style={{ color, filter: `drop-shadow(0 0 2px ${color})` }} />
          </Button>
        </div>

        {/* Keyboard hint - smaller */}
        <div 
          className="mt-1.5 pt-1.5 border-t text-[10px] text-center font-medium"
          style={{ 
            borderColor: `${color}35`,
            color: color,
            textShadow: `0 0 4px ${color}50`,
          }}
        >
          ← → 15° | ↑ ↓ 1°
        </div>
      </Card>
    </motion.div>
  );
}

