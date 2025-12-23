import React, { useState } from 'react';
import { ArrowLeft, Star, Lock, CheckCircle2, Target, Zap, Sparkles } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';
import { motion, AnimatePresence } from 'motion/react';
import { LEVEL_THEMES, LevelTheme, getCategoryIcon } from '../utils/levelThemes';

interface LevelSelectionImprovedProps {
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

export function LevelSelectionImproved({ onSelectLevel, onBack }: LevelSelectionImprovedProps) {
  const [selectedLevel, setSelectedLevel] = useState<number | null>(null);
  const [hoveredLevel, setHoveredLevel] = useState<number | null>(null);

  const selected = LEVEL_THEMES.find((l) => l.id === selectedLevel);

  return (
    <div className="min-h-screen p-4 md:p-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <Button
            onClick={onBack}
            variant="outline"
            className="bg-slate-800/50 border-cyan-500/50 hover:bg-cyan-900/30 text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.3)]"
          >
            <ArrowLeft className="mr-2 h-5 w-5" />
            Back to Menu
          </Button>

          <h2 className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 to-purple-400 drop-shadow-[0_0_20px_rgba(147,51,234,0.6)]">
            Select Your Level
          </h2>

          <div className="w-32" />
        </div>

        {/* Level Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
          {LEVEL_THEMES.map((level, idx) => {
            const Icon = level.icon;
            
            return (
              <motion.div
                key={level.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
              >
                <Card
                  className={`relative overflow-hidden cursor-pointer transition-all duration-300 ${
                    level.unlocked
                      ? 'hover:scale-105 hover:shadow-2xl'
                      : 'opacity-60'
                  } ${
                    selectedLevel === level.id
                      ? 'ring-4 ring-yellow-400 scale-105'
                      : ''
                  }`}
                  onClick={() => level.unlocked && setSelectedLevel(level.id)}
                  onMouseEnter={() => setHoveredLevel(level.id)}
                  onMouseLeave={() => setHoveredLevel(null)}
                  style={{
                    background: level.unlocked
                      ? `linear-gradient(135deg, ${level.backgroundColor})`
                      : 'linear-gradient(135deg, rgb(30, 41, 59), rgb(51, 65, 85))',
                    boxShadow: level.unlocked
                      ? `0 0 30px ${level.glowColor}`
                      : 'none',
                  }}
                >
                  {/* Background Animation */}
                  {level.unlocked && (
                    <div className="absolute inset-0 opacity-20 pointer-events-none">
                      {level.category === 'reflection' && (
                        <motion.div
                          className="absolute inset-0"
                          style={{
                            background: `radial-gradient(circle at 50% 50%, ${level.accentColor}, transparent)`,
                          }}
                          animate={{
                            scale: [1, 1.2, 1],
                            opacity: [0.1, 0.3, 0.1],
                          }}
                          transition={{
                            duration: 3,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                        />
                      )}
                      
                      {level.category === 'refraction' && (
                        <>
                          {Array.from({ length: 3 }, (_, i) => (
                            <motion.div
                              key={i}
                              className="absolute w-1 h-full"
                              style={{
                                background: `linear-gradient(to bottom, transparent, ${level.accentColor}, transparent)`,
                                left: `${25 + i * 25}%`,
                              }}
                              animate={{
                                opacity: [0.2, 0.5, 0.2],
                                scaleY: [0.8, 1, 0.8],
                              }}
                              transition={{
                                duration: 2,
                                repeat: Infinity,
                                delay: i * 0.3,
                              }}
                            />
                          ))}
                        </>
                      )}
                      
                      {level.category === 'dispersion' && (
                        <motion.div
                          className="absolute inset-0"
                          style={{
                            background: 'linear-gradient(90deg, #ef4444, #f97316, #eab308, #22c55e, #3b82f6, #8b5cf6)',
                            opacity: 0.2,
                          }}
                          animate={{
                            backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                          }}
                          transition={{
                            duration: 5,
                            repeat: Infinity,
                          }}
                        />
                      )}
                      
                      {level.category === 'color' && (
                        <>
                          {['red', 'green', 'blue'].map((color, i) => (
                            <motion.div
                              key={color}
                              className="absolute w-20 h-20 rounded-full blur-xl"
                              style={{
                                background: color,
                                left: `${20 + i * 30}%`,
                                top: '50%',
                              }}
                              animate={{
                                y: ['-50%', '-70%', '-50%'],
                                opacity: [0.3, 0.6, 0.3],
                              }}
                              transition={{
                                duration: 2,
                                repeat: Infinity,
                                delay: i * 0.5,
                              }}
                            />
                          ))}
                        </>
                      )}
                    </div>
                  )}

                  {/* Lock Overlay */}
                  {!level.unlocked && (
                    <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm flex items-center justify-center z-10">
                      <Lock className="w-12 h-12 text-slate-500" />
                    </div>
                  )}

                  <div className="relative z-10 p-6">
                    {/* Icon */}
                    <div className="mb-4 flex items-center justify-between">
                      <motion.div
                        className="w-14 h-14 rounded-full flex items-center justify-center"
                        style={{
                          background: `linear-gradient(135deg, ${level.colorGradient})`,
                          boxShadow: level.unlocked ? `0 0 20px ${level.glowColor}` : 'none',
                        }}
                        whileHover={level.unlocked ? { rotate: 360 } : {}}
                        transition={{ duration: 0.6 }}
                      >
                        <Icon className="w-7 h-7 text-white" />
                      </motion.div>

                      {/* Stars */}
                      {level.unlocked && (
                        <div className="flex gap-1">
                          {[1, 2, 3].map((star) => (
                            <Star
                              key={star}
                              className={`w-4 h-4 ${
                                star <= level.stars
                                  ? 'text-yellow-400 fill-yellow-400'
                                  : 'text-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Level Info */}
                    <h3 className="text-white mb-1">{level.name}</h3>
                    <p className="text-slate-300 text-sm mb-3">{level.world}</p>

                    {/* Caption */}
                    <p className="text-slate-400 text-xs mb-4 italic">{level.caption}</p>

                    {/* Badges */}
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge
                        className="text-xs"
                        style={{
                          backgroundColor: level.unlocked ? `${level.accentColor}20` : '#1e293b',
                          color: level.unlocked ? level.accentColor : '#94a3b8',
                          borderColor: level.unlocked ? `${level.accentColor}50` : '#475569',
                        }}
                      >
                        {level.difficulty}
                      </Badge>
                      
                      <Badge
                        className="text-xs capitalize"
                        style={{
                          backgroundColor: level.unlocked ? `${level.accentColor}15` : '#1e293b',
                          color: level.unlocked ? '#e2e8f0' : '#94a3b8',
                          borderColor: level.unlocked ? `${level.accentColor}30` : '#475569',
                        }}
                      >
                        {level.category}
                      </Badge>

                      {level.stars > 0 && (
                        <div className="ml-auto">
                          <CheckCircle2 className="w-5 h-5 text-green-400" />
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              </motion.div>
            );
          })}
        </div>

        {/* Selected Level Details */}
        <AnimatePresence mode="wait">
          {selected && (
            <motion.div
              key={selected.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
            >
              <Card
                className="backdrop-blur-sm border-2 shadow-2xl p-6 md:p-8"
                style={{
                  background: `linear-gradient(135deg, ${selected.backgroundColor})`,
                  borderColor: `${selected.accentColor}50`,
                  boxShadow: `0 0 40px ${selected.glowColor}`,
                }}
              >
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div
                        className="w-16 h-16 rounded-full flex items-center justify-center"
                        style={{
                          background: `linear-gradient(135deg, ${selected.colorGradient})`,
                          boxShadow: `0 0 25px ${selected.glowColor}`,
                        }}
                      >
                        <selected.icon className="w-8 h-8 text-white" />
                      </div>
                      <div>
                        <h3 className="text-white mb-1">{selected.name}</h3>
                        <p className="text-slate-200">{selected.world}</p>
                      </div>
                    </div>

                    <div className="space-y-4 mb-6">
                      {/* Difficulty & Stars */}
                      <div className="flex items-center gap-3">
                        <Badge
                          className="text-sm px-3 py-1"
                          style={{
                            backgroundColor: `${selected.accentColor}30`,
                            color: selected.accentColor,
                            borderColor: `${selected.accentColor}60`,
                          }}
                        >
                          {selected.difficulty}
                        </Badge>
                        <div className="flex gap-1">
                          {[1, 2, 3].map((star) => (
                            <Star
                              key={star}
                              className={`w-5 h-5 ${
                                star <= selected.stars
                                  ? 'text-yellow-400 fill-yellow-400'
                                  : 'text-slate-400'
                              }`}
                            />
                          ))}
                        </div>
                      </div>

                      {/* Learning Focus */}
                      <div className="bg-slate-900/50 rounded-lg p-4 border" style={{ borderColor: `${selected.accentColor}30` }}>
                        <h4 className="text-white mb-2 flex items-center gap-2">
                          <Sparkles className="w-4 h-4" style={{ color: selected.accentColor }} />
                          Learning Focus
                        </h4>
                        <p className="text-slate-200 text-sm">{selected.learningFocus}</p>
                      </div>

                      {/* Objectives */}
                      <div className="bg-slate-900/50 rounded-lg p-4 border" style={{ borderColor: `${selected.accentColor}30` }}>
                        <h4 className="mb-3 flex items-center gap-2" style={{ color: selected.accentColor }}>
                          <Target className="w-4 h-4" />
                          Objectives
                        </h4>
                        <ul className="space-y-2">
                          {selected.objectives.map((obj, idx) => (
                            <li key={idx} className="text-slate-200 text-sm flex items-start gap-2">
                              <span style={{ color: selected.accentColor }} className="mt-0.5">•</span>
                              {obj}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <Button
                      onClick={() => onSelectLevel(selected.id)}
                      className="w-full h-12 text-white border-2 transition-all"
                      style={{
                        background: `linear-gradient(135deg, ${selected.colorGradient})`,
                        borderColor: `${selected.accentColor}50`,
                        boxShadow: `0 0 25px ${selected.glowColor}`,
                      }}
                    >
                      <Zap className="mr-2 h-5 w-5" />
                      Start Level
                    </Button>
                  </div>

                  {/* Level Preview */}
                  <div className="flex flex-col gap-4">
                    <div
                      className="flex-1 rounded-lg border-2 flex items-center justify-center p-8 relative overflow-hidden"
                      style={{
                        backgroundColor: '#0f172a',
                        borderColor: `${selected.accentColor}30`,
                      }}
                    >
                      {/* Animated Preview */}
                      <div className="absolute inset-0 opacity-30">
                        {selected.category === 'reflection' && (
                          <>
                            {/* Light beam */}
                            <motion.div
                              className="absolute top-1/2 left-0 h-1"
                              style={{ backgroundColor: selected.beamColor }}
                              initial={{ width: 0 }}
                              animate={{ width: '50%' }}
                              transition={{ duration: 1, repeat: Infinity, repeatDelay: 1 }}
                            />
                            {/* Mirror */}
                            <div
                              className="absolute w-1 h-20 top-1/2 left-1/2 -translate-y-1/2 rotate-45"
                              style={{ backgroundColor: selected.accentColor }}
                            />
                          </>
                        )}
                        
                        {selected.category === 'lenses' && (
                          <>
                            {/* Converging lens visualization */}
                            <svg className="absolute inset-0 w-full h-full">
                              <ellipse
                                cx="50%"
                                cy="50%"
                                rx="40"
                                ry="80"
                                fill="none"
                                stroke={selected.accentColor}
                                strokeWidth="3"
                                opacity="0.6"
                              />
                            </svg>
                          </>
                        )}
                        
                        {selected.category === 'dispersion' && (
                          <>
                            {/* Prism splitting light */}
                            <svg className="absolute inset-0 w-full h-full">
                              <polygon
                                points="150,100 200,180 100,180"
                                fill="none"
                                stroke={selected.accentColor}
                                strokeWidth="2"
                              />
                              <line x1="50" y1="140" x2="150" y2="140" stroke="#ef4444" strokeWidth="2" />
                              <line x1="50" y1="140" x2="150" y2="140" stroke="#eab308" strokeWidth="2" />
                              <line x1="50" y1="140" x2="150" y2="140" stroke="#3b82f6" strokeWidth="2" />
                            </svg>
                          </>
                        )}
                      </div>

                      <p className="text-slate-400 text-center relative z-10">
                        Interactive Preview
                        <br />
                        <span className="text-sm">(Launching soon)</span>
                      </p>
                    </div>

                    {/* Level Stats */}
                    <div className="grid grid-cols-2 gap-4">
                      <div
                        className="bg-slate-900/50 rounded-lg p-4 border text-center"
                        style={{ borderColor: `${selected.accentColor}30` }}
                      >
                        <p className="text-slate-400 text-sm mb-1">Time Limit</p>
                        <p className="text-white">{selected.timeLimit}s</p>
                      </div>
                      <div
                        className="bg-slate-900/50 rounded-lg p-4 border text-center"
                        style={{ borderColor: `${selected.accentColor}30` }}
                      >
                        <p className="text-slate-400 text-sm mb-1">Suggested Elements</p>
                        <p className="text-white">{selected.optimalElements}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          )}
        </AnimatePresence>

        {!selected && (
          <Card className="bg-slate-800/40 backdrop-blur-sm border-2 border-cyan-500/30 p-8 text-center">
            <p className="text-slate-300">Click on a level card to see details and start playing!</p>
          </Card>
        )}
      </div>
    </div>
  );
}
