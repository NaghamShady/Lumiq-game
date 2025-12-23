import React from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';

interface AngleHUDProps {
  thetaI: number;
  thetaR: number;
  position: { x: number; y: number };
  matched: boolean; // true when |θᵢ - θᵣ| ≤ 2°
}

export function AngleHUD({ thetaI, thetaR, position, matched }: AngleHUDProps) {
  const angleDiff = Math.abs(thetaI - thetaR);
  const isMatched = matched || angleDiff <= 2;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.8 }}
      className="absolute pointer-events-none z-30"
      style={{
        left: position.x + 30,
        top: position.y - 50,
      }}
    >
      <div
        className="bg-[#0B1526]/95 backdrop-blur-sm border rounded-lg px-3 py-2 shadow-lg"
        style={{
          borderColor: isMatched ? 'rgba(46, 230, 184, 0.6)' : 'rgba(123, 224, 255, 0.5)',
          boxShadow: isMatched 
            ? '0 0 20px rgba(46, 230, 184, 0.4)' 
            : '0 0 15px rgba(123, 224, 255, 0.3)',
        }}
      >
        <div className="flex items-center gap-3 text-xs">
          <div className="flex flex-col gap-1">
            <div className="text-cyan-300 font-semibold">θᵢ</div>
            <div 
              className={`font-mono tabular-nums ${
                isMatched ? 'text-teal-400' : 'text-slate-300'
              }`}
            >
              {thetaI.toFixed(1)}°
            </div>
          </div>
          
          {/* Normal icon (small line) */}
          <div className="flex items-center">
            <div 
              className="w-8 h-0.5"
              style={{
                background: isMatched 
                  ? 'linear-gradient(90deg, transparent, rgba(46, 230, 184, 0.8), transparent)'
                  : 'linear-gradient(90deg, transparent, rgba(123, 224, 255, 0.6), transparent)',
              }}
            />
          </div>
          
          <div className="flex flex-col gap-1">
            <div className="text-cyan-300 font-semibold">θᵣ</div>
            <div 
              className={`font-mono tabular-nums ${
                isMatched ? 'text-teal-400' : 'text-slate-300'
              }`}
            >
              {thetaR.toFixed(1)}°
            </div>
          </div>
          
          {isMatched && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-teal-400"
            >
              <Check className="w-4 h-4" />
            </motion.div>
          )}
        </div>
        
        {isMatched && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-xs text-teal-400 mt-1 text-center"
          >
            Angles match ✓
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}

