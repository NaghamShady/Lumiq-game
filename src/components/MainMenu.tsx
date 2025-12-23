import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, BookOpen, Trophy, Settings, Sparkles } from 'lucide-react';
import { Button } from './ui/button';

interface MainMenuProps {
  onPlay: () => void;
  onTutorial: () => void;
  onProgress: () => void;
  onSettings: () => void;
}

export function MainMenu({
  onPlay,
  onTutorial,
  onProgress,
  onSettings,
}: MainMenuProps) {
  const menuButtons = [
    { icon: Play, label: 'Play', color: '#00FFFF', action: onPlay },
    { icon: BookOpen, label: 'Tutorial / Learn', color: '#46D6FF', action: onTutorial },
    { icon: Trophy, label: 'Progress', color: '#FFD700', action: onProgress },
    { icon: Settings, label: 'Settings', color: '#94A3B8', action: onSettings },
  ];

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden">
      {/* Enhanced animated gradient background */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-900 via-blue-900 to-cyan-900">
        {/* Enhanced animated light beams */}
        {Array.from({ length: 12 }).map((_, i) => (
          <motion.div
            key={i}
            className="absolute w-1 h-full opacity-20"
            style={{
              background: 'linear-gradient(to bottom, transparent, #00FFFF, transparent)',
              left: `${5 + i * 8}%`,
              transformOrigin: 'top',
            }}
            animate={{
              opacity: [0.1, 0.4, 0.1],
              scaleY: [0.8, 1.3, 0.8],
            }}
            transition={{
              duration: 4 + i * 0.3,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: i * 0.15,
            }}
          />
        ))}

        {/* Enhanced floating particles */}
        {Array.from({ length: 30 }).map((_, i) => (
          <motion.div
            key={`particle-${i}`}
            className="absolute rounded-full"
            style={{
              width: `${2 + Math.random() * 3}px`,
              height: `${2 + Math.random() * 3}px`,
              background: ['#00FFFF', '#8B5CF6', '#EC4899'][Math.floor(Math.random() * 3)],
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              boxShadow: `0 0 ${4 + Math.random() * 4}px currentColor`,
            }}
            animate={{
              y: [0, -40, 0],
              x: [0, Math.random() * 20 - 10, 0],
              opacity: [0.2, 0.9, 0.2],
              scale: [1, 1.8, 1],
            }}
            transition={{
              duration: 4 + Math.random() * 3,
              repeat: Infinity,
              delay: Math.random() * 3,
              ease: 'easeInOut',
            }}
          />
        ))}

        {/* Animated grid pattern */}
        <div className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: `
              linear-gradient(rgba(6, 182, 212, 0.1) 1px, transparent 1px),
              linear-gradient(90deg, rgba(6, 182, 212, 0.1) 1px, transparent 1px)
            `,
            backgroundSize: '50px 50px',
          }}
        />
      </div>

      {/* Subtle background glow orbs */}
      <motion.div 
        className="absolute top-10 left-10 w-64 h-64 bg-cyan-500/8 rounded-full blur-3xl"
        animate={{
          scale: [1, 1.1, 1],
          opacity: [0.15, 0.25, 0.15],
        }}
        transition={{
          duration: 8,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      />
      <motion.div 
        className="absolute bottom-10 right-10 w-64 h-64 bg-purple-500/8 rounded-full blur-3xl"
        animate={{
          scale: [1, 1.2, 1],
          opacity: [0.15, 0.25, 0.15],
        }}
        transition={{
          duration: 10,
          repeat: Infinity,
          ease: 'easeInOut',
          delay: 1,
        }}
      />

      {/* Content */}
      <div className="relative z-10 text-center max-w-4xl mx-auto px-8 py-12">
        {/* Enhanced Logo */}
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.8, type: 'spring' }}
          className="mb-24"
        >
          <motion.div
            className="inline-flex items-center gap-4 mb-6"
            animate={{
              scale: [1, 1.05, 1],
            }}
            transition={{
              duration: 3,
              repeat: Infinity,
            }}
          >
            <motion.div
              animate={{
                rotate: [0, 360],
                scale: [1, 1.1, 1],
              }}
              transition={{
                rotate: { duration: 20, repeat: Infinity, ease: 'linear' },
                scale: { duration: 3, repeat: Infinity },
              }}
            >
              <Sparkles className="w-12 h-12 text-cyan-400" style={{ filter: 'drop-shadow(0 0 12px rgba(6, 182, 212, 1))' }} />
            </motion.div>
            <motion.h1
              className="text-8xl font-black bg-gradient-to-r from-cyan-400 via-purple-400 to-pink-400 bg-clip-text text-transparent leading-tight tracking-tight"
              style={{
                textShadow: '0 0 80px rgba(0, 255, 255, 0.5)',
                letterSpacing: '-2px',
              }}
              animate={{
                textShadow: [
                  '0 0 80px rgba(0, 255, 255, 0.5)',
                  '0 0 120px rgba(178, 108, 255, 0.7)',
                  '0 0 100px rgba(236, 72, 153, 0.6)',
                  '0 0 80px rgba(0, 255, 255, 0.5)',
                ],
              }}
              transition={{ duration: 4, repeat: Infinity }}
            >
              LUMIQ
            </motion.h1>
          </motion.div>
          <motion.p
            className="text-2xl text-slate-200 font-medium mb-8 mt-6"
            animate={{
              opacity: [0.8, 1, 0.8],
            }}
            transition={{ duration: 2.5, repeat: Infinity }}
          >
            Master the Science of Light
          </motion.p>

          {/* Enhanced glowing underline */}
          <motion.div
            className="mx-auto h-[3px] bg-gradient-to-r from-transparent via-cyan-400 via-purple-400 to-transparent rounded-full"
            style={{ width: '80px' }}
            animate={{
              boxShadow: [
                '0 0 10px rgba(0, 255, 255, 0.6)',
                '0 0 20px rgba(139, 92, 246, 0.8)',
                '0 0 10px rgba(0, 255, 255, 0.6)',
              ],
              width: ['60px', '120px', '60px'],
            }}
            transition={{ duration: 3, repeat: Infinity }}
          />
        </motion.div>

        {/* Menu buttons grid */}
        <div className="grid grid-cols-2 gap-8 max-w-2xl mx-auto mb-16">
          {menuButtons.map((button, idx) => {
            const Icon = button.icon;
            return (
              <motion.div
                key={button.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + idx * 0.1 }}
              >
                <Button
                  onClick={button.action}
                  className="w-full h-24 text-lg relative overflow-hidden group transition-all duration-300 border-2 rounded-lg"
                  style={{
                    backgroundColor: `${button.color}20`,
                    borderColor: `${button.color}40`,
                    padding: '20px',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = `${button.color}30`;
                    e.currentTarget.style.borderColor = button.color;
                    e.currentTarget.style.boxShadow = `0 0 30px ${button.color}80`;
                    e.currentTarget.style.transform = 'translateY(-2px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = `${button.color}20`;
                    e.currentTarget.style.borderColor = `${button.color}40`;
                    e.currentTarget.style.boxShadow = 'none';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  {/* Animated glow on hover */}
                  <motion.div
                    className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
                    style={{
                      background: `radial-gradient(circle at center, ${button.color}40, transparent)`,
                    }}
                  />

                  <div className="relative flex items-center justify-center gap-4">
                    <Icon className="w-7 h-7" style={{ color: button.color }} />
                    <span className="text-white font-medium">{button.label}</span>
                  </div>

                  {/* Hover ray effect */}
                  <motion.div
                    className="absolute top-0 left-0 w-full h-full pointer-events-none"
                    initial={{ x: '-100%' }}
                    whileHover={{ x: '100%' }}
                    transition={{ duration: 0.6 }}
                    style={{
                      background: `linear-gradient(90deg, transparent, ${button.color}60, transparent)`,
                    }}
                  />
                </Button>
              </motion.div>
            );
          })}
        </div>

        {/* Enhanced Subtitle */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 0.7, y: 0 }}
          transition={{ delay: 1.2 }}
          className="text-slate-300 text-lg font-medium leading-relaxed"
          style={{ marginTop: '48px' }}
        >
          Explore the science of light through interactive puzzles
        </motion.p>
      </div>
    </div>
  );
}
