import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronRight } from 'lucide-react';
import { useGuideV2 } from './useGuideV2';
import './guide.css';

interface PhotonBuddyV2Props {
  levelId: number;
}

export function PhotonBuddyV2({ levelId }: PhotonBuddyV2Props) {
  const guide = useGuideV2(levelId);
  const [typingComplete, setTypingComplete] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);

  // Auto-open on mount (if not dismissed and script exists)
  useEffect(() => {
    const storageKey = `pb_seen_level_${levelId}`;
    const isDismissed = sessionStorage.getItem(storageKey) === 'true';

    if (!isDismissed && !guide.isOpen) {
      const timer = setTimeout(() => {
        guide.open();
      }, 500);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelId]);

  // Reset typing when step changes
  useEffect(() => {
    if (guide.currentStep) {
      setTypingComplete(false);
      setSelectedOption(null);
      const timer = setTimeout(() => setTypingComplete(true), 2000);
      return () => clearTimeout(timer);
    }
  }, [guide.currentStep?.id]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!guide.isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        guide.close();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (guide.currentStep?.type === 'ask' && selectedOption) {
          guide.selectOption(selectedOption);
        } else if (guide.currentStep?.type !== 'waitForEvent') {
          guide.next();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [guide.isOpen, guide.currentStep, selectedOption, guide]);

  // Don't render at all if there's no script for this level
  if (!guide.isOpen) return null;
  
  // If open but no current step, it means there's no script - don't render
  if (!guide.currentStep) return null;

  const currentStep = guide.currentStep;
  const isWaiting = currentStep.type === 'waitForEvent';
  const isAsk = currentStep.type === 'ask';
  const canAdvance = !isWaiting && (isAsk ? selectedOption !== null : true);

  // Format text (simple markdown-like)
  const formatText = (text: string) => {
    return text
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\n/g, '<br />');
  };

  return (
    <AnimatePresence>
      {guide.isOpen && (
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 20 }}
          transition={{
            type: 'spring',
            stiffness: 400,
            damping: 25,
          }}
          className="fixed top-16 right-6 z-[99999] w-[480px] max-w-[calc(100vw-4rem)]"
          style={{
            position: 'fixed',
            zIndex: 99999,
            pointerEvents: 'auto',
            filter: 'drop-shadow(0 10px 30px rgba(0, 0, 0, 0.3))',
          }}
          role="dialog"
          aria-live="polite"
          aria-label="Photon Buddy guide"
        >
          <div className="relative flex items-start gap-3 flex-row-reverse">
            {/* Enhanced Character Avatar - positioned to the RIGHT */}
            <motion.div
              initial={{ scale: 0, opacity: 0, rotate: -180 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 300, damping: 20 }}
              className="flex-shrink-0 relative z-10"
            >
              <motion.div 
                className="relative w-28 h-28"
                animate={{
                  y: [0, -10, 0],
                  rotate: [0, 3, -3, 0],
                }}
                transition={{
                  duration: 2.5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                {/* Outer glow ring */}
                <motion.div
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: 'radial-gradient(circle, rgba(147, 197, 253, 0.4) 0%, transparent 70%)',
                  }}
                  animate={{
                    scale: [1, 1.15, 1],
                    opacity: [0.4, 0.7, 0.4],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
                
                {/* Helmet (transparent blue dome with shine) */}
                <motion.div 
                  className="absolute inset-0 rounded-full border-2 border-blue-300/70" 
                  style={{ 
                    clipPath: 'ellipse(55% 55% at 50% 30%)',
                    background: 'linear-gradient(135deg, rgba(147, 197, 253, 0.5) 0%, rgba(96, 165, 250, 0.3) 100%)',
                    backdropFilter: 'blur(4px)',
                  }}
                  animate={{
                    scale: [1, 1.03, 1],
                  }}
                  transition={{
                    duration: 2.5,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
                
                {/* Helmet shine/reflection */}
                <div 
                  className="absolute top-2 left-1/2 -translate-x-1/2 w-8 h-4 rounded-full bg-white/40 blur-sm"
                  style={{ clipPath: 'ellipse(50% 50% at 50% 50%)' }}
                />
                
                {/* Character body (smooth animated blob) */}
                <motion.div
                  className="absolute inset-0 rounded-full"
                  style={{
                    clipPath: 'ellipse(70% 80% at 50% 70%)',
                    background: 'radial-gradient(circle at 45% 55%, #f472b6 0%, #ec4899 40%, #db2777 100%)',
                    boxShadow: 'inset 0 -10px 20px rgba(219, 39, 119, 0.3)',
                  }}
                  animate={{
                    scale: [1, 1.1, 1],
                    borderRadius: ['50%', '48% 52% 50% 50%', '50%'],
                  }}
                  transition={{
                    duration: 2.5,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
                
                {/* Body highlight */}
                <div 
                  className="absolute top-1/3 left-1/3 w-8 h-8 rounded-full bg-white/20 blur-md"
                  style={{ transform: 'translate(-50%, -50%)' }}
                />
                
                {/* Three expressive eyes - enhanced blinking */}
                <motion.div 
                  className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-2.5"
                  animate={{
                    scale: [1, 0.95, 1],
                  }}
                  transition={{
                    duration: 4,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                >
                  <motion.div 
                    className="w-4 h-4 rounded-full bg-black shadow-lg"
                    style={{ marginLeft: '-12px', boxShadow: '0 0 8px rgba(0,0,0,0.5)' }}
                    animate={{
                      scaleY: [1, 0.05, 1],
                    }}
                    transition={{
                      duration: 0.25,
                      repeat: Infinity,
                      repeatDelay: 3.5,
                    }}
                  />
                  <motion.div 
                    className="w-6 h-6 rounded-full bg-black shadow-lg"
                    style={{ boxShadow: '0 0 10px rgba(0,0,0,0.5)' }}
                    animate={{
                      scaleY: [1, 0.05, 1],
                    }}
                    transition={{
                      duration: 0.25,
                      repeat: Infinity,
                      repeatDelay: 3.5,
                    }}
                  />
                  <motion.div 
                    className="w-4 h-4 rounded-full bg-black shadow-lg"
                    style={{ marginRight: '-12px', boxShadow: '0 0 8px rgba(0,0,0,0.5)' }}
                    animate={{
                      scaleY: [1, 0.05, 1],
                    }}
                    transition={{
                      duration: 0.25,
                      repeat: Infinity,
                      repeatDelay: 3.5,
                    }}
                  />
                </motion.div>
                
                {/* Eye shine/reflection */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 flex items-center gap-2.5">
                  <div className="w-1.5 h-1.5 rounded-full bg-white/80" style={{ marginLeft: '-10px' }} />
                  <div className="w-2 h-2 rounded-full bg-white/80" />
                  <div className="w-1.5 h-1.5 rounded-full bg-white/80" style={{ marginRight: '-10px' }} />
                </div>
                
                {/* Happy mouth - more expressive */}
                <motion.div 
                  className="absolute bottom-6 left-1/2 -translate-x-1/2 w-12 h-6 border-3 border-red-500 rounded-full" 
                  style={{ 
                    borderTop: 'none', 
                    clipPath: 'ellipse(55% 55% at 50% 0%)',
                    boxShadow: '0 2px 8px rgba(239, 68, 68, 0.4)',
                  }}
                  animate={{
                    scaleX: [1, 1.15, 1],
                    scaleY: [1, 0.85, 1],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                />
                
                {/* Sparkle particles around character */}
                {[...Array(6)].map((_, i) => (
                  <motion.div
                    key={i}
                    className="absolute w-1.5 h-1.5 rounded-full bg-yellow-300"
                    style={{
                      left: `${20 + (i % 3) * 30}%`,
                      top: `${15 + Math.floor(i / 3) * 40}%`,
                    }}
                    animate={{
                      opacity: [0, 1, 0],
                      scale: [0, 1.5, 0],
                    }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                      delay: i * 0.3,
                      ease: 'easeInOut',
                    }}
                  />
                ))}
              </motion.div>
            </motion.div>

            {/* Enhanced Speech Bubble - very bubbly and organic */}
            <div className="relative flex-1">
              {/* Speech bubble tail pointing to character (on right) - more organic */}
              <svg
                className="absolute right-0 top-8 translate-x-1 z-0"
                width="32"
                height="32"
                viewBox="0 0 32 32"
                style={{ filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.2))' }}
              >
                <path
                  d="M 14 2 Q 30 10 26 20 Q 22 16 14 16 L 14 2 Z"
                  fill="#1E40AF"
                  stroke="#1E3A8A"
                  strokeWidth="1"
                />
              </svg>
              
              {/* Main speech bubble - very bubbly with organic shape */}
              <motion.div 
                className="relative p-6 shadow-2xl" 
                style={{ 
                  backgroundColor: '#1E40AF', // Much darker blue for maximum contrast
                  borderRadius: '28px 28px 28px 6px', // Very organic, bubbly shape
                  border: '3px solid #1E3A8A',
                  boxShadow: '0 8px 24px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
                }}
                animate={{
                  scale: [1, 1.015, 1],
                }}
                transition={{
                  duration: 3.5,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              >
                {/* Close button - enhanced */}
                <motion.button
                  onClick={guide.close}
                  className="absolute top-3 right-3 text-white/90 hover:text-white transition-colors p-1.5 rounded-full hover:bg-white/30"
                  aria-label="Close"
                  whileHover={{ scale: 1.1, rotate: 90 }}
                  whileTap={{ scale: 0.9 }}
                >
                  <X className="w-4 h-4" />
                </motion.button>

                {/* Message - enhanced styling */}
                <div className="mb-4 min-h-[60px] pr-8">
                  {(currentStep.type === 'say' || currentStep.type === 'hint') && (
                    <motion.p
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3 }}
                      className={`text-white text-xl leading-relaxed font-black ${
                        typingComplete ? 'pb-line-complete' : 'pb-line'
                      }`}
                      style={{
                        fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
                        fontSize: '20px',
                        letterSpacing: '0.4px',
                        color: '#FFFFFF',
                        textShadow: '0 4px 8px rgba(0, 0, 0, 1), 0 0 16px rgba(0, 0, 0, 0.8), 3px 3px 6px rgba(0, 0, 0, 1), -1px -1px 2px rgba(0, 0, 0, 0.5)',
                        fontWeight: '900',
                        WebkitTextStroke: '0.5px rgba(0, 0, 0, 0.3)',
                      }}
                      dangerouslySetInnerHTML={{ __html: formatText(currentStep.text) }}
                    />
                  )}

                  {currentStep.type === 'ask' && (
                    <div>
                      <p
                        className={`text-white text-xl leading-relaxed font-black mb-3 ${
                          typingComplete ? 'pb-line-complete' : 'pb-line'
                        }`}
                        style={{
                          fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
                          fontSize: '20px',
                          letterSpacing: '0.4px',
                          color: '#FFFFFF',
                          textShadow: '0 4px 8px rgba(0, 0, 0, 1), 0 0 16px rgba(0, 0, 0, 0.8), 3px 3px 6px rgba(0, 0, 0, 1), -1px -1px 2px rgba(0, 0, 0, 0.5)',
                          fontWeight: '900',
                          WebkitTextStroke: '0.5px rgba(0, 0, 0, 0.3)',
                        }}
                        dangerouslySetInnerHTML={{ __html: formatText(currentStep.text) }}
                      />
                      <div className="flex flex-wrap gap-2 mt-4">
                        {currentStep.options.map((option) => (
                          <button
                            key={option.id}
                            onClick={() => {
                              setSelectedOption(option.id);
                              setTimeout(() => guide.selectOption(option.id), 300);
                            }}
                            className={`px-4 py-2 rounded-xl text-white font-medium transition-all ${
                              selectedOption === option.id
                                ? option.correct
                                  ? 'bg-green-500 shadow-lg scale-105'
                                  : 'bg-red-500 shadow-lg scale-105'
                                : 'bg-white/20 hover:bg-white/30 border border-white/30'
                            }`}
                          >
                            {option.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {currentStep.type === 'waitForEvent' && (
                    <p 
                      className="text-white text-xl leading-relaxed font-black italic"
                      style={{
                        fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
                        fontSize: '20px',
                        color: '#FFFFFF',
                        textShadow: '0 4px 8px rgba(0, 0, 0, 1), 0 0 16px rgba(0, 0, 0, 0.8), 3px 3px 6px rgba(0, 0, 0, 1), -1px -1px 2px rgba(0, 0, 0, 0.5)',
                        fontWeight: '900',
                        WebkitTextStroke: '0.5px rgba(0, 0, 0, 0.3)',
                      }}
                    >
                      Waiting for {currentStep.event === 'beam_hit' ? 'beam to hit target' : 'beam to miss'}...
                    </p>
                  )}
                </div>

                {/* Footer - enhanced */}
                <div className="flex items-center justify-between pt-4 border-t border-blue-400/40">
                  <motion.label 
                    className="flex items-center gap-2 cursor-pointer"
                    whileHover={{ scale: 1.05 }}
                  >
                    <input
                      type="checkbox"
                      checked={guide.dismissed}
                      onChange={(e) => guide.setDismissed(e.target.checked)}
                      className="w-4 h-4 rounded border-gray-600 bg-white text-blue-600 focus:ring-blue-500 focus:ring-2 cursor-pointer"
                    />
                    <span className="text-xs text-white font-medium" style={{ textShadow: '0 1px 2px rgba(0, 0, 0, 0.5)' }}>Don't show again</span>
                  </motion.label>
                  {canAdvance && !isAsk && (
                    <motion.button
                      onClick={guide.next}
                      className="flex items-center gap-1.5 px-5 py-2 bg-white hover:bg-gray-50 border-2 border-white/50 rounded-xl text-gray-900 text-sm font-semibold transition-all shadow-md"
                      whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Next <ChevronRight className="w-4 h-4" />
                    </motion.button>
                  )}
                  {!canAdvance && !isWaiting && currentStep.type !== 'goto' && (
                    <motion.button
                      onClick={guide.close}
                      className="flex items-center gap-1.5 px-5 py-2 bg-white hover:bg-gray-50 border-2 border-white/50 rounded-xl text-gray-900 text-sm font-semibold transition-all shadow-md"
                      whileHover={{ scale: 1.05, boxShadow: '0 4px 12px rgba(0,0,0,0.15)' }}
                      whileTap={{ scale: 0.95 }}
                    >
                      Got it!
                    </motion.button>
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

