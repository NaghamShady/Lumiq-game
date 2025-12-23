import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X } from 'lucide-react';

interface LumaProps {
  message?: string;
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  autoHide?: boolean;
  autoHideDelay?: number;
  onDismiss?: () => void;
}

export function Luma({ 
  message = "See that Crystal Bat? It feeds on light. We need to bounce the beam into it!",
  position = 'top-left',
  autoHide = false,
  autoHideDelay = 5000,
  onDismiss
}: LumaProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [showBubble, setShowBubble] = useState(true);

  useEffect(() => {
    if (autoHide && showBubble) {
      const timer = setTimeout(() => {
        setShowBubble(false);
        setTimeout(() => setIsVisible(false), 300);
      }, autoHideDelay);
      return () => clearTimeout(timer);
    }
  }, [autoHide, autoHideDelay, showBubble]);

  if (!isVisible) return null;

  const positionClasses = {
    'top-left': 'top-4 left-4',
    'top-right': 'top-4 right-4',
    'bottom-left': 'bottom-4 left-4',
    'bottom-right': 'bottom-4 right-4',
  };

  return (
    <div className={`fixed ${positionClasses[position]} z-[100] pointer-events-none`}>
      <AnimatePresence>
        {showBubble && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: -10 }}
            transition={{ type: 'spring', stiffness: 300, damping: 20 }}
            className="relative"
          >
            {/* Speech Bubble */}
            <div className="relative bg-gradient-to-br from-[#0B1526] via-[#0F1B2E] to-[#0B1526] backdrop-blur-md border-2 border-cyan-400/60 rounded-2xl px-6 py-5 shadow-[0_0_50px_rgba(34,211,238,0.5),0_0_100px_rgba(34,211,238,0.2),inset_0_1px_0_rgba(255,255,255,0.1)] max-w-md overflow-hidden">
              {/* Animated background gradient overlay */}
              <motion.div
                className="absolute inset-0 opacity-20"
                animate={{
                  background: [
                    'radial-gradient(circle at 0% 0%, rgba(34,211,238,0.3), transparent)',
                    'radial-gradient(circle at 100% 100%, rgba(34,211,238,0.3), transparent)',
                    'radial-gradient(circle at 0% 0%, rgba(34,211,238,0.3), transparent)',
                  ],
                }}
                transition={{
                  duration: 4,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
              />
              
              {/* Close button */}
              {onDismiss && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onDismiss?.();
                    setShowBubble(false);
                    setTimeout(() => setIsVisible(false), 300);
                  }}
                  className="absolute top-3 right-3 text-cyan-300/70 hover:text-cyan-300 transition-all hover:scale-110 pointer-events-auto z-10"
                >
                  <X className="w-4 h-4" />
                </button>
              )}

              {/* Enhanced Message */}
              <div className="relative z-10">
                <p 
                  className="text-base leading-relaxed font-semibold relative"
                  style={{
                    background: 'linear-gradient(135deg, #FFFFFF 0%, #E0F2FE 50%, #BAE6FD 100%)',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    textShadow: '0 2px 8px rgba(34,211,238,0.4), 0 0 20px rgba(34,211,238,0.2)',
                    fontWeight: '600',
                    letterSpacing: '0.01em',
                  }}
                >
                  {message}
                </p>
              </div>
            </div>

            {/* Speech bubble tail */}
            <div
              className="absolute w-0 h-0"
              style={{
                [position.includes('left') ? 'left' : 'right']: '20px',
                [position.includes('top') ? 'top' : 'bottom']: '-8px',
                borderLeft: position.includes('left') ? '8px solid transparent' : undefined,
                borderRight: position.includes('right') ? '8px solid transparent' : undefined,
                borderTop: position.includes('top') ? '8px solid rgba(34,211,238,0.5)' : undefined,
                borderBottom: position.includes('bottom') ? '8px solid rgba(34,211,238,0.5)' : undefined,
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


