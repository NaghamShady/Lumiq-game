import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play } from 'lucide-react';
import { Button } from '../ui/button';

interface MissionIntroProps {
  world: string;
  onStart: () => void;
}

const MISSION_DATA: Record<string, { title: string; intro: string; mission: string; hint: string; buttonText: string; icon: string }> = {
  'Mirror Lab': {
    title: 'Mirror Lab — Redirect the Signal',
    intro: 'A communication laser link in the research station has failed.\n\nThe signal must be redirected manually to reach the receiver, but the beam won\'t travel in a straight line on its own.',
    mission: 'Use mirrors to guide the laser beam toward the target.',
    hint: 'Light reflects with equal angles.\n→ Angle of incidence = Angle of reflection\n\nRotate your mirrors carefully to aim the beam precisely.',
    buttonText: 'Start Mission',
    icon: '⚡',
  },
  'Refraction Bay': {
    title: 'Refraction Bay — Bend the Path',
    intro: 'You\'ve been granted access to the Materials Lab.\n\nHere, light travels through different transparent materials — each bending the beam in its own way.',
    mission: 'Place lenses or transparent blocks to change the beam\'s direction and guide it to the target.',
    hint: 'Light slows down in denser materials, causing it to bend.\n\nThis bending is called refraction.',
    buttonText: 'Begin Experiment',
    icon: '🌊',
  },
  'Lens Factory': {
    title: 'Lens Factory — Find the Focus',
    intro: 'You are now controlling the optical assembly unit.\n\nDifferent lenses affect light differently: some converge light into a single point, others spread it apart.',
    mission: 'Choose the correct lens and position it precisely so the beam focuses at the target.',
    hint: 'Convex lenses converge light (real focus)\n\nConcave lenses diverge light (virtual focus)\n\nAdjust lens placement and distance to achieve the correct focus point.',
    buttonText: 'Start Focusing',
    icon: '🔍',
  },
  'Prism Garden': {
    title: 'Prism Garden — Split the Rainbow',
    intro: 'White light isn\'t just "white."\n\nIt\'s made of many colors, each with a different wavelength — and prisms can separate them.',
    mission: 'Use the prism to split the white beam and direct the correct color toward the target.',
    hint: 'Shorter wavelengths (violet/blue) bend more than longer ones (red).\n\nThis phenomenon is called dispersion.',
    buttonText: 'Create the Spectrum',
    icon: '🌈',
  },
};

export function MissionIntro({ world, onStart }: MissionIntroProps) {
  const mission = MISSION_DATA[world];
  
  if (!mission) {
    // If world not found, skip intro
    onStart();
    return null;
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
        className="fixed inset-0 z-50 flex items-center justify-center"
        style={{
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          backdropFilter: 'blur(6px)',
        }}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="relative w-full max-w-[550px] mx-4"
        >
          {/* Story Card */}
          <div
            className="bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 rounded-2xl p-8 md:p-10 border-2 shadow-2xl"
            style={{
              borderColor: 'rgba(148, 163, 184, 0.3)',
              boxShadow: '0 0 40px rgba(0, 0, 0, 0.5), 0 0 80px rgba(59, 130, 246, 0.1)',
            }}
          >
            {/* Icon */}
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="text-6xl md:text-7xl mb-6 text-center"
            >
              {mission.icon}
            </motion.div>

            {/* Title */}
            <motion.h2
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-2xl md:text-3xl font-bold text-center mb-6 text-white"
            >
              {mission.title}
            </motion.h2>

            {/* Intro */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="mb-6"
            >
              <p className="text-slate-200 text-base md:text-lg leading-relaxed whitespace-pre-line text-center">
                {mission.intro}
              </p>
            </motion.div>

            {/* Mission */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="mb-6"
            >
              <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
                <p className="text-blue-300 font-semibold text-sm mb-2">Mission:</p>
                <p className="text-slate-200 text-base leading-relaxed">
                  {mission.mission}
                </p>
              </div>
            </motion.div>

            {/* Key Hint */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="mb-8"
            >
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                <p className="text-amber-300 font-semibold text-sm mb-2">Key Hint:</p>
                <p className="text-slate-200 text-sm leading-relaxed whitespace-pre-line">
                  {mission.hint}
                </p>
              </div>
            </motion.div>

            {/* Start Mission Button */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="flex justify-center"
            >
              <Button
                onClick={onStart}
                className="px-8 py-6 text-lg font-semibold text-white border-2 transition-all"
                style={{
                  background: 'linear-gradient(135deg, #3b82f6, #2563eb)',
                  borderColor: '#60a5fa',
                  boxShadow: '0 0 20px rgba(59, 130, 246, 0.4)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 30px rgba(59, 130, 246, 0.7)';
                  e.currentTarget.style.transform = 'scale(1.05)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.boxShadow = '0 0 20px rgba(59, 130, 246, 0.4)';
                  e.currentTarget.style.transform = 'scale(1)';
                }}
              >
                <Play className="mr-2 h-5 w-5" />
                {mission.buttonText}
              </Button>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

