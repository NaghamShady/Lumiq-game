import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Volume2, VolumeX, ChevronRight } from 'lucide-react';
import { GuideLine } from '../types/guide';

interface GuideHUDProps {
  isOpen: boolean;
  currentLine: GuideLine | null;
  hasNext: boolean;
  muted: boolean;
  dontShowAgain: boolean;
  onNext: () => void;
  onDismiss: () => void;
  onMuteToggle: () => void;
  onDontShowAgainChange: (value: boolean) => void;
}

export function GuideHUD({
  isOpen,
  currentLine,
  hasNext,
  muted,
  dontShowAgain,
  onNext,
  onDismiss,
  onMuteToggle,
  onDontShowAgainChange,
}: GuideHUDProps) {
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const typewriterTimerRef = useRef<NodeJS.Timeout | null>(null);
  const speed = 32; // ms per character

  // Typewriter effect
  useEffect(() => {
    if (!currentLine || !isOpen) {
      setDisplayedText('');
      return;
    }

    setDisplayedText('');
    setIsTyping(true);
    let charIndex = 0;

    const typeNextChar = () => {
      if (charIndex < currentLine.text.length) {
        setDisplayedText(currentLine.text.slice(0, charIndex + 1));
        charIndex++;
        typewriterTimerRef.current = setTimeout(typeNextChar, speed);
      } else {
        setIsTyping(false);
      }
    };

    typeNextChar();

    return () => {
      if (typewriterTimerRef.current) {
        clearTimeout(typewriterTimerRef.current);
      }
    };
  }, [currentLine, isOpen]);

  // Auto-advance if specified
  useEffect(() => {
    if (currentLine?.autoNextMs && !isTyping && displayedText === currentLine.text) {
      const timer = setTimeout(() => {
        onNext();
      }, currentLine.autoNextMs);
      return () => clearTimeout(timer);
    }
  }, [currentLine, isTyping, displayedText, onNext]);

  // Keyboard shortcuts
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onDismiss();
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (isTyping) {
          // Finish typing immediately
          if (currentLine) {
            setDisplayedText(currentLine.text);
            setIsTyping(false);
            if (typewriterTimerRef.current) {
              clearTimeout(typewriterTimerRef.current);
            }
          }
        } else {
          onNext();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isTyping, currentLine, onNext, onDismiss]);

  const handleClick = () => {
    if (isTyping) {
      // Finish typing
      if (currentLine) {
        setDisplayedText(currentLine.text);
        setIsTyping(false);
        if (typewriterTimerRef.current) {
          clearTimeout(typewriterTimerRef.current);
        }
      }
    } else {
      onNext();
    }
  };

  if (!isOpen || !currentLine) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, x: 100, y: -100, scale: 0.8 }}
          animate={{ opacity: 1, x: 0, y: 0, scale: 1 }}
          exit={{ opacity: 0, x: 100, y: -100, scale: 0.8 }}
          transition={{ 
            duration: 0.5, 
            ease: [0.34, 1.56, 0.64, 1], // Bouncy spring effect
            type: "spring",
            stiffness: 300,
            damping: 20
          }}
          className="fixed top-6 right-6 z-[100] w-[360px] max-w-[calc(100vw-3rem)]"
          style={{ 
            position: 'fixed',
            top: '24px',
            right: '24px',
            zIndex: 100
          }}
          role="dialog"
          aria-live="polite"
          aria-label="Guide tips"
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
                  className="relative w-10 h-10 rounded-full bg-gradient-to-br from-cyan-300 via-blue-300 to-purple-300 flex items-center justify-center border-2 border-cyan-200/50 shadow-[0_0_15px_rgba(34,211,238,0.6)]"
                >
                  <span className="text-lg">✨</span>
                </motion.div>
                <h3 className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-pink-300 to-purple-300 font-black text-lg tracking-wider" style={{
                  fontFamily: "'Comic Sans MS', 'Marker Felt', 'Chalkduster', cursive",
                  textShadow: '0 0 10px rgba(34, 211, 238, 0.8), 0 0 20px rgba(236, 72, 153, 0.6), 0 0 30px rgba(168, 85, 247, 0.4)',
                  WebkitTextStroke: '1px rgba(34, 211, 238, 0.5)',
                  filter: 'drop-shadow(0 0 8px rgba(34, 211, 238, 0.6))',
                }}>Photon Buddy</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={onMuteToggle}
                  className="text-cyan-300/60 hover:text-cyan-300 transition-colors p-1"
                  aria-label={muted ? 'Unmute' : 'Mute'}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  onClick={onDismiss}
                  className="text-cyan-300/60 hover:text-cyan-300 transition-colors p-1"
                  aria-label="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Message */}
            <div
              onClick={handleClick}
              className="cursor-pointer mb-3 min-h-[60px]"
            >
              <p className="text-cyan-50 text-sm leading-relaxed font-medium" style={{
                fontFamily: "'Comic Sans MS', 'Marker Felt', 'Chalkduster', cursive",
                textShadow: '0 0 8px rgba(34, 211, 238, 0.5), 0 2px 4px rgba(0, 0, 0, 0.3)',
                letterSpacing: '0.5px',
              }}>
                {displayedText}
                {isTyping && (
                  <motion.span
                    animate={{ opacity: [1, 0] }}
                    transition={{ duration: 0.8, repeat: Infinity }}
                    className="inline-block w-2 h-4 bg-cyan-300 ml-1 rounded"
                    style={{ boxShadow: '0 0 8px rgba(34, 211, 238, 0.8)' }}
                  />
                )}
              </p>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between pt-2 border-t border-cyan-400/20">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={dontShowAgain}
                  onChange={(e) => onDontShowAgainChange(e.target.checked)}
                  className="w-4 h-4 rounded border-cyan-400/50 bg-slate-800 text-cyan-400 focus:ring-cyan-400 focus:ring-2"
                />
                <span className="text-xs text-cyan-200/70">Don't show again</span>
              </label>
              {hasNext && (
                <button
                  onClick={onNext}
                  className="flex items-center gap-1 px-3 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/50 rounded-lg text-cyan-200 text-xs font-medium transition-colors"
                >
                  Next <ChevronRight className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

