import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowLeft, Play, Lock, Star, ChevronRight } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Badge } from './ui/badge';

interface StoryModeProps {
  onStartLevel: (levelId: number) => void;
  onBack: () => void;
}

const CHARACTERS = [
  {
    id: 'luna',
    name: 'Dr. Luna',
    title: 'Mirror Specialist',
    avatar: '🌙',
    color: '#00FFFF',
  },
  {
    id: 'ray',
    name: 'Prof. Ray',
    title: 'Lens Expert',
    color: '#B26CFF',
    avatar: '☀️',
  },
  {
    id: 'spectrum',
    name: 'Dr. Spectrum',
    title: 'Prism Master',
    avatar: '🌈',
    color: '#FF66CC',
  },
  {
    id: 'guardian',
    name: 'Light Guardian',
    title: 'Final Challenge',
    avatar: '✨',
    color: '#FFD700',
  },
];

const CHAPTERS = [
  {
    id: 1,
    title: 'Chapter 1: The Mirror Crisis',
    character: CHARACTERS[0],
    mission: 'Help Dr. Luna realign the city\'s light grid using mirrors!',
    unlocked: true,
    levels: [1, 2, 3],
    starsEarned: 7,
    totalStars: 9,
  },
  {
    id: 2,
    title: 'Chapter 2: Lens Laboratory',
    character: CHARACTERS[1],
    mission: 'Assist Prof. Ray in fixing the refraction systems.',
    unlocked: true,
    levels: [4, 5, 6],
    starsEarned: 4,
    totalStars: 9,
  },
  {
    id: 3,
    title: 'Chapter 3: Prism Paradise',
    character: CHARACTERS[2],
    mission: 'Join Dr. Spectrum to restore color to the rainbow gardens.',
    unlocked: true,
    levels: [7, 8, 9],
    starsEarned: 0,
    totalStars: 9,
  },
  {
    id: 4,
    title: 'Chapter 4: The Light Guardian',
    character: CHARACTERS[3],
    mission: 'Face the ultimate optical challenge!',
    unlocked: false,
    levels: [10, 11, 12],
    starsEarned: 0,
    totalStars: 9,
  },
];

