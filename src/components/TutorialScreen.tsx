import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, ChevronRight, ChevronLeft, Lightbulb } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { Slider } from './ui/slider';

interface TutorialScreenProps {
  onBack: () => void;
}

const CONCEPTS = [
  {
    id: 'reflection',
    title: 'Reflection',
    color: '#00FFFF',
    formula: 'θᵢ = θᵣ',
    formulaText: 'Angle of Incidence = Angle of Reflection',
    description: 'Light bounces off surfaces at the same angle it arrives. The angle of incidence (incoming) equals the angle of reflection (outgoing).',
    interactive: 'angle',
  },
  {
    id: 'refraction',
    title: 'Refraction',
    color: '#46D6FF',
    formula: 'n₁ sin θ₁ = n₂ sin θ₂',
    formulaText: "Snell's Law",
    description: 'Light bends when it enters a new material. The amount of bending depends on the refractive indices of both materials.',
    interactive: 'refractiveIndex',
  },
  {
    id: 'dispersion',
    title: 'Dispersion',
    color: '#FF66CC',
    formula: 'n(λ) = A + B/λ²',
    formulaText: 'Cauchy Equation',
    description: 'White light splits into a rainbow because different colors bend by different amounts when passing through materials like prisms.',
    interactive: 'wavelength',
  },
];

