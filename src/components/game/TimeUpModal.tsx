import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, RotateCw, Home, Target, Zap, AlertCircle } from 'lucide-react';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { saveTimeUp, updatePlayerProgress } from '../../services/gameDataService';

interface TimeUpModalProps {
  isOpen: boolean;
  elementsUsed: number;
  optimalElements: number;
  currentScore: number;
  targetHit: boolean;
  levelId: number;
  levelName: string;
  hintsUsed: number;
  reflections?: number;
  refractions?: number;
  pathLength?: number;
  onRetry: () => void;
  onBackToMenu: () => void;
}

export function TimeUpModal({
  isOpen,
  elementsUsed,
  optimalElements,
  currentScore,
  targetHit,
  levelId,
  levelName,
  hintsUsed,
  reflections,
  refractions,
  pathLength,
  onRetry,
  onBackToMenu,
}: TimeUpModalProps) {
  // Calculate efficiency properly:
  // Efficiency = (optimalElements / elementsUsed) * 100, with penalties for missing target
  // - If no elements used: 0% efficiency
  // - If target missed: penalize efficiency (but still show progress)
  // - If target hit: calculate based on element usage vs optimal
  let efficiency = 0;
  
  // Debug logging
  console.log('🔍 Efficiency Calculation:', {
    elementsUsed,
    optimalElements,
    targetHit,
  });
  
  if (elementsUsed === 0) {
    // No elements placed - 0% efficiency
    efficiency = 0;
    console.log('  → No elements used: 0%');
  } else if (optimalElements > 0) {
    // Calculate base efficiency based on element usage
    // Perfect: using exactly optimalElements = 100%
    // Using fewer than optimal: bonus (capped at 120%)
    // Using more than optimal: penalty
    const elementRatio = optimalElements / elementsUsed;
    console.log('  → Element ratio:', elementRatio);
    
    if (elementRatio >= 1) {
      // Using optimal or fewer elements - bonus efficiency
      efficiency = Math.min(120, elementRatio * 100);
      console.log('  → Using optimal or fewer: base efficiency =', efficiency);
    } else {
      // Using more than optimal - penalty
      efficiency = elementRatio * 100;
      console.log('  → Using more than optimal: base efficiency =', efficiency);
    }
    
    // Apply target hit penalty: if target missed, reduce efficiency
    // But vary the penalty based on how close they were to optimal usage
    if (!targetHit) {
      if (elementRatio >= 1) {
        // Used optimal or fewer elements but missed target - moderate penalty
        efficiency = efficiency * 0.4; // 40% of calculated
        console.log('  → Target missed (optimal usage): applying 40% penalty =', efficiency);
      } else {
        // Used more than optimal AND missed target - harsher penalty
        efficiency = efficiency * 0.5; // 50% of calculated
        console.log('  → Target missed (over-usage): applying 50% penalty =', efficiency);
      }
    } else {
      console.log('  → Target hit: no penalty, efficiency =', efficiency);
    }
  } else {
    // No optimal elements specified - base efficiency on target hit and element usage
    if (elementsUsed > 0) {
      // If elements were used but no optimal specified, give partial credit
      efficiency = targetHit ? 75 : 25; // More generous when no optimal specified
      console.log('  → No optimal specified, elements used:', elementsUsed, 'targetHit:', targetHit, '→ efficiency =', efficiency);
    } else {
      efficiency = 0;
      console.log('  → No optimal specified, no elements used: 0%');
    }
  }
  
  // Ensure efficiency is between 0 and 100
  efficiency = Math.max(0, Math.min(100, Math.round(efficiency)));
  console.log('  → Final efficiency:', efficiency + '%');

  // Save time up event to Firebase when modal opens
  useEffect(() => {
    if (isOpen) {
      (async () => {
        try {
          await saveTimeUp(levelId, levelName, {
            score: currentScore,
            elementsUsed,
            optimalElements,
            efficiency,
            targetHit,
            hintsUsed,
            reflections,
            refractions,
            pathLength,
          });

          // Update player progress
          await updatePlayerProgress(levelId, {
            completed: false,
            score: currentScore,
            hintsUsed,
          });

          console.log('✅ Time up event saved to Firebase');
        } catch (error) {
          console.error('❌ Failed to save time up event:', error);
        }
      })();
    }
  }, [isOpen, levelId, levelName, currentScore, elementsUsed, optimalElements, efficiency, targetHit, hintsUsed, reflections, refractions, pathLength]);

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Enhanced Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-gradient-to-br from-black/90 via-red-950/40 to-black/90 backdrop-blur-md"
            style={{ zIndex: 99999 }}
          >
            {/* Animated gradient overlay */}
            <motion.div
              className="absolute inset-0 opacity-30"
              animate={{
                background: [
                  'radial-gradient(circle at 20% 50%, rgba(239, 68, 68, 0.3), transparent 50%)',
                  'radial-gradient(circle at 80% 50%, rgba(239, 68, 68, 0.3), transparent 50%)',
                  'radial-gradient(circle at 20% 50%, rgba(239, 68, 68, 0.3), transparent 50%)',
                ],
              }}
              transition={{
                duration: 4,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          </motion.div>

          {/* Modal */}
          <div
            style={{ 
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 100000,
              width: '100%',
              maxWidth: '32rem',
              padding: '1rem',
              pointerEvents: 'auto',
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 30, rotateX: -15 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: 30 }}
              transition={{ type: 'spring', damping: 20, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <Card className="relative w-full bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 border-2 border-red-500/60 shadow-[0_0_60px_rgba(239,68,68,0.5),0_0_120px_rgba(239,68,68,0.3),inset_0_1px_0_rgba(255,255,255,0.1)] overflow-hidden backdrop-blur-xl">
              {/* Enhanced animated background glow */}
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-red-500/20 via-orange-500/15 to-red-500/20 pointer-events-none"
                animate={{
                  opacity: [0.3, 0.6, 0.3],
                  scale: [1, 1.05, 1],
                }}
                transition={{
                  duration: 3,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
              {/* Radial glow effect */}
              <div className="absolute inset-0 bg-radial-gradient from-red-500/10 via-transparent to-transparent pointer-events-none" />
              
              <div className="relative p-8 z-10">
                {/* Enhanced Header */}
                <div className="text-center mb-8">
                  <motion.div
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: 'spring', delay: 0.2, stiffness: 200 }}
                    className="flex justify-center mb-6"
                  >
                    <div className="relative">
                      {/* Outer pulsing ring */}
                      <motion.div
                        animate={{
                          scale: [1, 1.2, 1],
                          opacity: [0.5, 0.8, 0.5],
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="absolute inset-0 -m-4"
                      >
                        <div className="w-28 h-28 border-4 border-red-400/40 rounded-full" />
                      </motion.div>
                      {/* Rotating ring */}
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
                        className="absolute inset-0 -m-2"
                      >
                        <div className="w-24 h-24 border-4 border-red-400/30 border-t-red-500 border-r-orange-500 rounded-full" />
                      </motion.div>
                      {/* Clock icon with glow */}
                      <div className="relative">
                        <motion.div
                          animate={{
                            filter: [
                              'drop-shadow(0 0 10px rgba(239, 68, 68, 0.8))',
                              'drop-shadow(0 0 20px rgba(239, 68, 68, 1))',
                              'drop-shadow(0 0 10px rgba(239, 68, 68, 0.8))',
                            ],
                          }}
                          transition={{
                            duration: 2,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                        >
                          <Clock className="w-20 h-20 text-red-400 drop-shadow-lg" />
                        </motion.div>
                      </div>
                    </div>
                  </motion.div>

                  <motion.h2
                    initial={{ opacity: 0, y: -10, scale: 0.9 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: 0.3, type: 'spring' }}
                    className="text-4xl font-extrabold mb-3"
                    style={{
                      background: 'linear-gradient(135deg, #ef4444 0%, #f97316 50%, #ef4444 100%)',
                      WebkitBackgroundClip: 'text',
                      WebkitTextFillColor: 'transparent',
                      backgroundClip: 'text',
                      textShadow: '0 0 30px rgba(239, 68, 68, 0.5)',
                      letterSpacing: '0.02em',
                    }}
                  >
                    Time's Up!
                  </motion.h2>
                  
                  <motion.p
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="text-slate-200 text-lg leading-relaxed font-medium"
                    style={{
                      textShadow: '0 2px 8px rgba(0, 0, 0, 0.5)',
                    }}
                  >
                    {targetHit 
                      ? "You hit the target, but time ran out before completion!"
                      : "The timer reached zero before you could complete the level."
                    }
                  </motion.p>
                </div>

                {/* Enhanced Stats Section */}
                <div className="space-y-3 mb-6">
                  <motion.div
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ delay: 0.5, type: 'spring' }}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-slate-800/60 to-slate-700/60 rounded-xl border border-slate-600/50 shadow-lg backdrop-blur-sm hover:border-cyan-400/50 transition-all duration-300"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-cyan-500/20 rounded-lg">
                        <Target className="w-5 h-5 text-cyan-400" />
                      </div>
                      <span className="text-slate-200 font-medium">Target Status</span>
                    </div>
                    <span className={`font-bold text-lg px-3 py-1 rounded-lg ${
                      targetHit 
                        ? 'text-green-400 bg-green-500/20' 
                        : 'text-red-400 bg-red-500/20'
                    }`}>
                      {targetHit ? '✓ Hit' : '✗ Missed'}
                    </span>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ delay: 0.6, type: 'spring' }}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-slate-800/60 to-slate-700/60 rounded-xl border border-slate-600/50 shadow-lg backdrop-blur-sm hover:border-yellow-400/50 transition-all duration-300"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-yellow-500/20 rounded-lg">
                        <Zap className="w-5 h-5 text-yellow-400" />
                      </div>
                      <span className="text-slate-200 font-medium">Elements Used</span>
                    </div>
                    <span className="text-white font-bold text-lg px-3 py-1 rounded-lg bg-slate-700/50">
                      {elementsUsed} / {optimalElements > 0 ? optimalElements : 'N/A'}
                    </span>
                  </motion.div>

                  <motion.div
                    initial={{ opacity: 0, x: -30, scale: 0.95 }}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ delay: 0.7, type: 'spring' }}
                    className="flex items-center justify-between p-4 bg-gradient-to-r from-slate-800/60 to-slate-700/60 rounded-xl border border-slate-600/50 shadow-lg backdrop-blur-sm hover:border-blue-400/50 transition-all duration-300"
                  >
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-500/20 rounded-lg">
                        <AlertCircle className="w-5 h-5 text-blue-400" />
                      </div>
                      <span className="text-slate-200 font-medium">Efficiency</span>
                    </div>
                    <span className={`font-bold text-lg px-3 py-1 rounded-lg ${
                      efficiency >= 100 ? 'text-green-400 bg-green-500/20' :
                      efficiency >= 50 ? 'text-yellow-400 bg-yellow-500/20' :
                      'text-orange-400 bg-orange-500/20'
                    }`}>
                      {efficiency.toFixed(0)}%
                    </span>
                  </motion.div>

                </div>

                {/* Enhanced Message */}
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.9 }}
                  className="mb-6 p-5 bg-gradient-to-r from-orange-900/30 via-amber-900/30 to-orange-900/30 border-2 border-orange-500/40 rounded-xl shadow-lg backdrop-blur-sm relative overflow-hidden"
                >
                  {/* Animated background glow */}
                  <motion.div
                    className="absolute inset-0 bg-gradient-to-r from-orange-500/10 to-amber-500/10"
                    animate={{
                      opacity: [0.3, 0.6, 0.3],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                  />
                  <div className="flex items-center gap-3 relative z-10">
                    <motion.div
                      animate={{
                        scale: [1, 1.1, 1],
                        rotate: [0, 10, -10, 0],
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                      className="text-2xl"
                    >
                      💡
                    </motion.div>
                    <p className="text-orange-100 text-center text-base font-medium leading-relaxed flex-1" style={{
                      textShadow: '0 2px 4px rgba(0, 0, 0, 0.5)',
                    }}>
                      {targetHit 
                        ? "Try completing the level faster next time!"
                        : "Practice placing elements more efficiently. Remember: angle of incidence equals angle of reflection!"
                      }
                    </p>
                  </div>
                </motion.div>

                {/* Enhanced Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-3 relative z-20">
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex-1"
                  >
                    <Button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onRetry();
                      }}
                      className="w-full bg-gradient-to-r from-orange-600 via-red-600 to-orange-600 hover:from-orange-500 hover:via-red-500 hover:to-orange-500 text-white border-0 shadow-[0_0_20px_rgba(239,68,68,0.5)] hover:shadow-[0_0_30px_rgba(239,68,68,0.7)] cursor-pointer font-semibold text-base py-6 transition-all duration-300 relative overflow-hidden group"
                    >
                      {/* Animated gradient overlay */}
                      <motion.div
                        className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                        animate={{
                          x: ['-100%', '100%'],
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          ease: 'linear',
                        }}
                      />
                      <RotateCw className="mr-2 h-5 w-5 relative z-10 group-hover:rotate-180 transition-transform duration-500" />
                      <span className="relative z-10">Try Again</span>
                    </Button>
                  </motion.div>
                  
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="flex-1"
                  >
                    <Button
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        onBackToMenu();
                      }}
                      variant="outline"
                      className="w-full bg-slate-800/60 border-2 border-slate-600 hover:bg-slate-700/70 hover:border-slate-500 text-slate-200 cursor-pointer font-semibold text-base py-6 transition-all duration-300 shadow-lg hover:shadow-xl"
                    >
                      <Home className="mr-2 h-5 w-5" />
                      Back to Menu
                    </Button>
                  </motion.div>
                </div>
              </div>
            </Card>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );

  // Render modal using portal to ensure it's on top
  return typeof document !== 'undefined' 
    ? createPortal(modalContent, document.body)
    : null;
}

