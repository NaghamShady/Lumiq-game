import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronRight, ChevronLeft } from 'lucide-react';
import { Button } from './ui/button';

export default function BeamPhysicsMockup() {
  const [step, setStep] = useState(0);

  const scenarios = [
    {
      title: "Step 1: Understanding the Setup",
      description: "The yellow circle on the left is your LIGHT SOURCE. The green target on the right is your GOAL. The beam travels horizontally (straight right).",
      lightSource: { x: 100, y: 300 },
      target: { x: 700, y: 100 },
      mirrors: [],
      showInitialBeam: true,
      showReflectedBeam: false,
    },
    {
      title: "Step 2: The Problem",
      description: "The target is ABOVE the beam path! The yellow beam goes straight and misses the target completely. You need to redirect it!",
      lightSource: { x: 100, y: 300 },
      target: { x: 700, y: 100 },
      mirrors: [],
      showInitialBeam: true,
      showReflectedBeam: false,
      showMissIndicator: true,
    },
    {
      title: "Step 3: Wrong Mirror Placement",
      description: "Mirror is too HIGH (Y=200). The beam travels at Y=300, so it passes UNDER the mirror without touching it. No reflection happens!",
      lightSource: { x: 100, y: 300 },
      target: { x: 700, y: 100 },
      mirrors: [{ x: 400, y: 200, angle: 45 }],
      showInitialBeam: true,
      showReflectedBeam: false,
      showMissIndicator: true,
      highlightMirror: true,
    },
    {
      title: "Step 4: Correct Height, Wrong Angle",
      description: "Mirror is at the correct height (Y=300) and intersects the beam, but the angle is wrong (0°). The beam bounces horizontally and still misses!",
      lightSource: { x: 100, y: 300 },
      target: { x: 700, y: 100 },
      mirrors: [{ x: 400, y: 300, angle: 0 }],
      showInitialBeam: true,
      showReflectedBeam: true,
      beamPath: [
        { start: { x: 100, y: 300 }, end: { x: 400, y: 300 }, color: '#fbbf24' },
        { start: { x: 400, y: 300 }, end: { x: 800, y: 300 }, color: '#06b6d4' }
      ],
      showMissIndicator: true,
    },
    {
      title: "Step 5: Perfect Solution! ✓",
      description: "Mirror at Y=300 (same as beam) with 45° angle. The yellow beam hits the mirror and reflects upward (cyan). The reflected beam hits the green target! 🎯",
      lightSource: { x: 100, y: 300 },
      target: { x: 700, y: 100 },
      mirrors: [{ x: 400, y: 300, angle: 45 }],
      showInitialBeam: true,
      showReflectedBeam: true,
      beamPath: [
        { start: { x: 100, y: 300 }, end: { x: 400, y: 300 }, color: '#fbbf24' },
        { start: { x: 400, y: 300 }, end: { x: 700, y: 100 }, color: '#06b6d4' }
      ],
      targetHit: true,
    }
  ];

  const currentScenario = scenarios[step];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex flex-col items-center justify-center p-8">
      <div className="max-w-6xl w-full">
        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <h1 className="text-5xl mb-4 bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
            🔦 How the Beam Works
          </h1>
          <p className="text-xl text-slate-300">
            Interactive Tutorial - Step {step + 1} of {scenarios.length}
          </p>
        </motion.div>

        {/* Info Panel */}
        <motion.div
          key={step}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-slate-800/50 backdrop-blur border border-purple-500/30 rounded-2xl p-6 mb-8"
        >
          <h2 className="text-2xl mb-2 text-cyan-300">{currentScenario.title}</h2>
          <p className="text-lg text-slate-300">{currentScenario.description}</p>
        </motion.div>

        {/* Simulation Canvas */}
        <div className="relative bg-slate-950/80 rounded-3xl border-4 border-purple-500/50 overflow-hidden shadow-2xl mb-8"
          style={{ width: '800px', height: '600px', margin: '0 auto' }}
        >
          {/* Grid background */}
          <div className="absolute inset-0 opacity-10">
            <svg width="800" height="600">
              <defs>
                <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                  <path d="M 40 0 L 0 0 0 40" fill="none" stroke="cyan" strokeWidth="1"/>
                </pattern>
              </defs>
              <rect width="800" height="600" fill="url(#grid)" />
            </svg>
          </div>

          {/* Y-axis reference line for beam height */}
          <div className="absolute left-0 right-0 border-t border-yellow-500/20 border-dashed"
            style={{ top: currentScenario.lightSource.y }}
          />
          <div className="absolute left-4 text-xs text-yellow-400/60"
            style={{ top: currentScenario.lightSource.y - 20 }}
          >
            Y = {currentScenario.lightSource.y} (beam height)
          </div>

          {/* Initial beam guide (before simulation) */}
          {currentScenario.showInitialBeam && !currentScenario.beamPath && (
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1, delay: 0.3 }}
              className="absolute pointer-events-none"
              style={{
                left: currentScenario.lightSource.x,
                top: currentScenario.lightSource.y - 2,
                width: 700,
                height: 4,
                background: 'linear-gradient(90deg, #fbbf24, #fbbf24 80%, transparent)',
                boxShadow: '0 0 20px #fbbf24, 0 0 40px #fbbf24',
              }}
            />
          )}

          {/* Simulated beam path */}
          {currentScenario.beamPath && (
            <svg className="absolute inset-0 pointer-events-none" style={{ zIndex: 5 }}>
              {currentScenario.beamPath.map((segment, idx) => (
                <motion.g key={idx}>
                  {/* Glow */}
                  <motion.line
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, delay: idx * 0.4 }}
                    x1={segment.start.x}
                    y1={segment.start.y}
                    x2={segment.end.x}
                    y2={segment.end.y}
                    stroke={segment.color}
                    strokeWidth="12"
                    opacity="0.3"
                    strokeLinecap="round"
                    filter="blur(4px)"
                  />
                  {/* Main beam */}
                  <motion.line
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, delay: idx * 0.4 }}
                    x1={segment.start.x}
                    y1={segment.start.y}
                    x2={segment.end.x}
                    y2={segment.end.y}
                    stroke={segment.color}
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </motion.g>
              ))}
            </svg>
          )}

          {/* Light Source (Yellow) */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="absolute z-10"
            style={{ 
              left: currentScenario.lightSource.x - 20, 
              top: currentScenario.lightSource.y - 20 
            }}
          >
            <div className="relative w-10 h-10">
              <div className="absolute inset-0 bg-yellow-400 rounded-full shadow-[0_0_30px_rgba(250,204,21,0.9)]" />
              <motion.div
                animate={{
                  scale: [1, 1.5, 1],
                  opacity: [0.5, 0, 0.5],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }}
                className="absolute inset-0 bg-yellow-300 rounded-full"
              />
            </div>
            <div className="absolute -left-2 -top-10 text-xs text-yellow-300 whitespace-nowrap">
              🟡 Light Source
            </div>
          </motion.div>

          {/* Target (Green) */}
          <motion.div
            initial={{ scale: 0 }}
            animate={{ 
              scale: currentScenario.targetHit ? [1, 1.3, 1] : 1,
            }}
            transition={{
              scale: { duration: 0.5, repeat: currentScenario.targetHit ? Infinity : 0 },
            }}
            className="absolute z-10"
            style={{ 
              left: currentScenario.target.x - 24, 
              top: currentScenario.target.y - 24 
            }}
          >
            <div className={`w-12 h-12 rounded-full border-4 border-dashed flex items-center justify-center transition-all ${
              currentScenario.targetHit ? 'border-green-400 bg-green-400/20' : 'border-green-400/60'
            }`}
            style={{
              boxShadow: currentScenario.targetHit 
                ? '0 0 40px rgba(74,222,128,0.9)' 
                : '0 0 20px rgba(74,222,128,0.4)',
            }}>
              <div className={`w-6 h-6 rounded-full transition-all ${
                currentScenario.targetHit ? 'bg-green-300' : 'bg-green-400'
              }`}
              style={{
                boxShadow: currentScenario.targetHit 
                  ? '0 0 25px rgba(74,222,128,1)' 
                  : '0 0 15px rgba(74,222,128,0.6)',
              }} />
            </div>
            <div className="absolute -right-2 -top-10 text-xs text-green-300 whitespace-nowrap">
              🟢 Target (Goal)
            </div>
          </motion.div>

          {/* Mirrors */}
          {currentScenario.mirrors.map((mirror, idx) => (
            <motion.div
              key={idx}
              initial={{ scale: 0, rotate: 0 }}
              animate={{ 
                scale: 1, 
                rotate: mirror.angle,
                y: currentScenario.highlightMirror ? [0, -10, 0] : 0,
              }}
              transition={{
                y: { duration: 1, repeat: currentScenario.highlightMirror ? Infinity : 0 }
              }}
              className="absolute z-20"
              style={{ 
                left: mirror.x - 56, 
                top: mirror.y - 8,
              }}
            >
              <div className={`relative w-28 h-4 rounded-full ${
                currentScenario.highlightMirror 
                  ? 'bg-gradient-to-r from-red-500 via-orange-400 to-red-500' 
                  : 'bg-gradient-to-r from-cyan-400 via-blue-300 to-cyan-400'
              } shadow-lg`}
              style={{
                boxShadow: currentScenario.highlightMirror
                  ? '0 0 30px rgba(239, 68, 68, 0.8), 0 4px 15px rgba(0,0,0,0.5)'
                  : '0 0 20px rgba(34, 211, 238, 0.6), 0 4px 15px rgba(0,0,0,0.5)',
              }}>
                <div className="absolute inset-0 bg-gradient-to-b from-white/40 to-transparent rounded-full" />
              </div>
              <div className={`absolute -top-8 left-1/2 -translate-x-1/2 text-xs whitespace-nowrap ${
                currentScenario.highlightMirror ? 'text-red-400' : 'text-cyan-300'
              }`}>
                {currentScenario.highlightMirror ? '❌ Wrong Position!' : '🪞 Mirror'} ({mirror.angle}°)
              </div>
              <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 text-[10px] text-slate-400 whitespace-nowrap">
                Y={mirror.y}
              </div>
            </motion.div>
          ))}

          {/* Miss indicator */}
          {currentScenario.showMissIndicator && !currentScenario.targetHit && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-500/20 border border-red-500 rounded-lg px-4 py-2 text-red-300 z-30"
            >
              ❌ Target Missed!
            </motion.div>
          )}

          {/* Success indicator */}
          {currentScenario.targetHit && (
            <motion.div
              initial={{ scale: 0, rotate: -180 }}
              animate={{ scale: 1, rotate: 0 }}
              className="absolute top-4 left-1/2 -translate-x-1/2 bg-green-500/20 border border-green-500 rounded-lg px-6 py-3 text-green-300 z-30 text-xl"
            >
              ✨ Perfect! Target Hit! 🎯
            </motion.div>
          )}

          {/* Color Legend */}
          <div className="absolute bottom-4 left-4 bg-slate-900/80 backdrop-blur border border-slate-700 rounded-lg p-3 text-xs z-30">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-yellow-400 shadow-[0_0_10px_rgba(250,204,21,0.8)]" />
                <span className="text-yellow-300">Yellow = Initial Beam</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)]" />
                <span className="text-cyan-300">Cyan = Reflected Beam</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full bg-green-400 shadow-[0_0_10px_rgba(74,222,128,0.8)]" />
                <span className="text-green-300">Green = Target (Goal)</span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between max-w-2xl mx-auto">
          <Button
            onClick={() => setStep(Math.max(0, step - 1))}
            disabled={step === 0}
            variant="outline"
            size="lg"
            className="bg-slate-800 border-purple-500/50"
          >
            <ChevronLeft className="mr-2" />
            Previous
          </Button>

          <div className="flex gap-2">
            {scenarios.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setStep(idx)}
                className={`w-3 h-3 rounded-full transition-all ${
                  idx === step 
                    ? 'bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.8)] scale-125' 
                    : 'bg-slate-600 hover:bg-slate-500'
                }`}
              />
            ))}
          </div>

          <Button
            onClick={() => setStep(Math.min(scenarios.length - 1, step + 1))}
            disabled={step === scenarios.length - 1}
            variant="outline"
            size="lg"
            className="bg-slate-800 border-purple-500/50"
          >
            Next
            <ChevronRight className="ml-2" />
          </Button>
        </div>

        {/* Quick Reference */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="mt-8 bg-gradient-to-r from-purple-900/30 to-cyan-900/30 border border-purple-500/30 rounded-xl p-6 max-w-3xl mx-auto"
        >
          <h3 className="text-xl mb-3 text-cyan-300">💡 Key Concepts:</h3>
          <ul className="space-y-2 text-slate-300">
            <li>• The beam always starts traveling <strong className="text-yellow-300">horizontally to the right</strong></li>
            <li>• Mirror must be at the <strong className="text-cyan-300">same Y-coordinate</strong> as the beam to intersect it</li>
            <li>• Angle of incidence = Angle of reflection (45° mirror → 90° turn)</li>
            <li>• Yellow beam becomes <strong className="text-cyan-300">cyan</strong> after reflecting</li>
            <li>• Target glows <strong className="text-green-300">green</strong> when hit successfully! 🎯</li>
          </ul>
        </motion.div>
      </div>
    </div>
  );
}
