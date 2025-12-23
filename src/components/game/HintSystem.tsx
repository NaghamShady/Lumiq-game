import React, { useState } from 'react';
import { Lightbulb, ChevronDown, ChevronUp, AlertCircle } from 'lucide-react';
import { Button } from '../ui/button';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { motion, AnimatePresence } from 'motion/react';
import { OpticalElement } from '../../utils/physics';

interface Hint {
  level: 1 | 2 | 3;
  title: string;
  description: string;
  cost: number;
}

interface HintSystemProps {
  levelId: number;
  hintsUsed: number;
  onUseHint: () => void;
  elements: OpticalElement[];
}

const levelHints: Record<number, Hint[]> = {
  1: [
    { level: 1, title: 'Basic Concept', description: 'Remember: The angle of incidence equals the angle of reflection!', cost: 5 },
    { level: 2, title: 'Element Placement', description: 'Try placing a mirror at a 45° angle between the source and target.', cost: 10 },
    { level: 3, title: 'Solution Guide', description: 'Position the mirror at coordinates (400, 200) with a 45° rotation.', cost: 20 },
  ],
  2: [
    { level: 1, title: 'Refraction Basics', description: 'Light bends when entering a different medium. The denser the medium, the more it bends.', cost: 5 },
    { level: 2, title: 'Lens Positioning', description: 'Place a convex lens to focus the light beam toward the target.', cost: 10 },
    { level: 3, title: 'Exact Setup', description: 'Use a lens at (350, 250) to refract the light beam perfectly.', cost: 20 },
  ],
  3: [
    { level: 1, title: 'Combination', description: 'This level requires using both mirrors and lenses together!', cost: 5 },
    { level: 2, title: 'Order Matters', description: 'First reflect with a mirror, then focus with a lens.', cost: 10 },
    { level: 3, title: 'Step-by-Step', description: 'Mirror at (300, 150, 45°), then lens at (450, 100).', cost: 20 },
  ],
};

export function HintSystem({ levelId, hintsUsed, onUseHint, elements }: HintSystemProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [revealedHints, setRevealedHints] = useState<Set<number>>(new Set());
  
  const hints = levelHints[levelId] || levelHints[1];
  const availablePoints = Math.max(0, 300 - hintsUsed * 10);

  const handleRevealHint = (hintLevel: number) => {
    const hintCost = hints[hintLevel - 1].cost;
    if (availablePoints >= hintCost && !revealedHints.has(hintLevel)) {
      setRevealedHints(new Set([...revealedHints, hintLevel]));
      onUseHint();
    }
  };

  return (
    <Card className="bg-slate-800/60 backdrop-blur-sm border-2 border-yellow-500/50 shadow-[0_0_20px_rgba(234,179,8,0.3)]">
      <div
        className="p-4 cursor-pointer flex items-center justify-between"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-yellow-500 to-orange-500 rounded-full flex items-center justify-center shadow-[0_0_15px_rgba(234,179,8,0.5)]">
            <Lightbulb className="w-5 h-5 text-white" />
          </div>
          <div>
            <h3 className="text-yellow-300">Hints Available</h3>
            <p className="text-slate-400">Click for help (costs points)</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Badge className="bg-yellow-600/80 border-yellow-400/50">
            💰 {availablePoints} points
          </Badge>
          <Badge variant="outline" className="border-orange-500 text-orange-300">
            Used: {hintsUsed}
          </Badge>
          {isExpanded ? (
            <ChevronUp className="w-5 h-5 text-yellow-300" />
          ) : (
            <ChevronDown className="w-5 h-5 text-yellow-300" />
          )}
        </div>
      </div>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden"
          >
            <div className="px-4 pb-4 space-y-3 border-t border-yellow-500/30 pt-4">
              {hints.map((hint, index) => {
                const isRevealed = revealedHints.has(hint.level);
                const canAfford = availablePoints >= hint.cost;
                
                return (
                  <Card
                    key={hint.level}
                    className={`p-4 ${
                      isRevealed
                        ? 'bg-yellow-900/30 border-yellow-500/50'
                        : canAfford
                        ? 'bg-slate-700/30 border-slate-600 hover:border-yellow-500/30'
                        : 'bg-slate-900/30 border-slate-700 opacity-50'
                    }`}
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant="outline"
                          className={`${
                            hint.level === 1
                              ? 'border-green-500 text-green-300'
                              : hint.level === 2
                              ? 'border-yellow-500 text-yellow-300'
                              : 'border-red-500 text-red-300'
                          }`}
                        >
                          Level {hint.level}
                        </Badge>
                        <span className="text-white">{hint.title}</span>
                      </div>
                      <Badge className="bg-yellow-600/60 border-yellow-500/50">
                        {hint.cost} pts
                      </Badge>
                    </div>

                    {isRevealed ? (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="text-yellow-200 bg-yellow-900/20 p-3 rounded-lg border border-yellow-500/30"
                      >
                        {hint.description}
                      </motion.div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-4 h-4 text-slate-400" />
                        <p className="text-slate-400">Click to reveal this hint</p>
                        <Button
                          size="sm"
                          onClick={() => handleRevealHint(hint.level)}
                          disabled={!canAfford}
                          className="ml-auto bg-gradient-to-r from-yellow-600 to-orange-600 hover:from-yellow-500 hover:to-orange-500 disabled:opacity-50 text-white border border-yellow-400/50"
                        >
                          Reveal
                        </Button>
                      </div>
                    )}
                  </Card>
                );
              })}

              <div className="bg-blue-900/20 border border-blue-500/30 rounded-lg p-3 mt-4">
                <p className="text-blue-300 text-sm">
                  💡 <span className="text-white">Pro Tip:</span> Try to solve without hints for maximum points! Each hint
                  reduces your final score.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
