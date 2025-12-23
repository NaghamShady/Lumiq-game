import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, SkipForward, Sparkles, Droplet, Rainbow, Crown } from 'lucide-react';
import { Button } from '../ui/button';
import { STORY_CHARACTERS, getCharacter } from '../../utils/narrative';

interface ChapterIntroProps {
  chapter: number;
  onComplete: () => void;
  onSkip?: () => void;
}

const CHAPTER_STORIES = [
  {
    id: 1,
    title: 'Chapter 1: The Mirror Crisis',
    character: 'luna',
    world: 'Mirror Lab',
    icon: Sparkles,
    color: '#00FFFF',
    story: [
      {
        type: 'scene',
        text: "The city's light grid has malfunctioned...",
        background: 'from-cyan-900 via-blue-900 to-slate-900',
      },
      {
        type: 'character',
        text: "Welcome, young scientist! I'm Dr. Luna, and I need your help!",
        character: 'luna',
      },
      {
        type: 'scene',
        text: "The entire city is in darkness. Without light, everything stops working...",
        background: 'from-slate-900 via-slate-800 to-slate-900',
      },
      {
        type: 'character',
        text: "The power system relies on precise light redirection using mirrors. Only someone who understands the law of reflection can restore it!",
        character: 'luna',
      },
      {
        type: 'scene',
        text: "Your mission: Master the art of reflection and restore power to the Mirror Lab!",
        background: 'from-cyan-500 via-blue-500 to-cyan-600',
      },
    ],
  },
  {
    id: 2,
    title: 'Chapter 2: The Refraction Mystery',
    character: 'ray',
    world: 'Refraction Bay',
    icon: Droplet,
    color: '#B26CFF',
    story: [
      {
        type: 'scene',
        text: "The Refraction Bay's optical systems are failing...",
        background: 'from-purple-900 via-violet-900 to-slate-900',
      },
      {
        type: 'character',
        text: "Hello! I'm Prof. Ray. The lenses aren't working - light isn't bending correctly!",
        character: 'ray',
      },
      {
        type: 'scene',
        text: "When light enters glass, it doesn't just bounce - it bends! This is called refraction.",
        background: 'from-purple-500 via-violet-500 to-purple-600',
      },
      {
        type: 'character',
        text: "You must learn Snell's Law and master how materials bend light. Can you fix our optical systems?",
        character: 'ray',
      },
      {
        type: 'scene',
        text: "Master refraction and restore the Refraction Bay!",
        background: 'from-purple-500 via-violet-500 to-purple-600',
      },
    ],
  },
  {
    id: 3,
    title: 'Chapter 3: The Rainbow Revelation',
    character: 'spectrum',
    world: 'Prism Garden',
    icon: Rainbow,
    color: '#FF66CC',
    story: [
      {
        type: 'scene',
        text: "The Prism Garden has lost its colors...",
        background: 'from-pink-900 via-orange-900 to-slate-900',
      },
      {
        type: 'character',
        text: "Welcome! I'm Dr. Spectrum. Something amazing is about to happen!",
        character: 'spectrum',
      },
      {
        type: 'scene',
        text: "White light isn't actually white... it's made of ALL colors! Red, orange, yellow, green, blue, violet!",
        background: 'from-pink-500 via-orange-500 to-yellow-500',
      },
      {
        type: 'character',
        text: "A prism can split white light apart, revealing the rainbow hidden inside. This is called dispersion!",
        character: 'spectrum',
      },
      {
        type: 'scene',
        text: "Discover the true nature of light and restore color to the Prism Garden!",
        background: 'from-pink-500 via-orange-500 to-yellow-500',
      },
    ],
  },
  {
    id: 4,
    title: 'Chapter 4: The Color Laboratory',
    character: 'spectrum',
    world: 'Color Laboratory',
    icon: Rainbow,
    color: '#FF66CC',
    story: [
      {
        type: 'scene',
        text: "The Color Laboratory needs a master...",
        background: 'from-red-900 via-green-900 to-blue-900',
      },
      {
        type: 'character',
        text: "Here's something magical: you can MIX colors to create new ones!",
        character: 'spectrum',
      },
      {
        type: 'scene',
        text: "Red + Green + Blue = White light! This is additive color mixing!",
        background: 'from-red-500 via-green-500 to-blue-500',
      },
      {
        type: 'character',
        text: "Master color mixing and understand how all the colors we see are created!",
        character: 'spectrum',
      },
      {
        type: 'scene',
        text: "Become a master of color!",
        background: 'from-red-500 via-green-500 to-blue-500',
      },
    ],
  },
  {
    id: 5,
    title: 'Chapter 5: The Ultimate Challenge',
    character: 'guardian',
    world: 'Wave Chamber',
    icon: Crown,
    color: '#FFD700',
    story: [
      {
        type: 'scene',
        text: "The final chamber awaits...",
        background: 'from-yellow-900 via-orange-900 to-red-900',
      },
      {
        type: 'character',
        text: "I am the Light Guardian. You have proven yourself worthy...",
        character: 'guardian',
      },
      {
        type: 'scene',
        text: "But now comes the ultimate test. Wave interference - how light waves combine and cancel...",
        background: 'from-yellow-500 via-orange-500 to-red-500',
      },
      {
        type: 'character',
        text: "Use ALL your knowledge: Reflection, Refraction, Dispersion, Color Mixing, and Wave Interference!",
        character: 'guardian',
      },
      {
        type: 'scene',
        text: "Complete this challenge and you will be crowned... MASTER OF LIGHT!",
        background: 'from-yellow-500 via-orange-500 to-red-500',
      },
    ],
  },
];

