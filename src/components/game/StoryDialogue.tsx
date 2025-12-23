import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, ChevronRight } from 'lucide-react';
import { Button } from '../ui/button';
import { getLevelStory, getCharacter, type LevelStory } from '../../utils/narrative';

interface StoryDialogueProps {
  levelId: number;
  context: 'intro' | 'outro' | 'hint' | 'failure';
  onClose: () => void;
  onContinue?: () => void;
  result?: {
    stars?: number;
    score?: number;
  };
  showSkip?: boolean;
}

export function StoryDialogue({
  levelId,
  context,
  onClose,
  onContinue,
  result,
  showSkip = true,
}: StoryDialogueProps) {
  const [showDialogue, setShowDialogue] = useState(true);
  const [textIndex, setTextIndex] = useState(0);

  const story = getLevelStory(levelId);
  if (!story) {
    // No story for this level, close immediately
    useEffect(() => {
      onClose();
    }, []);
    return null;
  }

  const character = getCharacter(story.character);
  
  let dialogue = '';
  switch (context) {
    case 'intro':
      dialogue = story.introDialogue;
      break;
    case 'outro':
      dialogue = story.outroDialogue;
      break;
    case 'hint':
      dialogue = story.hintDialogue || story.introDialogue;
      break;
    case 'failure':
      dialogue = story.failureDialogue || "Keep trying! Every attempt teaches you something new.";
      break;
  }

  // Add result-specific message for outro
  if (context === 'outro' && result) {
    const stars = result.stars ?? 0;
    if (stars === 3) {
      dialogue += ` Perfect score! You've truly mastered this concept!`;
    } else if (stars >= 1) {
      dialogue += ` Great job! You're on the right track!`;
    }
  }

  const handleClose = () => {
    setShowDialogue(false);
    setTimeout(() => {
      onClose();
      if (onContinue) onContinue();
    }, 300);
  };

  return (
    <AnimatePresence>
      {showDialogue && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm"
          onClick={context === 'intro' ? handleClose : undefined}
        >
          <motion.div
            initial={{ scale: 0.8, y: 50, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.8, y: 50, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            className="relative max-w-2xl w-full mx-4"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Character Card */}
            <div
              className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-6 border-2 shadow-2xl"
              style={{
                borderColor: character.color,
                boxShadow: `0 0 40px ${character.color}40, inset 0 0 20px ${character.color}10`,
              }}
            >
              {/* Character Header */}
              <div className="flex items-start gap-4 mb-4">
                {/* Avatar */}
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.2, type: 'spring' }}
                  className="w-20 h-20 rounded-full flex items-center justify-center text-5xl flex-shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${character.color}40, ${character.color}80)`,
                    boxShadow: `0 0 30px ${character.color}60`,
                  }}
                >
                  {character.avatar}
                </motion.div>

                {/* Character Info */}
                <div className="flex-1">
                  <motion.h3
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.3 }}
                    className="text-2xl font-bold mb-1"
                    style={{ color: character.color }}
                  >
                    {character.name}
                  </motion.h3>
                  <motion.p
                    initial={{ x: -20, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="text-slate-400 text-sm"
                  >
                    {character.title}
                  </motion.p>
                </div>

                {/* Close button (for non-intro) */}
                {context !== 'intro' && (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={handleClose}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="w-5 h-5" />
                  </Button>
                )}
              </div>

              {/* Dialogue Text */}
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="bg-slate-800/50 rounded-lg p-6 border"
                style={{ borderColor: `${character.color}30` }}
              >
                <p className="text-slate-200 text-lg leading-relaxed whitespace-pre-line">
                  {dialogue}
                </p>
              </motion.div>

              {/* Context Info (for intro) */}
              {context === 'intro' && story.context && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.7 }}
                  className="mt-4 p-4 bg-slate-800/30 rounded-lg border border-slate-700"
                >
                  <p className="text-slate-400 text-sm italic">
                    📖 {story.context}
                  </p>
                </motion.div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center justify-end gap-3 mt-6">
                {showSkip && context === 'intro' && (
                  <Button
                    variant="outline"
                    onClick={handleClose}
                    className="bg-slate-800/50 border-slate-600 text-slate-300"
                  >
                    Skip
                  </Button>
                )}
                <Button
                  onClick={handleClose}
                  className="text-white border-2"
                  style={{
                    background: `linear-gradient(135deg, ${character.color}80, ${character.color})`,
                    borderColor: character.color,
                    boxShadow: `0 0 20px ${character.color}60`,
                  }}
                >
                  {context === 'intro' ? 'Start Level' : 'Continue'}
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

