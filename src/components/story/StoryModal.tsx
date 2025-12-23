import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ChevronRight, 
  ChevronLeft, 
  Play, 
  Satellite, 
  RotateCw, 
  Target,
  Droplet,
  Gem,
  Microscope,
  Rainbow,
  Palette,
  Check
} from 'lucide-react';
import { Button } from '../ui/button';
import { Lumina } from '../Lumina';
import { getCategoryColor } from '../../utils/levelThemes';

// Helper function to convert hex to RGB
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

// Custom SVG components
const BatIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className}>
    <defs>
      <linearGradient id="batWingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#8cecff" stopOpacity="0.8" />
        <stop offset="50%" stopColor="#c49bff" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#7BE0FF" stopOpacity="0.8" />
      </linearGradient>
      <radialGradient id="batBodyGrad" cx="50%" cy="50%">
        <stop offset="0%" stopColor="#4a148c" stopOpacity="0.9" />
        <stop offset="100%" stopColor="#1a0a2e" stopOpacity="0.8" />
      </radialGradient>
      <filter id="batGlow">
        <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
        <feMerge>
          <feMergeNode in="coloredBlur"/>
          <feMergeNode in="SourceGraphic"/>
        </feMerge>
      </filter>
    </defs>
    
    {/* Left wing (crystal triangle) */}
    <polygon
      points="35,50 20,30 35,20"
      fill="url(#batWingGrad)"
      stroke="#8cecff"
      strokeWidth="2"
      opacity="0.85"
      filter="url(#batGlow)"
    />
    
    {/* Right wing (crystal triangle) */}
    <polygon
      points="65,50 80,30 65,20"
      fill="url(#batWingGrad)"
      stroke="#8cecff"
      strokeWidth="2"
      opacity="0.85"
      filter="url(#batGlow)"
    />
    
    {/* Body (rounded blob) */}
    <ellipse
      cx="50"
      cy="50"
      rx="15"
      ry="20"
      fill="url(#batBodyGrad)"
      stroke="#8cecff"
      strokeWidth="2.5"
      opacity="0.9"
      filter="url(#batGlow)"
    />
    
    {/* Eyes (glowing) */}
    <circle cx="42" cy="48" r="3" fill="#8cecff" opacity="0.95" />
    <circle cx="58" cy="48" r="3" fill="#8cecff" opacity="0.95" />
    
    {/* Eye glow */}
    <circle cx="42" cy="48" r="5" fill="#8cecff" opacity="0.4" />
    <circle cx="58" cy="48" r="5" fill="#8cecff" opacity="0.4" />
  </svg>
);

const MirrorIcon = ({ className, angle = 0, color = '#22d3ee' }: { className?: string; angle?: number; color?: string }) => {
  const gradientId = `mirrorGrad-${color.replace('#', '')}`;
  return (
    <svg viewBox="0 0 100 100" className={className}>
      <defs>
        <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="50%" stopColor={color} stopOpacity="1" />
          <stop offset="100%" stopColor={color} stopOpacity="0.3" />
      </linearGradient>
    </defs>
    <g transform={`rotate(${angle} 50 50)`}>
        <rect x="40" y="20" width="20" height="60" fill={`url(#${gradientId})`} rx="2" />
    </g>
      <line x1="20" y1="50" x2="40" y2="50" stroke={color} strokeWidth="3" strokeLinecap="round" />
    <line 
      x1="60" 
      y1={50 - 20 * Math.sin((angle * Math.PI) / 180)} 
      x2="80" 
      y2={50 - 20 * Math.sin((angle * Math.PI) / 180)} 
        stroke={color} 
      strokeWidth="3" 
      strokeLinecap="round" 
    />
  </svg>
);
};

