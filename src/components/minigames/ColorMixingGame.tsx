import React, { useState, useEffect } from 'react';
import { Palette, CheckCircle2 } from 'lucide-react';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { motion, AnimatePresence } from 'motion/react';

interface ColorMixingGameProps {
  onComplete: (score: number) => void;
  onSkip: () => void;
}

const colorChallenges = [
  { name: 'Orange', colors: ['Red', 'Yellow'], hex: '#ff9500' },
  { name: 'Green', colors: ['Blue', 'Yellow'], hex: '#00ff00' },
  { name: 'Purple', colors: ['Red', 'Blue'], hex: '#9500ff' },
  { name: 'Cyan', colors: ['Blue', 'Green'], hex: '#00ffff' },
  { name: 'Magenta', colors: ['Red', 'Blue'], hex: '#ff00ff' },
];

const availableColors = [
  { name: 'Red', hex: '#ff0000' },
  { name: 'Yellow', hex: '#ffff00' },
  { name: 'Blue', hex: '#0000ff' },
  { name: 'Green', hex: '#00ff00' },
];

export function ColorMixingGame({ onComplete, onSkip }: ColorMixingGameProps) {
  const [currentChallenge, setCurrentChallenge] = useState(colorChallenges[0]);
  const [selectedColors, setSelectedColors] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [round, setRound] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(45);
  const [showSuccess, setShowSuccess] = useState(false);

  useEffect(() => {
    if (round < colorChallenges.length) {
      setCurrentChallenge(colorChallenges[round]);
      setSelectedColors([]);
    } else {
      onComplete(score);
    }
  }, [round, score, onComplete]);

  useEffect(() => {
    if (timeRemaining <= 0) {
      onComplete(score);
      return;
    }

    const timer = setInterval(() => {
      setTimeRemaining((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timeRemaining, score, onComplete]);

  const toggleColor = (colorName: string) => {
    if (selectedColors.includes(colorName)) {
      setSelectedColors(selectedColors.filter((c) => c !== colorName));
    } else if (selectedColors.length < 2) {
      setSelectedColors([...selectedColors, colorName]);
    }
  };

  const checkAnswer = () => {
    const isCorrect =
      selectedColors.length === currentChallenge.colors.length &&
      currentChallenge.colors.every((c) => selectedColors.includes(c));

    if (isCorrect) {
      setScore((prev) => prev + 150);
      setShowSuccess(true);
      setTimeout(() => {
        setShowSuccess(false);
        setRound((prev) => prev + 1);
      }, 1500);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-gradient-to-br from-slate-900 via-pink-900 to-purple-900">
      <Card className="max-w-2xl w-full bg-slate-800/60 backdrop-blur-sm border-2 border-pink-500/50 shadow-[0_0_30px_rgba(236,72,153,0.4)] p-8">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Palette className="w-10 h-10 text-pink-400" />
            <h2 className="text-transparent bg-clip-text bg-gradient-to-r from-pink-300 to-purple-400">
              Color Mixing Challenge
            </h2>
          </div>
          <p className="text-slate-300">Mix the right colors to create the target!</p>
        </div>

        <div className="flex items-center justify-between mb-8">
          <Badge className="bg-pink-600/80 border-pink-400/50">
            Round {round + 1} / {colorChallenges.length}
          </Badge>
          <Badge className="bg-yellow-600/80 border-yellow-400/50">
            Score: {score}
          </Badge>
          <Badge className="bg-red-600/80 border-red-400/50">
            Time: {timeRemaining}s
          </Badge>
        </div>

        {/* Target color */}
        <div className="text-center mb-8">
          <p className="text-purple-300 mb-4">Create this color:</p>
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="w-48 h-48 mx-auto rounded-2xl shadow-[0_0_40px_rgba(236,72,153,0.6)] border-4 border-white/20"
            style={{ backgroundColor: currentChallenge.hex }}
          />
          <p className="text-white mt-4 text-2xl">{currentChallenge.name}</p>
        </div>

        {/* Color selection */}
        <div className="mb-8">
          <p className="text-cyan-300 mb-4 text-center">
            Select 2 colors to mix (Selected: {selectedColors.length}/2)
          </p>
          <div className="grid grid-cols-4 gap-4">
            {availableColors.map((color) => {
              const isSelected = selectedColors.includes(color.name);
              return (
                <motion.button
                  key={color.name}
                  onClick={() => toggleColor(color.name)}
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className={`relative h-24 rounded-xl border-4 transition-all ${
                    isSelected
                      ? 'border-white shadow-[0_0_25px_rgba(255,255,255,0.8)] scale-105'
                      : 'border-slate-600 hover:border-white/50'
                  }`}
                  style={{ backgroundColor: color.hex }}
                >
                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute inset-0 flex items-center justify-center"
                    >
                      <CheckCircle2 className="w-10 h-10 text-white drop-shadow-[0_0_10px_rgba(0,0,0,0.8)]" />
                    </motion.div>
                  )}
                  <p className="absolute bottom-2 left-0 right-0 text-white text-sm drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                    {color.name}
                  </p>
                </motion.button>
              );
            })}
          </div>
        </div>

        {/* Preview mixed color */}
        {selectedColors.length === 2 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 text-center"
          >
            <p className="text-slate-300 mb-3">Your mix:</p>
            <div className="flex items-center justify-center gap-3">
              <div className="text-white">{selectedColors[0]}</div>
              <span className="text-pink-300">+</span>
              <div className="text-white">{selectedColors[1]}</div>
            </div>
          </motion.div>
        )}

        {/* Success animation */}
        <AnimatePresence>
          {showSuccess && (
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              className="flex items-center justify-center gap-2 mb-6 p-4 rounded-lg bg-green-900/30 border-2 border-green-500/50"
            >
              <CheckCircle2 className="w-6 h-6 text-green-400" />
              <span className="text-green-300">Perfect! +150 points</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Actions */}
        <div className="flex gap-4">
          <Button
            onClick={checkAnswer}
            disabled={selectedColors.length !== 2}
            className="flex-1 bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 shadow-[0_0_20px_rgba(236,72,153,0.5)] text-white disabled:opacity-50"
          >
            Mix Colors
          </Button>
          <Button
            onClick={onSkip}
            variant="outline"
            className="border-slate-600 text-slate-300 hover:bg-slate-700"
          >
            Skip
          </Button>
        </div>

        <div className="mt-6 bg-purple-900/20 border border-purple-500/30 rounded-lg p-4">
          <p className="text-purple-300 text-sm">
            🌈 <span className="text-white">Physics Fact:</span> White light contains all colors! Prisms separate light
            because different wavelengths refract at different angles.
          </p>
        </div>
      </Card>
    </div>
  );
}
