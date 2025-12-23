import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, AlertCircle } from 'lucide-react';

interface GameFeedbackProps {
  success: boolean | null; // null = no feedback, true = success, false = failure
  targetPosition?: { x: number; y: number };
  onComplete: () => void;
}

export function GameFeedback({ success, targetPosition, onComplete }: GameFeedbackProps) {
  const [showFeedback, setShowFeedback] = useState(false);

  useEffect(() => {
    if (success !== null) {
      setShowFeedback(true);
      const timer = setTimeout(() => {
        setShowFeedback(false);
        setTimeout(onComplete, 300); // Wait for fade out
      }, success ? 1500 : 2000);
      return () => clearTimeout(timer);
    }
  }, [success, onComplete]);

  // Don't show anything for success (removed per user request)
  if (success === null || !showFeedback || success) return null;

  return (
    <AnimatePresence>
      {showFeedback && (
        <>
          {/* Failure Feedback */}
          {!success && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3 }}
              className="absolute top-24 left-1/2 transform -translate-x-1/2 z-40 pointer-events-none"
            >
              <div className="bg-red-500/90 backdrop-blur-sm text-white px-4 py-2 rounded-lg flex items-center gap-2 shadow-lg">
                <AlertCircle className="w-5 h-5" />
                <span className="font-semibold">Try adjusting the angle!</span>
              </div>
            </motion.div>
          )}
        </>
      )}
    </AnimatePresence>
  );
}