export function StoryMode({ onStartLevel, onBack }: StoryModeProps) {
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);

  const handleChapterSelect = (chapterId: number) => {
    const chapter = CHAPTERS.find(c => c.id === chapterId);
    if (chapter?.unlocked) {
      setSelectedChapter(chapterId);
    }
  };

  const handleStartMission = () => {
    const chapter = CHAPTERS.find(c => c.id === selectedChapter);
    if (chapter) {
      onStartLevel(chapter.levels[0]);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0B0C20] via-indigo-950 to-purple-950 p-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-12">
          <Button
            onClick={onBack}
            variant="outline"
            className="bg-slate-800/50 border-purple-500/50 hover:bg-purple-900/30 text-purple-300"
          >
            <ArrowLeft className="mr-2 h-5 w-5" />
            Back to Menu
          </Button>

          <motion.h2
            className="text-5xl text-transparent bg-clip-text bg-gradient-to-r from-purple-300 to-pink-400"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            Story Mode
          </motion.h2>

          <div className="w-32" />
        </div>

        {/* Chapter Selection */}
        {!selectedChapter && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {CHAPTERS.map((chapter, idx) => (
              <motion.div
                key={chapter.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.1 }}
              >
                <Card
                  onClick={() => handleChapterSelect(chapter.id)}
                  className={`p-6 cursor-pointer transition-all ${
                    chapter.unlocked
                      ? 'bg-slate-900/50 backdrop-blur-sm border-2 hover:scale-105'
                      : 'bg-slate-900/30 border-2 opacity-60'
                  }`}
                  style={{
                    borderColor: chapter.unlocked ? `${chapter.character.color}50` : '#475569',
                    boxShadow: chapter.unlocked ? `0 0 20px ${chapter.character.color}40` : 'none',
                  }}
                >
                  {/* Character Avatar */}
                  <div className="flex items-start gap-4 mb-4">
                    <div
                      className="w-20 h-20 rounded-full flex items-center justify-center text-4xl"
                      style={{
                        background: chapter.unlocked
                          ? `linear-gradient(135deg, ${chapter.character.color}40, ${chapter.character.color}80)`
                          : 'linear-gradient(135deg, #1e293b, #334155)',
                        boxShadow: chapter.unlocked ? `0 0 20px ${chapter.character.color}60` : 'none',
                      }}
                    >
                      {chapter.unlocked ? chapter.character.avatar : <Lock className="w-8 h-8 text-slate-500" />}
                    </div>

                    <div className="flex-1">
                      <h3 className="text-white mb-1">{chapter.title}</h3>
                      <p className="text-sm" style={{ color: chapter.character.color }}>
                        {chapter.character.name} - {chapter.character.title}
                      </p>
                    </div>
                  </div>

                  {/* Mission */}
                  <p className="text-slate-300 text-sm mb-4">{chapter.mission}</p>

                  {/* Progress */}
                  {chapter.unlocked && (
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Star className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                        <span className="text-yellow-400 text-sm">
                          {chapter.starsEarned}/{chapter.totalStars}
                        </span>
                      </div>
                      <Badge
                        className="text-xs"
                        style={{
                          backgroundColor: `${chapter.character.color}30`,
                          color: chapter.character.color,
                        }}
                      >
                        {chapter.levels.length} Levels
                      </Badge>
                    </div>
                  )}

                  {!chapter.unlocked && (
                    <div className="text-center py-2">
                      <p className="text-slate-500 text-sm">
                        Complete previous chapters to unlock
                      </p>
                    </div>
                  )}
                </Card>
              </motion.div>
            ))}
          </div>
        )}

        {/* Chapter Detail View */}
        <AnimatePresence>
          {selectedChapter && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
            >
              {(() => {
                const chapter = CHAPTERS.find(c => c.id === selectedChapter)!;
                return (
                  <Card
                    className="bg-slate-900/70 backdrop-blur-xl border-2 p-8"
                    style={{
                      borderColor: `${chapter.character.color}60`,
                      boxShadow: `0 0 40px ${chapter.character.color}40`,
                    }}
                  >
                    <div className="flex items-start gap-6 mb-8">
                      {/* Character portrait */}
                      <div
                        className="w-32 h-32 rounded-2xl flex items-center justify-center text-6xl flex-shrink-0"
                        style={{
                          background: `linear-gradient(135deg, ${chapter.character.color}40, ${chapter.character.color}80)`,
                          boxShadow: `0 0 30px ${chapter.character.color}80`,
                        }}
                      >
                        {chapter.character.avatar}
                      </div>

                      {/* Dialogue */}
                      <div className="flex-1">
                        <div className="bg-slate-800/50 rounded-lg p-6 border" style={{ borderColor: `${chapter.character.color}30` }}>
                          <div className="flex items-center gap-2 mb-3">
                            <h3 className="text-white">{chapter.character.name}</h3>
                            <Badge
                              className="text-xs"
                              style={{
                                backgroundColor: `${chapter.character.color}30`,
                                color: chapter.character.color,
                              }}
                            >
                              {chapter.character.title}
                            </Badge>
                          </div>
                          <motion.p
                            className="text-slate-200 leading-relaxed"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.3 }}
                          >
                            {chapter.mission}
                          </motion.p>
                          <motion.p
                            className="text-slate-400 mt-3 text-sm"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.6 }}
                          >
                            "Your knowledge of optics will be crucial. Let's restore the light together!"
                          </motion.p>
                        </div>
                      </div>
                    </div>

                    {/* Mission objectives */}
                    <div className="bg-slate-800/30 rounded-lg p-6 mb-6 border border-slate-700">
                      <h4 className="text-white mb-4 flex items-center gap-2">
                        📋 Mission Objectives
                      </h4>
                      <ul className="space-y-2">
                        {chapter.levels.map((levelId, idx) => (
                          <li key={levelId} className="flex items-center gap-3 text-slate-300">
                            <div
                              className="w-6 h-6 rounded-full flex items-center justify-center text-xs"
                              style={{
                                backgroundColor: `${chapter.character.color}30`,
                                color: chapter.character.color,
                              }}
                            >
                              {idx + 1}
                            </div>
                            <span>Complete Level {levelId}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between">
                      <Button
                        onClick={() => setSelectedChapter(null)}
                        variant="outline"
                        className="bg-slate-800/50 border-slate-600"
                      >
                        Back to Chapters
                      </Button>

                      <Button
                        onClick={handleStartMission}
                        className="text-white border-2"
                        style={{
                          background: `linear-gradient(135deg, ${chapter.character.color}80, ${chapter.character.color})`,
                          borderColor: chapter.character.color,
                          boxShadow: `0 0 25px ${chapter.character.color}60`,
                        }}
                      >
                        <Play className="mr-2 h-4 w-4" />
                        Start Mission
                        <ChevronRight className="ml-2 h-4 w-4" />
                      </Button>
                    </div>
                  </Card>
                );
              })()}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
