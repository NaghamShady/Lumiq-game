import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ChevronLeft, Sparkles } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';

interface OnboardingScreenProps {
  onComplete: () => void;
}

const ONBOARDING_STEPS = [
  {
    title: 'Welcome to LUMIQ!',
    description: 'Embark on an exciting journey to master the science of light through interactive puzzles and experiments.',
    visual: '🌟',
    color: '#00FFFF',
  },
  {
    title: 'Drag & Place Tools',
    description: 'Drag optical elements like mirrors, lenses, and prisms from the toolbar onto the canvas to guide light beams.',
    visual: '🪞',
    color: '#B26CFF',
  },
  {
    title: 'Predict → Simulate → Compare',
    description: 'Predict where the light will go, simulate the path, then compare your solution with the objective.',
    visual: '💡',
    color: '#46D6FF',
  },
  {
    title: 'Hit the Target!',
    description: 'Use physics principles to guide the light beam from the source to the target. Earn stars based on your performance!',
    visual: '🎯',
    color: '#FF66CC',
  },
];

export function OnboardingScreen({ onComplete }: OnboardingScreenProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const step = ONBOARDING_STEPS[currentStep];

  const handleNext = () => {
    if (currentStep < ONBOARDING_STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      onComplete();
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleSkip = () => {
    onComplete();
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#0B0C20] via-purple-950 to-blue-950 p-8 relative overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 opacity-20">
        {Array.from({ length: 20 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-2 h-2 bg-cyan-400 rounded-full"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
            }}
            animate={{
              y: [0, -30, 0],
              opacity: [0.2, 0.8, 0.2],
              scale: [1, 1.5, 1],
            }}
            transition={{
              duration: 3 + Math.random() * 2,
              repeat: Infinity,
              delay: Math.random() * 2,
            }}
          />
        ))}
      </div>

      <div className="max-w-2xl w-full relative z-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentStep}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="bg-slate-900/80 backdrop-blur-xl border-2 p-12 text-center" style={{ borderColor: `${step.color}50` }}>
              {/* Visual */}
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.2 }}
                className="text-8xl mb-8"
              >
                {step.visual}
              </motion.div>

              {/* Title */}
              <motion.h2
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-4xl mb-4"
                style={{ color: step.color }}
              >
                {step.title}
              </motion.h2>

              {/* Description */}
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.4 }}
                className="text-slate-300 text-lg mb-8 leading-relaxed"
              >
                {step.description}
              </motion.p>

              {/* Progress dots */}
              <div className="flex justify-center gap-2 mb-8">
                {ONBOARDING_STEPS.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentStep(idx)}
                    className="w-3 h-3 rounded-full transition-all"
                    style={{
                      backgroundColor: idx === currentStep ? step.color : '#475569',
                      boxShadow: idx === currentStep ? `0 0 10px ${step.color}` : 'none',
                    }}
                  />
                ))}
              </div>

              {/* Navigation */}
              <div className="flex justify-between items-center">
                <Button
                  onClick={handleSkip}
                  variant="ghost"
                  className="text-slate-400 hover:text-slate-200"
                >
                  Skip Tutorial
                </Button>

                <div className="flex gap-3">
                  {currentStep > 0 && (
                    <Button
                      onClick={handlePrev}
                      variant="outline"
                      className="bg-slate-800/50 border-slate-600"
                    >
                      <ChevronLeft className="mr-2 h-4 w-4" />
                      Previous
                    </Button>
                  )}

                  <Button
                    onClick={handleNext}
                    className="text-white border-2"
                    style={{
                      background: `linear-gradient(135deg, ${step.color}80, ${step.color})`,
                      borderColor: step.color,
                      boxShadow: `0 0 20px ${step.color}60`,
                    }}
                  >
                    {currentStep < ONBOARDING_STEPS.length - 1 ? (
                      <>
                        Next
                        <ChevronRight className="ml-2 h-4 w-4" />
                      </>
                    ) : (
                      <>
                        Start Playing
                        <Sparkles className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </Card>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