export function TutorialScreen({ onBack }: TutorialScreenProps) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [angle, setAngle] = useState(45);
  const [refractiveIndex, setRefractiveIndex] = useState(1.5);

  const concept = CONCEPTS[currentIndex];

  const nextConcept = () => {
    if (currentIndex < CONCEPTS.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const prevConcept = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const renderInteractive = () => {
    switch (concept.interactive) {
      case 'angle':
        return (
          <div className="space-y-6">
            {/* Mirror reflection visualization */}
            <div className="relative h-64 bg-slate-900/50 rounded-lg border-2" style={{ borderColor: concept.color }}>
              <svg className="w-full h-full">
                {/* Mirror */}
                <line
                  x1="50%"
                  y1="20%"
                  x2="50%"
                  y2="80%"
                  stroke={concept.color}
                  strokeWidth="4"
                />

                {/* Normal line */}
                <line
                  x1="50%"
                  y1="50%"
                  x2="50%"
                  y2="20%"
                  stroke="#475569"
                  strokeWidth="1"
                  strokeDasharray="4,4"
                />

                {/* Incident ray */}
                <motion.line
                  x1="20%"
                  y1="30%"
                  x2="50%"
                  y2="50%"
                  stroke="#fbbf24"
                  strokeWidth="3"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1, repeat: Infinity, repeatDelay: 1 }}
                />

                {/* Reflected ray */}
                <motion.line
                  x1="50%"
                  y1="50%"
                  x2={`${50 + (50 - 20)}%`}
                  y2="30%"
                  stroke={concept.color}
                  strokeWidth="3"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 1, delay: 1, repeat: Infinity, repeatDelay: 1 }}
                />

                {/* Angle arcs */}
                <path
                  d="M 48 40 A 30 30 0 0 1 52 40"
                  fill="none"
                  stroke="#fbbf24"
                  strokeWidth="2"
                />
                <text x="45%" y="35%" fill="#fbbf24" fontSize="12">θᵢ</text>

                <path
                  d="M 52 40 A 30 30 0 0 0 56 40"
                  fill="none"
                  stroke={concept.color}
                  strokeWidth="2"
                />
                <text x="55%" y="35%" fill={concept.color} fontSize="12">θᵣ</text>
              </svg>
            </div>

            {/* Angle control */}
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-slate-300">Angle</span>
                <span style={{ color: concept.color }}>{angle}°</span>
              </div>
              <Slider
                value={[angle]}
                onValueChange={([v]) => setAngle(v)}
                min={10}
                max={80}
                step={5}
                className="[&_[role=slider]]:border-2"
                style={{
                  ['--slider-thumb-bg' as any]: concept.color,
                }}
              />
            </div>
          </div>
        );

      case 'refractiveIndex':
        const angle1 = 45;
        const angle2 = Math.asin(Math.sin((angle1 * Math.PI) / 180) / refractiveIndex) * (180 / Math.PI);

        return (
          <div className="space-y-6">
            {/* Refraction visualization */}
            <div className="relative h-64 bg-slate-900/50 rounded-lg border-2" style={{ borderColor: concept.color }}>
              <svg className="w-full h-full">
                {/* Interface line */}
                <line
                  x1="0"
                  y1="50%"
                  x2="100%"
                  y2="50%"
                  stroke={concept.color}
                  strokeWidth="3"
                />

                {/* Material labels */}
                <text x="10%" y="30%" fill="#94A3B8" fontSize="14">Air (n=1.0)</text>
                <text x="10%" y="70%" fill="#94A3B8" fontSize="14">Glass (n={refractiveIndex.toFixed(1)})</text>

                {/* Incident ray */}
                <motion.line
                  x1="20%"
                  y1="10%"
                  x2="50%"
                  y2="50%"
                  stroke="#fbbf24"
                  strokeWidth="3"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.8 }}
                />

                {/* Refracted ray */}
                <motion.line
                  x1="50%"
                  y1="50%"
                  x2={`${50 + 30 * Math.sin((angle2 * Math.PI) / 180)}%`}
                  y2={`${50 + 40}%`}
                  stroke={concept.color}
                  strokeWidth="3"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.8, delay: 0.8 }}
                />
              </svg>
            </div>

            {/* Refractive index control */}
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-slate-300">Refractive Index</span>
                <span style={{ color: concept.color }}>{refractiveIndex.toFixed(2)}</span>
              </div>
              <Slider
                value={[refractiveIndex]}
                onValueChange={([v]) => setRefractiveIndex(v)}
                min={1.0}
                max={2.5}
                step={0.1}
              />
              <div className="flex justify-between mt-2 text-xs text-slate-400">
                <span>Water (1.33)</span>
                <span>Glass (1.5)</span>
                <span>Diamond (2.42)</span>
              </div>
            </div>
          </div>
        );

      case 'wavelength':
        return (
          <div className="space-y-6">
            {/* Dispersion visualization */}
            <div className="relative h-64 bg-slate-900/50 rounded-lg border-2" style={{ borderColor: concept.color }}>
              <svg className="w-full h-full">
                {/* Prism */}
                <polygon
                  points="50%,30% 60%,70% 40%,70%"
                  fill="none"
                  stroke={concept.color}
                  strokeWidth="3"
                />

                {/* White light in */}
                <motion.line
                  x1="10%"
                  y1="50%"
                  x2="45%"
                  y2="50%"
                  stroke="white"
                  strokeWidth="4"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.8 }}
                />

                {/* Rainbow out */}
                {['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6'].map((color, i) => (
                  <motion.line
                    key={color}
                    x1="55%"
                    y1="55%"
                    x2="85%"
                    y2={`${45 + i * 4}%`}
                    stroke={color}
                    strokeWidth="3"
                    initial={{ pathLength: 0 }}
                    animate={{ pathLength: 1 }}
                    transition={{ duration: 0.8, delay: 0.8 + i * 0.1 }}
                  />
                ))}

                {/* Labels */}
                <text x="88%" y="44%" fill="#ef4444" fontSize="10">Red</text>
                <text x="88%" y="68%" fill="#8b5cf6" fontSize="10">Violet</text>
              </svg>
            </div>

            <p className="text-slate-300 text-center">
              White light contains all colors of the rainbow. A prism separates them because each color bends by a different amount.
            </p>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B0C20] via-purple-950 to-blue-950 p-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Button
            onClick={onBack}
            variant="outline"
            className="bg-slate-800/50 border-cyan-500/50 hover:bg-cyan-900/30 text-cyan-300"
          >
            <ArrowLeft className="mr-2 h-5 w-5" />
            Back
          </Button>

          <h2 className="text-4xl text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-purple-400">
            Learn the Science
          </h2>

          <div className="w-24" />
        </div>

        {/* Progress dots */}
        <div className="flex justify-center gap-3 mb-8">
          {CONCEPTS.map((c, idx) => (
            <button
              key={c.id}
              onClick={() => setCurrentIndex(idx)}
              className="w-3 h-3 rounded-full transition-all"
              style={{
                backgroundColor: idx === currentIndex ? c.color : '#475569',
                boxShadow: idx === currentIndex ? `0 0 10px ${c.color}` : 'none',
              }}
            />
          ))}
        </div>

        {/* Main content */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <Card className="bg-slate-900/50 backdrop-blur-sm border-2 p-8" style={{ borderColor: `${concept.color}50` }}>
              {/* Title */}
              <div className="flex items-center gap-4 mb-6">
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center"
                  style={{
                    background: `linear-gradient(135deg, ${concept.color}40, ${concept.color}80)`,
                    boxShadow: `0 0 20px ${concept.color}60`,
                  }}
                >
                  <Lightbulb className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h3 className="text-3xl text-white mb-1">{concept.title}</h3>
                  <Badge style={{ backgroundColor: `${concept.color}30`, color: concept.color }}>
                    {concept.formulaText}
                  </Badge>
                </div>
              </div>

              {/* Formula */}
              <div className="bg-slate-800/50 rounded-lg p-4 mb-6 border" style={{ borderColor: `${concept.color}30` }}>
                <p className="text-center text-2xl" style={{ color: concept.color }}>
                  {concept.formula}
                </p>
              </div>

              {/* Description */}
              <p className="text-slate-300 mb-8 text-lg leading-relaxed">{concept.description}</p>

              {/* Interactive visualization */}
              {renderInteractive()}
            </Card>
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex justify-between items-center mt-8">
          <Button
            onClick={prevConcept}
            disabled={currentIndex === 0}
            variant="outline"
            className="bg-slate-800/50 border-cyan-500/50 hover:bg-cyan-900/30 text-cyan-300"
            style={{ opacity: currentIndex === 0 ? 0.3 : 1 }}
          >
            <ChevronLeft className="mr-2 h-5 w-5" />
            Previous
          </Button>

          <span className="text-slate-400">
            {currentIndex + 1} / {CONCEPTS.length}
          </span>

          <Button
            onClick={nextConcept}
            disabled={currentIndex === CONCEPTS.length - 1}
            className="bg-gradient-to-r text-white"
            style={{
              background: currentIndex < CONCEPTS.length - 1
                ? `linear-gradient(135deg, ${concept.color}60, ${concept.color})`
                : undefined,
              opacity: currentIndex === CONCEPTS.length - 1 ? 0.3 : 1,
            }}
          >
            Next
            <ChevronRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
