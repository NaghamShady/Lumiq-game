import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';

interface AngleFeedbackHUDProps {
  incidentAngle: number;
  reflectedAngle: number;
  position: { x: number; y: number };
  isCorrect: boolean;
}

export function AngleFeedbackHUD({ incidentAngle, reflectedAngle, position, isCorrect }: AngleFeedbackHUDProps) {
  const angleDiff = Math.abs(incidentAngle - reflectedAngle);
  const isClose = angleDiff < 5; // Within 5° is "close"
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      className="absolute pointer-events-none z-20"
      style={{
        left: position.x + 30,
        top: position.y - 40,
      }}
    >
      <div className="bg-slate-900/90 backdrop-blur-sm border border-cyan-500/50 rounded-lg px-3 py-2 shadow-lg">
        <div className="flex items-center gap-3 text-xs">
          <div className="flex flex-col gap-1">
            <div className="text-cyan-300 font-semibold">θᵢ</div>
            <div className={`font-mono ${isCorrect ? 'text-green-400' : isClose ? 'text-yellow-400' : 'text-slate-400'}`}>
              {incidentAngle.toFixed(1)}°
            </div>
          </div>
          <div className="text-slate-500">=</div>
          <div className="flex flex-col gap-1">
            <div className="text-cyan-300 font-semibold">θᵣ</div>
            <div className={`font-mono ${isCorrect ? 'text-green-400' : isClose ? 'text-yellow-400' : 'text-slate-400'}`}>
              {reflectedAngle.toFixed(1)}°
            </div>
          </div>
          {isCorrect && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-green-400"
            >
              <Check className="w-5 h-5" />
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