export function ChapterIntro({ chapter, onComplete, onSkip }: ChapterIntroProps) {
  const [currentScene, setCurrentScene] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [showSkip, setShowSkip] = useState(false);

  const chapterData = CHAPTER_STORIES.find(c => c.id === chapter);
  if (!chapterData) {
    // No story for this chapter, complete immediately
    useEffect(() => {
      onComplete();
    }, []);
    return null;
  }

  const character = getCharacter(chapterData.character);
  const scenes = chapterData.story;

  // Auto-advance scenes
  useEffect(() => {
    if (!isPlaying) return;

    const timer = setTimeout(() => {
      if (currentScene < scenes.length - 1) {
        setCurrentScene(prev => prev + 1);
      } else {
        setIsPlaying(false);
        setTimeout(() => onComplete(), 1000);
      }
    }, currentScene === 0 ? 2000 : 3500); // First scene longer, others 3.5s

    return () => clearTimeout(timer);
  }, [currentScene, isPlaying, scenes.length, onComplete]);

  // Show skip button after 2 seconds
  useEffect(() => {
    const timer = setTimeout(() => setShowSkip(true), 2000);
    return () => clearTimeout(timer);
  }, []);

  const handleSkip = () => {
    onSkip?.();
    onComplete();
  };

  const handleNext = () => {
    if (currentScene < scenes.length - 1) {
      setCurrentScene(prev => prev + 1);
    } else {
      onComplete();
    }
  };

  const currentSceneData = scenes[currentScene];
  const isCharacterScene = currentSceneData.type === 'character';

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Animated Background */}
      <motion.div
        className={`absolute inset-0 bg-gradient-to-br ${currentSceneData.background || 'from-slate-900 via-slate-800 to-slate-900'}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        {/* Animated particles/effects */}
        <div className="absolute inset-0 overflow-hidden">
          {Array.from({ length: 20 }).map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 rounded-full"
              style={{
                backgroundColor: chapterData.color,
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                opacity: 0.3,
              }}
              animate={{
                y: [0, -30, 0],
                x: [0, Math.random() * 20 - 10, 0],
                opacity: [0.3, 0.6, 0.3],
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
      </motion.div>

      {/* Content */}
      <div className="relative z-10 h-full flex flex-col items-center justify-center p-8">
        {/* Skip Button */}
        {showSkip && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="absolute top-8 right-8"
          >
            <Button
              onClick={handleSkip}
              variant="outline"
              className="bg-slate-900/50 border-slate-600 text-slate-300 hover:bg-slate-800"
            >
              <SkipForward className="mr-2 h-4 w-4" />
              Skip
            </Button>
          </motion.div>
        )}

        <AnimatePresence mode="wait">
          {/* Character Scene */}
          {isCharacterScene && (
            <motion.div
              key={`character-${currentScene}`}
              initial={{ opacity: 0, scale: 0.8, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.8, y: -50 }}
              transition={{ duration: 0.5 }}
              className="max-w-4xl w-full"
            >
              <div className="flex flex-col md:flex-row items-center gap-8">
                {/* Character Avatar */}
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ delay: 0.3, type: 'spring', stiffness: 200 }}
                  className="w-40 h-40 md:w-48 md:h-48 rounded-full flex items-center justify-center text-8xl flex-shrink-0"
                  style={{
                    background: `linear-gradient(135deg, ${character.color}40, ${character.color}80)`,
                    boxShadow: `0 0 60px ${character.color}80, inset 0 0 40px ${character.color}40`,
                  }}
                >
                  {character.avatar}
                </motion.div>

                {/* Dialogue Box */}
                <motion.div
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 }}
                  className="flex-1 bg-slate-900/90 backdrop-blur-xl rounded-2xl p-8 border-2 shadow-2xl"
                  style={{
                    borderColor: character.color,
                    boxShadow: `0 0 40px ${character.color}40`,
                  }}
                >
                  <div className="mb-4">
                    <h3 className="text-2xl font-bold mb-1" style={{ color: character.color }}>
                      {character.name}
                    </h3>
                    <p className="text-slate-400 text-sm">{character.title}</p>
                  </div>
                  <motion.p
                    key={currentScene}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-slate-200 text-lg md:text-xl leading-relaxed whitespace-pre-line"
                  >
                    {currentSceneData.text}
                  </motion.p>
                </motion.div>
              </div>
            </motion.div>
          )}

          {/* Scene Text */}
          {!isCharacterScene && (
            <motion.div
              key={`scene-${currentScene}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              transition={{ duration: 0.5 }}
              className="max-w-4xl w-full text-center"
            >
              <motion.div
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 }}
                className="bg-slate-900/80 backdrop-blur-xl rounded-2xl p-12 border-2 shadow-2xl"
                style={{
                  borderColor: chapterData.color,
                  boxShadow: `0 0 60px ${chapterData.color}40`,
                }}
              >
                <motion.h2
                  initial={{ scale: 0.8 }}
                  animate={{ scale: 1 }}
                  className="text-4xl md:text-5xl font-bold mb-6"
                  style={{ color: chapterData.color }}
                >
                  {chapterData.title}
                </motion.h2>
                <motion.p
                  key={currentScene}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="text-slate-200 text-xl md:text-2xl leading-relaxed"
                >
                  {currentSceneData.text}
                </motion.p>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progress Indicator */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1 }}
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2 flex gap-2"
        >
          {scenes.map((_, idx) => (
            <motion.div
              key={idx}
              className={`h-2 rounded-full transition-all ${
                idx === currentScene
                  ? 'w-8 bg-white'
                  : idx < currentScene
                  ? 'w-2 bg-slate-400'
                  : 'w-2 bg-slate-600'
              }`}
              animate={{
                scale: idx === currentScene ? [1, 1.2, 1] : 1,
              }}
              transition={{
                duration: 1,
                repeat: idx === currentScene ? Infinity : 0,
              }}
            />
          ))}
        </motion.div>

        {/* Click to Continue (optional) */}
        {!isPlaying && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute bottom-20 left-1/2 transform -translate-x-1/2"
          >
            <Button
              onClick={handleNext}
              className="text-white border-2"
              style={{
                background: `linear-gradient(135deg, ${chapterData.color}80, ${chapterData.color})`,
                borderColor: chapterData.color,
                boxShadow: `0 0 30px ${chapterData.color}60`,
              }}
            >
              <Play className="mr-2 h-4 w-4" />
              Continue
            </Button>
          </motion.div>
        )}
      </div>
    </div>
  );
}

