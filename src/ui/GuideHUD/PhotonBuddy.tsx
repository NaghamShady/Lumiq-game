import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronRight } from 'lucide-react';
import { useGuide } from './useGuide';
import { GUIDE_LINES, LevelKey } from './lines';
import './guide.css';

interface PhotonBuddyProps {
  levelId: number;
}

export function PhotonBuddy({ levelId }: PhotonBuddyProps) {
  const guide = useGuide(levelId);
  const lines = GUIDE_LINES[guide.levelKey] || GUIDE_LINES.reflection;
  const currentLine = guide.step < lines.length ? lines[guide.step] : null;
  const [typingComplete, setTypingComplete] = useState(false);

  // Auto-open on mount (if not dismissed)
  useEffect(() => {
    const storageKey = `photonGuide:level-${levelId}`;
    const isDismissed = sessionStorage.getItem(storageKey) === 'true';
    
    if (!isDismissed) {
      // Small delay to ensure component is mounted
      const timer = setTimeout(() => {
        guide.open();
      }, 500);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelId]); // Only run once per level

  // Reset typing when line changes
  useEffect(() => {
    setTypingComplete(false);
    const timer = setTimeout(() => setTypingComplete(true), 2000);
    return () => clearTimeout(timer);
  }, [guide.step]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!guide.isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        guide.close();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (guide.step < lines.length - 1) {
          guide.next();
        } else {
          guide.close();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [guide.isOpen, guide.step, lines.length, guide]);

  // Debug: always show if guide is open, even without currentLine
  if (!guide.isOpen) {
    return null;
  }
  
  if (!currentLine) {
    return null;
  }

  const isLastLine = guide.step === lines.length - 1;

  return (
    <AnimatePresence>
      {guide.isOpen && (
        <motion.div
          initial={{ opacity: 0, x: 100, y: -100, scale: 0.8 }}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          exit={{ opacity: 0, x: 100, y: -100, scale: 0.8 }}
          transition={{
            type: 'spring',
            stiffness: 300,
            damping: 20,
          }}
          className="fixed top-6 right-6 z-[100] w-[360px] max-w-[calc(100vw-3rem)]"
          style={{
            position: 'fixed',
            top: '24px',
            right: '24px',
            zIndex: 99999,
            pointerEvents: 'auto',
          }}
          role="dialog"
          aria-live="polite"
          aria-label="Photon Buddy guide"
        >
          <div className="bg-slate-900/95 backdrop-blur-md border-2 border-cyan-400/50 rounded-2xl p-4 shadow-[0_0_30px_rgba(34,211,238,0.6),0_0_60px_rgba(34,211,238,0.3)]">
            {/* Header */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                {/* Avatar with bob animation */}
                <motion.div
                  animate={{
                    y: [0, -4, 0],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="relative w-10 h-10 rounded-full bg-gradient-to-br from-cyan-300 via-pink-300 to-purple-300 flex items-center justify-center border-2 border-cyan-200/50 shadow-[0_0_15px_rgba(34,211,238,0.6)]"
                >
                  <span className="text-lg">✨</span>
                </motion.div>
                <h3 className="guide-title text-lg tracking-wider">Photon Buddy</h3>
              </div>
              <button
                onClick={guide.close}
                className="text-cyan-300/60 hover:text-cyan-300 transition-colors p-1"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Message */}
            <div className="mb-3 min-h-[60px]">
              <p
                className={`text-cyan-50 text-sm leading-relaxed font-medium ${
                  typingComplete ? 'typer-complete' : 'typer'
                }`}
                style={{
                  fontFamily: "'Comic Sans MS', 'Marker Felt', 'Chalkduster', cursive",
                  textShadow: '0 0 8px rgba(34, 211, 238, 0.5), 0 2px 4px rgba(0, 0, 0, 0.3)',
                  letterSpacing: '0.5px',
                }}
              >
                {currentLine.text}
              </p>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-2 border-t border-cyan-400/20">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={guide.dismissed}
                  onChange={(e) => guide.setDismissed(e.target.checked)}
                  className="w-4 h-4 rounded border-cyan-400/50 bg-slate-800 text-cyan-400 focus:ring-cyan-400 focus:ring-2"
                />
                <span className="text-xs text-cyan-200/70">Don't show again</span>
              </label>
              {!isLastLine && (
                <button
                  onClick={guide.next}
                  className="flex items-center gap-1 px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 rounded-lg text-cyan-200 text-xs font-medium transition-colors"
                >
                  Next <ChevronRight className="w-3 h-3" />
                </button>
              )}
              {isLastLine && (
                <button
                  onClick={guide.close}
                  className="flex items-center gap-1 px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 rounded-lg text-cyan-200 text-xs font-medium transition-colors"
                >
                  Got it!
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