const PrismIcon = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 100 100" className={className}>
    <defs>
      <linearGradient id="prismGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#EF4444" />
        <stop offset="16.66%" stopColor="#F97316" />
        <stop offset="33.33%" stopColor="#EAB308" />
        <stop offset="50%" stopColor="#22C55E" />
        <stop offset="66.66%" stopColor="#3B82F6" />
        <stop offset="83.33%" stopColor="#8B5CF6" />
        <stop offset="100%" stopColor="#EC4899" />
      </linearGradient>
    </defs>
    <polygon points="50,20 80,80 20,80" fill="url(#prismGrad)" opacity="0.8" />
    <line x1="10" y1="50" x2="50" y2="50" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    <line x1="50" y1="50" x2="70" y2="30" stroke="#EF4444" strokeWidth="2" strokeLinecap="round" />
    <line x1="50" y1="50" x2="70" y2="50" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" />
    <line x1="50" y1="50" x2="70" y2="70" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

interface StorySlide {
  iconComponent: React.ComponentType<any>;
  text: string;
  isObjective?: boolean;
  iconColor?: string;
  animationType?: 'beamScatter' | 'mirrorBounce' | 'angleMatch' | 'targetPulse' | 'default';
  interactive?: boolean;
}

interface StoryModalProps {
  world: 'reflection' | 'refraction' | 'prism';
  onStart: () => void;
  onSkip: () => void;
}

const STORY_DATA: Record<string, StorySlide[]> = {
  reflection: [
    {
      iconComponent: Satellite,
      text: 'Watch out! Crystal Bats are invading! 🦇✨\n\nThese creatures feed on light energy, and they\'re blocking our path!\n\nBut we have a secret weapon — mirrors! Let\'s bounce light beams right into them! 💪',
      iconColor: '#00FFFF',
      animationType: 'beamScatter',
    },
    {
      iconComponent: MirrorIcon,
      text: 'When light hits a mirror, it bounces —\n\nkinda like a laser beam! ⚡\n\nRotate the mirror and watch the beam change direction!\n\nWe can aim it right at those Crystal Bats! 🎯',
      iconColor: '#00FFFF',
      animationType: 'mirrorBounce',
      interactive: true,
    },
    {
      iconComponent: RotateCw,
      text: 'Here\'s the secret: The angle it comes in…\n\nequals the angle it goes out! 📐\n\nIt\'s like light is following a rulebook —\n\nMaster this, and you\'ll hit every Crystal Bat perfectly! ✨',
      iconColor: '#00FFFF',
      animationType: 'angleMatch',
      interactive: true,
    },
    {
      iconComponent: BatIcon,
      text: 'Your mission: Guide the light beam to hit the Crystal Bat! 🦇\n\nRotate your mirror, aim carefully, and watch it explode in a burst of light! 💥\n\nReady to become a light warrior? Let\'s go! ⚡',
      isObjective: true,
      iconColor: '#8cecff',
      animationType: 'targetPulse',
      interactive: true,
    },
  ],
  refraction: [
    {
      iconComponent: Droplet,
      text: 'The Crystal Bats are getting smarter! 🦇\n\nThey\'ve moved to trickier positions, and mirrors alone won\'t reach them!\n\nBut we have lenses — they bend light instead of bouncing it!\n\nTime to master refraction and defeat these enemies! 💪✨',
      iconColor: '#3B82F6',
    },
    {
      iconComponent: Gem,
      text: 'When light moves from one material to another,\n\nit changes speed and bends!\n\nThink of it like a straw in water —\n\nit looks bent because light bends when it enters water.\n\nLenses do the same thing — they bend light to hit those Crystal Bats! 🎯',
      iconColor: '#8B5CF6',
    },
    {
      iconComponent: Microscope,
      text: 'Different materials slow light down differently:\n\nAir: light goes fast ⚡\n\nWater: a bit slower 💧\n\nGlass: even slower 🔷\n\nWhen light enters something slower, it bends!\n\nPlace your lenses strategically to bend the beam right into the Crystal Bat! 🦇',
      iconColor: '#8B5CF6',
    },
    {
      iconComponent: BatIcon,
      text: 'Mission: Use lenses to bend the light beam\n\nand hit the Crystal Bat! 🦇💥\n\nYou\'re steering light by changing its path —\n\nMaster this, and no Crystal Bat can escape! ⚡',
      isObjective: true,
      iconColor: '#8cecff',
    },
  ],
  prism: [
    {
      iconComponent: Rainbow,
      text: 'Welcome to Prism Garden! 🌈\n\nThe Crystal Bats have evolved — they\'re now hiding behind barriers!\n\nBut we have prisms! They split light into rainbow colors!\n\nEach color bends differently, so we can hit enemies from impossible angles! ⚡✨',
      iconColor: '#F97316',
    },
    {
      iconComponent: PrismIcon,
      text: 'White light is actually ALL colors mixed together! 🎨\n\nWhen light passes through a prism,\n\neach color bends a different amount!\n\nRed bends less, blue bends more —\n\nThat\'s why we see a rainbow! 🌈',
      iconColor: '#F97316',
    },
    {
      iconComponent: Palette,
      text: 'Your mission: Use prisms to split light into colors\n\nand aim each color at the Crystal Bats! 🦇\n\nRed goes one way, blue goes another —\n\neach color has its own path to hit enemies! 💖💙💛',
      iconColor: '#F97316',
    },
    {
      iconComponent: BatIcon,
      text: 'Mission: Split the light with prisms\n\nand guide your chosen color to hit the Crystal Bat! 🦇💥\n\nMaster the rainbow, master the battlefield! ⚡',
      isObjective: true,
      iconColor: '#8cecff',
    },
  ],
};

