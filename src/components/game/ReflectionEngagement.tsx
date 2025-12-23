import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import { Point } from '../../utils/physics';

interface ReflectionEngagementProps {
  angleFeedback: {
    incidentAngle: number;
    reflectedAngle: number;
    position: Point;
    isCorrect: boolean;
  } | null;
  targetPosition: Point;
  step: 'predict' | 'simulate' | 'compare';
  failedAttempts: number;
  targetHit?: boolean; // Whether the beam actually hit the target
}

export function ReflectionEngagement({
  angleFeedback,
  targetPosition,
  step,
  failedAttempts,
  targetHit = false,
}: ReflectionEngagementProps) {

  return (
      <>
        {/* Target Reached Banner - Canvas Overlay */}
        <AnimatePresence>
          {targetHit && step === 'compare' && (
            <motion.div
              initial={{ opacity: 0, y: -20, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -20, scale: 0.9 }}
              transition={{ duration: 0.3 }}
              className="absolute top-6 left-1/2 transform -translate-x-1/2 z-40 pointer-events-none"
            >
              <motion.div
                animate={{
                  scale: [1, 1.05, 1],
                }}
                transition={{
                  duration: 0.5,
                  repeat: Infinity,
                  ease: "easeInOut",
                }}
                className="bg-green-500/90 backdrop-blur-sm text-white px-6 py-3 rounded-full font-semibold shadow-lg flex items-center gap-3"
                style={{
                  boxShadow: '0 0 30px rgba(74, 222, 128, 0.8), 0 0 60px rgba(74, 222, 128, 0.4)',
                }}
              >
                <motion.span
                  animate={{ 
                    rotate: [0, 360],
                    scale: [1, 1.2, 1]
                  }}
                  transition={{ 
                    rotate: { duration: 1, repeat: Infinity, ease: "linear" },
                    scale: { duration: 0.5, repeat: Infinity, ease: "easeInOut" }
                  }}
                >
                  <Sparkles className="w-5 h-5" />
                </motion.span>
                <span className="text-sm">Target Reached! +100 Points</span>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Angle Matching Celebration */}
        <AnimatePresence>
          {angleFeedback?.isCorrect && step === 'compare' && (
            <motion.div
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="absolute pointer-events-none z-[100]"
              style={{
                left: angleFeedback.position.x + 60,
                top: angleFeedback.position.y - 30,
              }}
            >
              <motion.div
                animate={{
                  scale: [1, 1.2, 1],
                  rotate: [0, 10, -10, 0],
                }}
                transition={{
                  duration: 0.6,
                  repeat: Infinity,
                  repeatDelay: 1,
                }}
                className="bg-green-500/90 backdrop-blur-sm rounded-full p-2 shadow-[0_0_20px_rgba(34,197,94,0.8)]"
              >
                <CheckCircle2 className="w-6 h-6 text-white" />
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute -bottom-8 left-1/2 transform -translate-x-1/2 whitespace-nowrap text-xs font-bold text-green-400"
              >
                Perfect Match! ✨
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Helpful Hint After Failures */}
        <AnimatePresence>
          {failedAttempts >= 2 && step === 'compare' && !angleFeedback?.isCorrect && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="absolute bottom-24 right-4 z-40 max-w-sm pointer-events-auto"
            >
              <div className="bg-purple-900/95 backdrop-blur-md border-2 border-purple-400/50 rounded-xl p-4 shadow-[0_0_30px_rgba(168,85,247,0.4)]">
                <div className="flex items-start gap-3">
                  <Sparkles className="w-6 h-6 text-purple-300 flex-shrink-0 mt-1" />
                  <div>
                    <div className="text-purple-200 font-semibold mb-1">Quick Tip!</div>
                    <div className="text-purple-100 text-sm">
                      {angleFeedback && Math.abs(angleFeedback.incidentAngle - angleFeedback.reflectedAngle) > 5
                        ? `Your angles are ${Math.abs(angleFeedback.incidentAngle - angleFeedback.reflectedAngle).toFixed(1)}° apart. Rotate the mirror so θᵢ = θᵣ!`
                        : 'Remember: Angle in = Angle out. Rotate the mirror until both angles match!'}
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </>
    );
}
