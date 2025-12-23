import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Star, Sparkles, Zap } from 'lucide-react';

interface CelebrationScreenProps {
  show: boolean;
  stars: number;
  score: number;
  onClose: () => void;
}

export function CelebrationScreen({ show, stars, score, onClose }: CelebrationScreenProps) {
  if (!show) return null;

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={onClose}
        >
          {/* Confetti effect */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            {Array.from({ length: 50 }).map((_, i) => (
              <motion.div
                key={i}
                initial={{
                  x: '50%',
                  y: -20,
                  rotate: 0,
                  opacity: 1,
                }}
                animate={{
                  y: (typeof window !== 'undefined' ? window.innerHeight : 800) + 20,
                  rotate: 360,
                  opacity: [1, 1, 0],
                  x: `${50 + (Math.random() - 0.5) * 100}%`,
                }}
                transition={{
                  duration: 2 + Math.random(),
                  delay: Math.random() * 0.5,
                  ease: 'easeOut',
                }}
                style={{
                  position: 'absolute',
                  width: 10 + Math.random() * 10,
                  height: 10 + Math.random() * 10,
                  backgroundColor: ['#fbbf24', '#22d3ee', '#a855f7', '#ec4899', '#10b981'][
                    Math.floor(Math.random() * 5)
                  ],
                  borderRadius: '50%',
                }}
              />
            ))}
          </div>

          {/* Main celebration card */}
          <motion.div
            initial={{ scale: 0, rotate: -180 }}
            animate={{ scale: 1, rotate: 0 }}
            exit={{ scale: 0, rotate: 180 }}
            transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            className="relative bg-gradient-to-br from-purple-900 via-blue-900 to-cyan-900 rounded-2xl p-8 border-4 border-yellow-400 shadow-2xl max-w-md w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Glowing background */}
            <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-yellow-400/20 via-cyan-400/20 to-purple-400/20 animate-pulse" />

            {/* Content */}
            <div className="relative z-10 text-center">
              {/* Trophy icon */}
              <motion.div
                initial={{ y: -50, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="mb-4"
              >
                <Trophy className="w-24 h-24 mx-auto text-yellow-400 drop-shadow-2xl" />
              </motion.div>

              {/* Success text */}
              <motion.h2
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="text-4xl font-bold mb-2 bg-gradient-to-r from-yellow-400 via-cyan-400 to-purple-400 bg-clip-text text-transparent"
              >
                Excellent Work!
              </motion.h2>

              {/* Stars display */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.4, type: 'spring' }}
                className="flex justify-center gap-2 mb-4"
              >
                {Array.from({ length: 3 }).map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ scale: 0, rotate: -180 }}
                    animate={{ scale: i < stars ? 1 : 0.3, rotate: 0 }}
                    transition={{ delay: 0.5 + i * 0.1, type: 'spring' }}
                  >
                    <Star
                      className={`w-8 h-8 ${
                        i < stars
                          ? 'text-yellow-400 fill-yellow-400'
                          : 'text-gray-600 fill-gray-600'
                      }`}
                    />
                  </motion.div>
                ))}
              </motion.div>

              {/* Score */}
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.6 }}
                className="mb-6"
              >
                <p className="text-cyan-300 text-lg mb-1">Score</p>
                <p className="text-4xl font-bold text-white">{score}</p>
              </motion.div>

              {/* Sparkle effects */}
              <div className="absolute inset-0 pointer-events-none">
                {Array.from({ length: 20 }).map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{
                      scale: [0, 1, 0],
                      opacity: [0, 1, 0],
                      x: Math.random() * 400 - 200,
                      y: Math.random() * 400 - 200,
                    }}
                    transition={{
                      duration: 2,
                      delay: Math.random() * 1,
                      repeat: Infinity,
                      repeatDelay: Math.random() * 2,
                    }}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: '50%',
                    }}
                  >
                    <Sparkles className="w-4 h-4 text-cyan-400" />
                  </motion.div>
                ))}
              </div>

              {/* Close button */}
              <motion.button
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.7 }}
                onClick={onClose}
                className="mt-6 px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 text-white font-semibold rounded-lg hover:from-cyan-400 hover:to-blue-700 transition-all shadow-lg shadow-cyan-500/50"
              >
                Continue
              </motion.button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

