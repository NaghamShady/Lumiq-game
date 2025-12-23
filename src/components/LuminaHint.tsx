import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lumina } from './Lumina';
import { X } from 'lucide-react';

interface LuminaHintProps {
  message: string;
  onDismiss?: () => void;
  autoDismiss?: boolean;
  autoDismissDelay?: number;
}

const HINT_MESSAGES = [
  'Try rotating the mirror a teeny tiny bit ✨',
  'Watch the angle… where do you think it will bounce? 👀',
  'We\'re super close! Don\'t give up 💫',
  'Light always reflects equally — that\'s our secret advantage 🌟',
  'Try placing the lens so the beam bends toward the target 💚',
  'Think of the lens like a gentle push — where do we want the beam to go? 🌈',
  'If it bends too much, move the lens a little bit. Small moves can help 💫',
  'You\'re doing great — just try one more tiny adjustment ✨',
];

export function LuminaHint({ 
  message, 
  onDismiss, 
  autoDismiss = true,
  autoDismissDelay = 5000 
}: LuminaHintProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (autoDismiss) {
      const timer = setTimeout(() => {
        setVisible(false);
        setTimeout(() => onDismiss?.(), 300);
      }, autoDismissDelay);
      return () => clearTimeout(timer);
    }
  }, [autoDismiss, autoDismissDelay, onDismiss]);

  const handleDismiss = () => {
    setVisible(false);
    setTimeout(() => onDismiss?.(), 300);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.9 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="fixed bottom-24 right-4 z-50 max-w-sm"
        >
          <div
            className="backdrop-blur-[20px] rounded-2xl p-4 border shadow-lg"
            style={{
              background: 'rgba(15, 23, 42, 0.8)',
              borderColor: 'rgba(0, 255, 255, 0.3)',
              boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), 0 0 20px rgba(0, 255, 255, 0.2)',
            }}
          >
            <div className="flex items-start gap-3">
              <Lumina size="small" />
              <div className="flex-1">
                <p className="text-slate-200 text-sm leading-relaxed">
                  {message}
                </p>
              </div>
              {onDismiss && (
                <button
                  onClick={handleDismiss}
                  className="text-slate-400 hover:text-slate-200 transition-colors flex-shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function getRandomHintMessage(): string {
  return HINT_MESSAGES[Math.floor(Math.random() * HINT_MESSAGES.length)];
}