export function StoryModal({ world, onStart, onSkip }: StoryModalProps) {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  // Get theme color based on world
  const worldCategoryMap: Record<string, 'reflection' | 'refraction' | 'dispersion'> = {
    reflection: 'reflection',
    refraction: 'refraction',
    prism: 'dispersion',
  };
  const category = worldCategoryMap[world] || 'reflection';
  const themeColor = getCategoryColor(category);
  
  // Get slides - all colors will use themeColor
  const slides = STORY_DATA[world] || STORY_DATA.reflection;
  
  // Initialize interaction states
  const [interactionComplete, setInteractionComplete] = useState(() => {
    const firstSlide = slides[0];
    return !firstSlide?.interactive; // Non-interactive slides start as complete
  });
  const [mirrorAngle, setMirrorAngle] = useState(45);
  const [angleMatched, setAngleMatched] = useState(false);
  const [targetTapped, setTargetTapped] = useState(false);

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      const nextSlide = currentSlide + 1;
      setCurrentSlide(nextSlide);
      // Reset interaction states when moving to next slide
      setInteractionComplete(false);
      setMirrorAngle(45);
      setAngleMatched(false);
      setTargetTapped(false);
    } else {
      handleStart();
    }
  };

  const handleBack = () => {
    if (currentSlide > 0) {
      const prevSlide = currentSlide - 1;
      setCurrentSlide(prevSlide);
      // Reset interaction states when going back
      setInteractionComplete(false);
      setMirrorAngle(45);
      setAngleMatched(false);
      setTargetTapped(false);
    }
  };

  const handleStart = () => {
    if (dontShowAgain) {
      localStorage.setItem(`lumina.story.${world}`, 'true');
    }
    // Set flag that story was completed (for guide to show)
    const levelId = world === 'reflection' ? 1 : world === 'refraction' ? 2 : 9;
    sessionStorage.setItem(`story_completed_${levelId}`, 'true');
    // Dispatch custom event
    window.dispatchEvent(new CustomEvent('story:completed', { detail: { world, levelId } }));
    onStart();
  };

  const handleSkip = () => {
    if (dontShowAgain) {
      localStorage.setItem(`lumina.story.${world}`, 'true');
    }
    // Set flag that story was completed (for guide to show)
    const levelId = world === 'reflection' ? 1 : world === 'refraction' ? 2 : 9;
    sessionStorage.setItem(`story_completed_${levelId}`, 'true');
    // Dispatch custom event
    window.dispatchEvent(new CustomEvent('story:completed', { detail: { world, levelId } }));
    onSkip();
  };

  const currentSlideData = slides[currentSlide];
  const isLastSlide = currentSlide === slides.length - 1;
  const isFirstSlide = currentSlide === 0;

  // Reset interaction state when slide changes
  useEffect(() => {
    const newSlide = slides[currentSlide];
    // Non-interactive slides are immediately "complete"
    setInteractionComplete(!newSlide?.interactive);
    setMirrorAngle(45);
    setAngleMatched(false);
    setTargetTapped(false);
  }, [currentSlide, slides]);

  // Render animated/interactive content based on slide type
  const renderAnimatedContent = () => {
    if (!currentSlideData) return null;
    const animationType = currentSlideData.animationType || 'default';
    
    if (animationType === 'beamScatter') {
      return (
        <div className="relative flex items-center justify-center" style={{ width: '200px', height: '200px' }}>
          <motion.div
            initial={{ scale: 1, opacity: 1 }}
            animate={{ scale: [1, 1.2, 0.8], opacity: [1, 0.5, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute"
          >
            <Satellite size={200} style={{ color: themeColor }} />
          </motion.div>
          {/* Scattered particles */}
          {Array.from({ length: 8 }).map((_, i) => (
            <motion.div
              key={i}
              initial={{ x: 0, y: 0, opacity: 0 }}
              animate={{
                x: Math.cos((i * Math.PI * 2) / 8) * 80,
                y: Math.sin((i * Math.PI * 2) / 8) * 80,
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                delay: i * 0.1,
                ease: 'easeOut',
              }}
              className="absolute w-3 h-3 rounded-full"
              style={{ backgroundColor: themeColor, left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}
            />
          ))}
        </div>
      );
    }

    if (animationType === 'mirrorBounce' && currentSlideData.interactive) {
      return (
        <div className="relative flex flex-col items-center justify-center gap-6" style={{ width: '100%' }}>
          <div className="relative flex items-center justify-center" style={{ width: '200px', height: '200px' }}>
            <MirrorIcon className="w-full h-full" angle={mirrorAngle} color={themeColor} />
            {/* Spark effect when beam hits */}
            <motion.div
              animate={{
                scale: [0, 1.5, 0],
                opacity: [0, 1, 0],
              }}
              transition={{
                duration: 0.5,
                repeat: Infinity,
                repeatDelay: 1.5,
              }}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            >
              <div className="w-4 h-4 bg-yellow-400 rounded-full blur-sm" />
            </motion.div>
          </div>
          <div className="flex flex-col items-center gap-3">
            <p className="text-sm text-slate-400">Drag to rotate the mirror</p>
            <input
              type="range"
              min="0"
              max="90"
              value={mirrorAngle}
              onChange={(e) => {
                const newAngle = Number(e.target.value);
                setMirrorAngle(newAngle);
                setInteractionComplete(true);
              }}
              onInput={(e) => {
                // Also set on input for immediate feedback
                setInteractionComplete(true);
              }}
              className="w-48 h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-cyan-500"
              style={{
                WebkitAppearance: 'none',
                appearance: 'none',
              }}
            />
            <p className="text-xs" style={{ color: themeColor }}>Angle: {mirrorAngle}°</p>
          </div>
        </div>
      );
    }

    if (animationType === 'angleMatch' && currentSlideData.interactive) {
      return (
        <div className="relative flex flex-col items-center justify-center gap-6" style={{ width: '100%' }}>
          <div className="relative" style={{ width: '250px', height: '200px' }}>
            <svg viewBox="0 0 250 200" className="w-full h-full">
              {/* Mirror */}
              <rect x="115" y="80" width="20" height="4" fill={themeColor} opacity="0.5" transform="rotate(45 125 82)" />
              {/* Incoming beam */}
              <motion.line
                x1="20"
                y1="100"
                x2="100"
                y2="100"
                stroke={themeColor}
                strokeWidth="3"
                strokeLinecap="round"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1, repeat: Infinity }}
              />
              {/* Reflected beam */}
              <motion.line
                x1="100"
                y1="100"
                x2="180"
                y2="20"
                stroke={themeColor}
                strokeWidth="3"
                strokeLinecap="round"
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1, repeat: Infinity, delay: 0.3 }}
              />
              {/* Angle markers */}
              <motion.g
                initial={{ opacity: 0 }}
                animate={{ opacity: angleMatched ? 1 : 0.5 }}
                transition={{ duration: 0.3 }}
              >
                <path
                  d="M 100 100 L 120 100 L 120 80 Z"
                  fill="none"
                  stroke={themeColor}
                  strokeWidth="2"
                  strokeDasharray="4 4"
                />
                <text x="125" y="95" fill={themeColor} fontSize="12">45°</text>
                <path
                  d="M 100 100 L 120 100 L 120 80 Z"
                  fill="none"
                  stroke={themeColor}
                  strokeWidth="2"
                  strokeDasharray="4 4"
                  transform="rotate(90 100 100)"
                />
                <text x="75" y="95" fill={themeColor} fontSize="12">45°</text>
              </motion.g>
            </svg>
          </div>
          {!angleMatched ? (
            <Button
              onClick={() => {
                setAngleMatched(true);
                setInteractionComplete(true);
              }}
              className="text-white"
              style={{ backgroundColor: themeColor }}
              onMouseEnter={(e) => {
                const rgb = hexToRgb(themeColor);
                if (rgb) {
                  e.currentTarget.style.backgroundColor = `rgb(${Math.max(0, rgb.r - 20)}, ${Math.max(0, rgb.g - 20)}, ${Math.max(0, rgb.b - 20)})`;
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = themeColor;
              }}
            >
              <Check className="mr-2 h-4 w-4" />
              Angles Match!
            </Button>
          ) : (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="text-green-400 flex items-center gap-2"
            >
              <Check className="h-5 w-5" />
              <span className="font-semibold">Perfect! Equal angles!</span>
            </motion.div>
          )}
        </div>
      );
    }

    if (animationType === 'targetPulse' && currentSlideData.interactive) {
      return (
        <div className="relative flex items-center justify-center" style={{ width: '100%', minHeight: '200px' }}>
          <motion.button
            onClick={() => {
              setTargetTapped(true);
              setInteractionComplete(true);
            }}
            className="relative"
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.95 }}
          >
            <motion.div
              animate={{
                scale: targetTapped ? [1, 1.2, 1] : [1, 1.1, 1],
                opacity: targetTapped ? [1, 0.8, 1] : [0.8, 1, 0.8],
              }}
              transition={{
                duration: 1,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="w-[200px] h-[200px] flex items-center justify-center"
            >
              <BatIcon className="w-full h-full" />
            </motion.div>
            {!targetTapped && (
              <motion.p
                animate={{ opacity: [0.5, 1, 0.5] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-sm text-slate-400 whitespace-nowrap"
              >
                Tap the Crystal Bat
              </motion.p>
            )}
            {targetTapped && (
              <motion.div
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="absolute -bottom-8 left-1/2 -translate-x-1/2 font-semibold flex items-center gap-2"
                style={{ color: themeColor }}
              >
                <Check className="h-4 w-4" />
                Crystal Bat locked on!
              </motion.div>
            )}
          </motion.button>
        </div>
      );
    }

    // Default: regular icon with animation
    const Icon = currentSlideData.iconComponent;
    const slideIconColor = currentSlideData.iconColor || themeColor;
    return (
      <div className="relative w-full h-full flex items-center justify-center" style={{ width: '200px', height: '200px' }}>
        <motion.div
          className="relative"
          style={{ width: '200px', height: '200px' }}
          animate={{
            scale: [1, 1.1, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          {Icon === MirrorIcon ? (
            <Icon className="w-full h-full" color={slideIconColor} />
          ) : Icon === PrismIcon ? (
            <Icon className="w-full h-full" color={slideIconColor} />
          ) : Icon === BatIcon ? (
            <Icon className="w-full h-full" />
          ) : (
            <Icon
              className="w-full h-full"
              size={200}
              style={{
                color: slideIconColor,
                filter: `drop-shadow(0 0 30px ${slideIconColor}80)`,
              }}
            />
          )}
          {/* Glow effect */}
          <motion.div
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{
              background: `radial-gradient(circle, ${slideIconColor}40, transparent)`,
              filter: 'blur(20px)',
            }}
            animate={{
              opacity: [0.5, 0.8, 0.5],
              scale: [1, 1.2, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        </motion.div>
      </div>
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden"
    >
      {/* Animated gradient starry background - theme-aware */}
      <div 
        className="absolute inset-0"
        style={{
          background: world === 'reflection' 
            ? 'linear-gradient(to bottom right, #0c4a6e, #075985, #0c4a6e)' // cyan-900 shades
            : world === 'refraction'
            ? 'linear-gradient(to bottom right, #581c87, #6b21a8, #581c87)' // purple-900 shades
            : 'linear-gradient(to bottom right, #7c2d12, #9a3412, #7c2d12)' // orange-900 shades
        }}
      >
        {/* Animated light beams */}
        {Array.from({ length: 8 }).map((_, i) => (
          <motion.div
            key={`beam-${i}`}
            className="absolute w-1 h-full opacity-20"
            style={{
              background: `linear-gradient(to bottom, transparent, ${themeColor}, transparent)`,
              left: `${10 + i * 12}%`,
              transformOrigin: 'top',
            }}
            animate={{
              opacity: [0.1, 0.3, 0.1],
              scaleY: [0.8, 1.2, 0.8],
            }}
            transition={{
              duration: 3 + i * 0.5,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: i * 0.2,
            }}
          />
        ))}

        {/* Floating particles */}
        {Array.from({ length: 20 }).map((_, i) => (
          <motion.div
            key={`particle-${i}`}
            className="absolute w-2 h-2 rounded-full"
            style={{
              backgroundColor: themeColor,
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

      {/* Glassmorphism Panel Container */}
      <motion.div
        initial={{ scale: 0.95, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, y: 20, opacity: 0 }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="relative z-10 w-full max-w-2xl mx-4"
      >
        {/* Glassmorphism Panel */}
        <div
          className="relative backdrop-blur-[20px] rounded-[24px] p-8 md:p-12"
          style={{
            background: 'rgba(15, 23, 42, 0.4)',
            border: '1px solid rgba(255, 255, 255, 0.12)',
            boxShadow: '0 8px 32px rgba(0, 0, 0, 0.4), 0 0 40px rgba(6, 182, 212, 0.15), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
          }}
        >
          {/* Progress Dots */}
          <div className="flex justify-center gap-2 mb-8">
            {slides.map((_, idx) => (
              <motion.div
                key={idx}
                className={`h-2 rounded-full transition-all ${
                  idx === currentSlide
                    ? 'w-8'
                    : 'w-2'
                }`}
                style={{
                  backgroundColor: idx === currentSlide
                    ? themeColor
                    : idx < currentSlide
                    ? `${themeColor}80`
                    : 'rgba(148, 163, 184, 0.3)',
                  boxShadow: idx === currentSlide
                    ? `0 0 15px ${themeColor}CC, 0 0 30px ${themeColor}66`
                    : 'none',
                }}
                animate={{
                  scale: idx === currentSlide ? [1, 1.2, 1] : 1,
                }}
                transition={{
                  duration: 1,
                  repeat: idx === currentSlide ? Infinity : 0,
                }}
              />
            ))}
          </div>

          {/* Slide Content */}
          <AnimatePresence mode="wait">
            <motion.div
              key={currentSlide}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.3 }}
              className="text-center"
            >
              {/* Animated/Interactive Icon */}
              <div
                className="flex items-center justify-center mb-8"
                style={{ minHeight: '200px', width: '100%' }}
              >
                {renderAnimatedContent()}
              </div>

              {/* Lumina Character */}
              <div className="flex items-center justify-center gap-3 mb-4">
                <Lumina size="small" />
                <span className="text-sm font-medium" style={{ color: themeColor }}>Lumina</span>
              </div>

              {/* Text */}
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className={`text-slate-200 leading-relaxed whitespace-pre-line mb-8 ${
                  currentSlideData.isObjective
                    ? 'text-xl md:text-2xl font-bold'
                    : 'text-lg md:text-xl'
                }`}
                style={{
                  color: currentSlideData.isObjective ? themeColor : undefined,
                  textShadow: currentSlideData.isObjective
                    ? `0 0 20px ${themeColor}80`
                    : 'none',
                }}
              >
                {currentSlideData.text}
              </motion.p>
            </motion.div>
          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between mt-8 gap-4">
            {/* Skip Button (Left) */}
            <Button
              onClick={handleSkip}
              variant="outline"
              className="bg-slate-800/30 hover:bg-slate-700/30"
              style={{ 
                borderColor: `${themeColor}50`,
                color: themeColor,
                boxShadow: `0 0 15px ${themeColor}4D`
              }}
            >
              Skip Story
            </Button>

            {/* Back/Next Buttons (Center) */}
            <div className="flex gap-3">
              {!isFirstSlide && (
                <Button
                  onClick={handleBack}
                  variant="outline"
                  className="bg-slate-800/30 hover:bg-slate-700/30"
                  style={{ 
                    borderColor: `${themeColor}50`,
                    color: themeColor,
                    boxShadow: `0 0 15px ${themeColor}4D`
                  }}
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>
              )}
              {!isLastSlide && (
                <Button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    handleNext();
                  }}
                  className="text-white border-0 transition-all duration-300"
                  style={{
                    background: `linear-gradient(to right, ${themeColor}, ${themeColor}DD)`,
                    boxShadow: `0 0 30px ${themeColor}4D`,
                  }}
                  onMouseEnter={(e) => {
                    const rgb = hexToRgb(themeColor);
                    if (rgb) {
                      const lighter = `rgb(${Math.min(255, rgb.r + 30)}, ${Math.min(255, rgb.g + 30)}, ${Math.min(255, rgb.b + 30)})`;
                      e.currentTarget.style.background = `linear-gradient(to right, ${lighter}, ${themeColor}DD)`;
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = `linear-gradient(to right, ${themeColor}, ${themeColor}DD)`;
                  }}
                >
                  Next
                  <ChevronRight className="ml-2 h-4 w-4" />
                </Button>
              )}
            </div>

            {/* Start Mission Button (Right) */}
            {isLastSlide && (
              <Button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  handleStart();
                }}
                className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white border-0 hover:from-cyan-400 hover:to-blue-700 shadow-lg shadow-cyan-500/50 transition-all duration-300"
                style={{
                  boxShadow: '0 0 30px rgba(6, 182, 212, 0.5)',
                }}
              >
                <Play className="mr-2 h-5 w-5" />
                Start Mission
              </Button>
            )}
          </div>

          {/* Don't Show Again Checkbox */}
          <div className="mt-6 flex items-center justify-center">
            <label className="flex items-center gap-2 text-slate-300 text-sm cursor-pointer transition-colors"
              style={{ '--hover-color': themeColor } as React.CSSProperties}
              onMouseEnter={(e) => { e.currentTarget.style.color = themeColor; }}
              onMouseLeave={(e) => { e.currentTarget.style.color = 'rgb(203, 213, 225)'; }}
            >
              <input
                type="checkbox"
                checked={dontShowAgain}
                onChange={(e) => setDontShowAgain(e.target.checked)}
                className="w-4 h-4 rounded bg-slate-800/50 focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-900"
                style={{
                  borderColor: `${themeColor}50`,
                  color: themeColor,
                  accentColor: themeColor,
                }}
              />
              <span>Don't show this story again</span>
            </label>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
