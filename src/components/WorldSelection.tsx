import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Star, Lock, Sparkles, Droplet, Rainbow, Rocket } from 'lucide-react';
import { Button } from './ui/button';
import { Card } from './ui/card';
import { Heading } from './ui/Heading';
import { ToastContainer, useToast } from './ui/Toast';
import { Starfield } from './effects/Starfield';

interface WorldSelectionProps {
  onSelectWorld: (worldId: number) => void;
  onBack: () => void;
}

const WORLDS = [
  {
    id: 1,
    name: 'Mirror Planet',
    description: 'Master the art of reflection',
    color: '#00FFFF',
    icon: Sparkles,
    unlocked: true,
    stars: 12,
    totalStars: 15,
    gradient: 'from-cyan-500 to-blue-600',
  },
  {
    id: 2,
    name: 'Refraction Island',
    description: 'Bend light through materials',
    color: '#46D6FF',
    icon: Droplet,
    unlocked: true,
    stars: 8,
    totalStars: 15,
    gradient: 'from-blue-500 to-indigo-600',
  },
  {
    id: 3,
    name: 'Prism Canyon',
    description: 'Split light into colors',
    color: '#FF66CC',
    icon: Rainbow,
    unlocked: true,
    stars: 0,
    totalStars: 15,
    gradient: 'from-pink-500 via-orange-500 to-yellow-500',
  },
];


export function WorldSelection({ onSelectWorld, onBack }: WorldSelectionProps) {
  const [hoveredPlanet, setHoveredPlanet] = useState<number | null>(null);
  const [stars, setStars] = useState<Array<{ x: number; y: number; size: number; opacity: number }>>([]);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [selectedWorldId, setSelectedWorldId] = useState<number | null>(null);
  const { toasts, show, dismiss, reopen, hasDismissed } = useToast();

  // Generate starfield
  useEffect(() => {
    const starCount = 150;
    const newStars = Array.from({ length: starCount }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2 + 0.5,
      opacity: Math.random() * 0.8 + 0.2,
    }));
    setStars(newStars);
  }, []);

  // Welcome toast removed - no longer showing on mount
  // useEffect(() => {
  //   show({
  //     title: 'Welcome back! Choose your next world of light! ✨',
  //     message: '',
  //     icon: (
  //       <div className="relative w-12 h-12">
  //         <div className="absolute inset-0 bg-gradient-to-br from-cyan-400 via-blue-400 to-purple-400 rounded-full blur-md opacity-60" />
  //         <div className="relative w-12 h-12 bg-gradient-to-br from-cyan-300 via-blue-300 to-purple-300 rounded-full flex items-center justify-center border-2 border-cyan-200/50 shadow-[0_0_20px_rgba(34,211,238,0.6)]">
  //           <Sparkles className="w-6 h-6 text-white" />
  //         </div>
  //       </div>
  //     ),
  //   });
  //   // eslint-disable-next-line react-hooks/exhaustive-deps
  // }, []);

  // Handle planet click with transition
  const handlePlanetClick = (worldId: number) => {
    const world = WORLDS.find(w => w.id === worldId);
    if (!world || !world.unlocked) return;
    
    setSelectedWorldId(worldId);
    setIsTransitioning(true);
    
    // Wait for animation, then navigate
    setTimeout(() => {
      onSelectWorld(worldId);
    }, 800);
  };

  return (
    <div 
      className="min-h-screen relative overflow-hidden galaxy-map-bg" 
      style={{ 
        background: 'linear-gradient(135deg, rgba(20, 20, 45, 0.98) 0%, rgba(40, 35, 90, 0.96) 25%, rgba(67, 56, 202, 0.94) 50%, rgba(99, 102, 241, 0.92) 75%, rgba(139, 92, 246, 0.90) 100%)',
        cursor: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'24\' height=\'24\' viewBox=\'0 0 24 24\'%3E%3Ccircle cx=\'12\' cy=\'12\' r=\'8\' fill=\'%234df3ff\' opacity=\'0.6\'/%3E%3Ccircle cx=\'12\' cy=\'12\' r=\'4\' fill=\'%234df3ff\' opacity=\'0.9\'/%3E%3C/svg%3E") 12 12, auto' 
      }}
    >
      {/* Toast Container */}
      <ToastContainer toasts={toasts} onDismiss={dismiss} onReopen={reopen} hasDismissed={hasDismissed} />

      {/* Enhanced Background with gradient overlay */}
      <motion.div 
        className="absolute inset-0"
        animate={isTransitioning ? { opacity: 0 } : { opacity: 1 }}
        transition={{ duration: 0.6 }}
      >
        {/* Gradient overlay matching other pages */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/20 via-transparent to-cyan-900/20" />

        {/* Soft Nebula Clouds */}
        {WORLDS.map((world, i) => (
          <motion.div
            key={`nebula-${i}`}
            className="absolute rounded-full blur-[120px]"
            style={{
              width: `${400 + i * 150}px`,
              height: `${400 + i * 150}px`,
              background: `radial-gradient(circle, ${world.color}40, ${world.color}20, transparent 70%)`,
              left: `${5 + i * 30}%`,
              top: `${15 + (i % 2) * 40}%`,
            }}
            animate={{
              x: [0, 60, 0],
              y: [0, 40, 0],
              scale: [1, 1.3, 1],
              opacity: [0.25, 0.45, 0.25],
            }}
            transition={{
              duration: 15 + i * 3,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}

        {/* Enhanced Starfield with twinkling */}
        {stars.map((star, i) => (
          <motion.div
            key={i}
            className="absolute rounded-full bg-white"
            style={{
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              opacity: star.opacity * 0.5,
              boxShadow: `0 0 ${star.size * 4}px rgba(255, 255, 255, 0.8), 0 0 ${star.size * 8}px rgba(147, 197, 253, 0.4)`,
            }}
            animate={{
              opacity: [star.opacity * 0.3, star.opacity * 0.9, star.opacity * 0.3],
              scale: [1, 1.3, 1],
            }}
            transition={{
              duration: 2 + Math.random() * 3,
              repeat: Infinity,
              ease: 'easeInOut',
              delay: Math.random() * 3,
            }}
          />
        ))}

        {/* Enhanced Light Rays with gradient */}
        {Array.from({ length: 12 }).map((_, i) => {
          const world = WORLDS[i % WORLDS.length];
          return (
            <motion.div
              key={`ray-${i}`}
              className="absolute w-0.5 h-full"
              style={{
                background: `linear-gradient(to bottom, transparent, ${world.color}40, ${world.color}60, ${world.color}40, transparent)`,
                left: `${8 + i * 7.5}%`,
                transformOrigin: 'top',
                boxShadow: `0 0 20px ${world.color}30`,
              }}
              animate={{
                opacity: [0.15, 0.4, 0.15],
                scaleY: [0.8, 1.2, 0.8],
              }}
              transition={{
                duration: 5 + i * 0.5,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: i * 0.25,
              }}
            />
          );
        })}

        {/* Enhanced Floating Glowing Particles */}
        {Array.from({ length: 40 }).map((_, i) => {
          const world = WORLDS[i % WORLDS.length];
          return (
            <motion.div
              key={`particle-${i}`}
              className="absolute rounded-full"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                width: `${3 + Math.random() * 8}px`,
                height: `${3 + Math.random() * 8}px`,
                backgroundColor: world.color,
                opacity: 0.5,
                boxShadow: `0 0 ${10 + Math.random() * 15}px ${world.color}AA, 0 0 ${20 + Math.random() * 20}px ${world.color}66`,
              }}
              animate={{
                y: [0, -80, 0],
                x: [0, Math.random() * 40 - 20, 0],
                opacity: [0.3, 0.8, 0.3],
                scale: [1, 2, 1],
              }}
              transition={{
                duration: 10 + Math.random() * 6,
                repeat: Infinity,
                delay: i * 0.3,
                ease: 'easeInOut',
              }}
            />
          );
        })}

        {/* Floating Shapes - Triangles */}
        {Array.from({ length: 6 }).map((_, i) => {
          const world = WORLDS[i % WORLDS.length];
          return (
            <motion.div
              key={`triangle-${i}`}
              className="absolute"
              style={{
                left: `${15 + (i % 3) * 30}%`,
                top: `${20 + Math.floor(i / 3) * 35}%`,
                width: '0',
                height: '0',
                borderLeft: '15px solid transparent',
                borderRight: '15px solid transparent',
                borderBottom: `25px solid ${world.color}40`,
                filter: `drop-shadow(0 0 10px ${world.color}60)`,
              }}
              animate={{
                y: [0, -30, 0],
                rotate: [0, 180, 360],
                opacity: [0.15, 0.35, 0.15],
              }}
              transition={{
                duration: 12 + i * 2,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: i * 1.5,
              }}
            />
          );
        })}

        {/* Floating Shapes - Rings */}
        {Array.from({ length: 5 }).map((_, i) => {
          const world = WORLDS[i % WORLDS.length];
          return (
            <motion.div
              key={`ring-${i}`}
              className="absolute rounded-full border-2"
              style={{
                left: `${20 + (i % 3) * 25}%`,
                top: `${25 + Math.floor(i / 3) * 40}%`,
                width: `${30 + i * 10}px`,
                height: `${30 + i * 10}px`,
                borderColor: `${world.color}50`,
                boxShadow: `0 0 ${15 + i * 5}px ${world.color}40`,
              }}
              animate={{
                y: [0, -25, 0],
                scale: [1, 1.2, 1],
                opacity: [0.2, 0.4, 0.2],
                rotate: [0, 360],
              }}
              transition={{
                duration: 10 + i * 2,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: i * 1.2,
              }}
            />
          );
        })}

        {/* Floating Shapes - Circles */}
        {Array.from({ length: 8 }).map((_, i) => {
          const world = WORLDS[i % WORLDS.length];
          return (
            <motion.div
              key={`circle-${i}`}
              className="absolute rounded-full"
              style={{
                left: `${10 + (i % 4) * 22}%`,
                top: `${30 + Math.floor(i / 4) * 30}%`,
                width: `${20 + i * 5}px`,
                height: `${20 + i * 5}px`,
                background: `radial-gradient(circle, ${world.color}50, transparent)`,
                boxShadow: `0 0 ${20 + i * 3}px ${world.color}50`,
              }}
              animate={{
                y: [0, -35, 0],
                x: [0, Math.random() * 20 - 10, 0],
                opacity: [0.2, 0.5, 0.2],
                scale: [1, 1.3, 1],
              }}
              transition={{
                duration: 9 + Math.random() * 3,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: i * 0.8,
              }}
            />
          );
        })}

        {/* Planet Glow Effects - Make planets pop */}
        {WORLDS.map((world, i) => (
          <motion.div
            key={`planet-glow-${i}`}
            className="absolute rounded-full blur-2xl"
            style={{
              width: '300px',
              height: '300px',
              background: `radial-gradient(circle, ${world.color}60, ${world.color}30, transparent 70%)`,
              left: `${15 + i * 30}%`,
              top: '45%',
              transform: 'translate(-50%, -50%)',
            }}
            animate={{
              scale: [1, 1.2, 1],
              opacity: [0.3, 0.5, 0.3],
            }}
            transition={{
              duration: 4 + i,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          />
        ))}
      </motion.div>

      <div className="relative z-10 max-w-7xl mx-auto px-8 py-16">
        {/* Header */}
        <div className="flex items-center justify-between mb-16">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Button
              onClick={onBack}
              variant="outline"
              className="bg-slate-900/80 backdrop-blur-md border-2 border-cyan-500/60 hover:bg-cyan-900/40 hover:border-cyan-400 text-cyan-300 font-semibold px-6 py-3 transition-all duration-300"
              style={{ 
                boxShadow: '0 0 20px rgba(0, 255, 255, 0.4), inset 0 0 20px rgba(0, 255, 255, 0.1)',
              }}
            >
              <ArrowLeft className="mr-2 h-5 w-5" />
              Back to Menu
            </Button>
          </motion.div>

          <motion.div 
            className="relative"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            {/* Enhanced Starfield around header */}
            <Starfield count={20} className="absolute -inset-24" />
            <div className="relative z-10">
            <Heading 
              title="Journey Through Light"
              className="relative z-10"
              gradient="from-cyan-300 via-purple-300 to-pink-300"
              glowColor="rgba(34,211,238,0.9)"
            />
              {/* Subtitle */}
              <motion.p
                className="text-center mt-4 text-slate-300 text-sm font-light tracking-wider"
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.5 }}
              >
                Choose your destination and begin your journey through light
              </motion.p>
            </div>
          </motion.div>

          <div className="w-40" />
        </div>

        {/* Space Travel Map - Planets with Orbital Paths */}
        <div className="relative flex items-center justify-center" style={{ minHeight: 'calc(100vh - 200px)' }}>
          {/* Curved Travel Paths removed - only keeping spaceship animation */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 100 100" preserveAspectRatio="none" style={{ zIndex: 0, overflow: 'visible' }}>
            {WORLDS.slice(0, -1).map((world, idx) => {
              const startX = (idx / (WORLDS.length - 1)) * 100;
              const endX = ((idx + 1) / (WORLDS.length - 1)) * 100;
              const nextWorld = WORLDS[idx + 1];
              const midY = 50 + (idx % 2 === 0 ? -25 : 25); // More pronounced curve
              
              return (
                <g key={world.id}>
                  {/* Path lines removed - only keeping spaceship for visual continuity */}
                  
                  {/* Spaceship icon traveling along path (invisible path used for animation only) */}
                  {nextWorld.unlocked && (
                    <g filter="url(#particleGlow)">
                      <animateMotion
                        dur="4s"
                        repeatCount="indefinite"
                        path={`M ${startX} 50 Q ${(startX + endX) / 2} ${midY} ${endX} 50`}
                      >
                        <Rocket className="w-6 h-6" style={{ fill: world.color, color: world.color }} />
                      </animateMotion>
                    </g>
                  )}
                </g>
              );
            })}
            <defs>
              {/* Only keeping particleGlow filter for spaceship - path filters removed */}
              <filter id="particleGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
          </svg>

          {/* Planets */}
          <motion.div 
            className="relative flex justify-between items-center px-4 w-full"
            animate={isTransitioning && selectedWorldId ? {
              scale: 2,
              opacity: 0,
            } : {
              scale: 1,
              opacity: 1,
            }}
            transition={{
              duration: 0.8,
              ease: 'easeIn',
            }}
          >
            {WORLDS.map((world, idx) => {
              const Icon = world.icon;
              const isHovered = hoveredPlanet === world.id;
              
              return (
                <motion.div
                  key={world.id}
                  initial={{ scale: 0, opacity: 0, y: 50 }}
                  animate={{ 
                    scale: isTransitioning && selectedWorldId === world.id ? 2.5 : 1, 
                    opacity: isTransitioning && selectedWorldId !== world.id ? 0 : 1, 
                    y: 0 
                  }}
                  transition={{ 
                    delay: idx * 0.2, 
                    type: 'spring', 
                    stiffness: 100,
                    scale: {
                      duration: 0.8,
                      ease: 'easeIn',
                    },
                  }}
                  className="flex flex-col items-center relative"
                  onMouseEnter={() => !isTransitioning && setHoveredPlanet(world.id)}
                  onMouseLeave={() => setHoveredPlanet(null)}
                >
                  {/* Planet with 3D sphere effect */}
                  <motion.button
                    onClick={() => handlePlanetClick(world.id)}
                    disabled={!world.unlocked || isTransitioning}
                    className="relative group"
                    whileHover={world.unlocked && !isTransitioning ? { 
                      scale: 1.07,
                      y: -8,
                    } : {}}
                    whileTap={world.unlocked ? { scale: 0.95 } : {}}
                    animate={world.unlocked && !isTransitioning ? {
                      y: [0, -6, 0],
                    } : {}}
                    transition={{
                      y: {
                        duration: 3,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      },
                    }}
                  >
                    {/* Multiple Orbital rings (for unlocked planets) - More dramatic */}
                    {world.unlocked && (
                      <>
                        {[1, 1.3, 1.6].map((scale, i) => (
                          <motion.div
                            key={i}
                            className="absolute rounded-full border-2"
                            style={{
                              borderColor: `${world.color}${40 - i * 10}`,
                              width: `${140 * scale}%`,
                              height: `${140 * scale}%`,
                              left: `${-20 * scale}%`,
                              top: `${-20 * scale}%`,
                              borderWidth: i === 0 ? '3px' : '2px',
                            }}
                            animate={{
                              rotate: 360,
                              opacity: [0.6, 0.8, 0.6],
                            }}
                            transition={{
                              rotate: {
                                duration: 20 + i * 5,
                                repeat: Infinity,
                                ease: 'linear',
                              },
                              opacity: {
                                duration: 3 + i,
                                repeat: Infinity,
                                ease: 'easeInOut',
                              },
                            }}
                          />
                        ))}
                      </>
                    )}

                    {/* Planet Sphere - Enhanced 3D with hover glow */}
                    <motion.div
                      className={`relative rounded-full flex items-center justify-center transition-all ${
                        world.unlocked
                          ? 'cursor-pointer'
                          : 'opacity-50 cursor-not-allowed'
                      }`}
                      style={{
                        width: '200px',
                        height: '200px',
                        background: world.unlocked
                          ? `radial-gradient(ellipse at 25% 25%, ${world.color}FF, ${world.color}DD 35%, ${world.color}BB 50%, ${world.color}88 65%, ${world.color}66 80%, ${world.color}33)`
                          : 'radial-gradient(ellipse at 25% 25%, #1e293b, #0f172a)',
                        boxShadow: hoveredPlanet === world.id && world.unlocked
                          ? `0 0 120px ${world.color}FF, 0 0 180px ${world.color}CC, 0 0 240px ${world.color}88, 0 0 300px ${world.color}44, inset -40px -40px 80px rgba(0,0,0,0.7), inset 40px 40px 80px ${world.color}90, 0 0 0 5px ${world.color}70`
                          : world.unlocked
                          ? `0 0 100px ${world.color}DD, 0 0 150px ${world.color}AA, 0 0 200px ${world.color}66, inset -35px -35px 70px rgba(0,0,0,0.6), inset 35px 35px 70px ${world.color}70, 0 0 0 4px ${world.color}50`
                          : 'none',
                        transform: 'perspective(1000px)',
                        transformStyle: 'preserve-3d',
                        filter: hoveredPlanet === world.id && world.unlocked
                          ? 'drop-shadow(0 0 30px rgba(255,255,255,0.8)) brightness(1.2)'
                          : 'none',
                      }}
                      animate={world.unlocked && !isTransitioning ? {
                        rotateY: [0, 360],
                        rotateX: [0, 15, 0, -15, 0],
                      } : {}}
                      transition={{
                        rotateY: {
                          duration: 25,
                          repeat: Infinity,
                          ease: 'linear',
                        },
                        rotateX: {
                          duration: 8,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        },
                        boxShadow: {
                          duration: 0.3,
                          ease: 'easeOut',
                        },
                        filter: {
                          duration: 0.3,
                          ease: 'easeOut',
                        },
                      }}
                    >
                      {/* Particle sparkle on hover */}
                      {hoveredPlanet === world.id && world.unlocked && !isTransitioning && (
                        <div className="absolute inset-0 pointer-events-none">
                          {[...Array(8)].map((_, i) => (
                            <motion.div
                              key={i}
                              className="absolute w-2 h-2 rounded-full"
                              style={{
                                background: world.color,
                                left: '50%',
                                top: '50%',
                                boxShadow: `0 0 10px ${world.color}`,
                              }}
                              initial={{
                                x: 0,
                                y: 0,
                                opacity: 1,
                                scale: 0,
                              }}
                              animate={{
                                x: Math.cos((i / 8) * Math.PI * 2) * 100,
                                y: Math.sin((i / 8) * Math.PI * 2) * 100,
                                opacity: [1, 0],
                                scale: [0, 1, 0],
                              }}
                              transition={{
                                duration: 0.8,
                                repeat: Infinity,
                                delay: i * 0.1,
                                ease: 'easeOut',
                              }}
                            />
                          ))}
                        </div>
                      )}
                      {/* Planet surface texture - More detailed */}
                      {world.unlocked && (
                        <>
                          {/* Craters/features */}
                          <div
                            className="absolute inset-0 rounded-full opacity-40"
                            style={{
                              background: `radial-gradient(circle at 20% 30%, transparent 25%, ${world.color}60 26%, ${world.color}60 30%, transparent 31%)`,
                            }}
                          />
                          <div
                            className="absolute inset-0 rounded-full opacity-30"
                            style={{
                              background: `radial-gradient(ellipse at 60% 70%, ${world.color}80 15%, transparent 20%)`,
                            }}
                          />
                          <div
                            className="absolute inset-0 rounded-full opacity-25"
                            style={{
                              background: `radial-gradient(circle at 80% 20%, transparent 20%, ${world.color}50 21%, transparent 22%)`,
                            }}
                          />
                          {/* Highlight for 3D effect */}
                          <div
                            className="absolute inset-0 rounded-full opacity-50"
                            style={{
                              background: `radial-gradient(ellipse at 30% 30%, rgba(255,255,255,0.3) 0%, transparent 50%)`,
                            }}
                          />
                        </>
                      )}

                      {/* Planet Icon - Enhanced with glow */}
                      <motion.div 
                        className="relative z-10"
                        animate={world.unlocked && !isTransitioning ? {
                          y: [0, -6, 0],
                          scale: [1, 1.08, 1],
                        } : {}}
                        transition={{
                          duration: 3,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                      >
                        {world.unlocked ? (
                          <div className="relative">
                            {/* Icon glow effect */}
                            <div 
                              className="absolute inset-0 rounded-full blur-xl"
                              style={{
                                background: world.color,
                                opacity: 0.4,
                                transform: 'scale(1.5)',
                              }}
                            />
                            <Icon 
                              className="w-28 h-28 text-white relative z-10 drop-shadow-2xl" 
                              style={{ 
                                filter: `drop-shadow(0 0 25px rgba(255,255,255,0.7)) drop-shadow(0 0 50px ${world.color}AA)`,
                                strokeWidth: 1.5,
                              }} 
                            />
                            {/* Sparkle effect for completed worlds */}
                            {world.stars >= world.totalStars && (
                              <motion.div
                                className="absolute -top-3 -right-3 z-20"
                                animate={{
                                  rotate: [0, 360],
                                  scale: [1, 1.3, 1],
                                }}
                                transition={{
                                  duration: 2,
                                  repeat: Infinity,
                                  ease: 'easeInOut',
                                }}
                              >
                                <Sparkles className="w-10 h-10 text-yellow-400" style={{ filter: 'drop-shadow(0 0 10px rgba(255, 193, 7, 0.8))' }} />
                              </motion.div>
                            )}
                          </div>
                        ) : (
                          <Lock className="w-28 h-28 text-slate-500" />
                        )}
                      </motion.div>

                      {/* Atmosphere glow */}
                      {world.unlocked && (
                        <motion.div
                          className="absolute inset-0 rounded-full"
                          style={{
                            background: `radial-gradient(circle, transparent 60%, ${world.color}30 80%, ${world.color}10)`,
                          }}
                          animate={{
                            scale: [1, 1.2, 1],
                            opacity: [0.6, 0.8, 0.6],
                          }}
                          transition={{
                            duration: 3,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                        />
                      )}
                    </motion.div>

                    {/* Travel indicator on hover - More dramatic */}
                    {isHovered && world.unlocked && !isTransitioning && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0 }}
                        className="absolute -top-20 left-1/2 -translate-x-1/2 pointer-events-none z-50"
                      >
                        <motion.div 
                          className="bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 backdrop-blur-md border-3 rounded-2xl px-6 py-3 shadow-[0_0_40px_rgba(34,211,238,0.8)]"
                          style={{ 
                            borderColor: world.color,
                            borderWidth: '3px',
                            boxShadow: `0 0 40px ${world.color}AA, 0 0 80px ${world.color}66, inset 0 0 20px ${world.color}22`
                          }}
                          animate={{
                            scale: [1, 1.05, 1],
                          }}
                          transition={{
                            duration: 2,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                        >
                          <div className="flex items-center gap-3 text-cyan-200 font-bold text-lg">
                            <motion.div
                              animate={{
                                rotate: [0, 15, -15, 0],
                              }}
                              transition={{
                                duration: 1,
                                repeat: Infinity,
                                ease: 'easeInOut',
                              }}
                            >
                              <Rocket className="w-6 h-6" style={{ color: world.color }} />
                            </motion.div>
                            <span className="bg-gradient-to-r from-cyan-300 to-purple-300 bg-clip-text text-transparent">
                              🚀 Launch to {world.name} 🚀
                            </span>
                          </div>
                        </motion.div>
                      </motion.div>
                    )}
                  </motion.button>

                  {/* World Info - Enhanced */}
                  <motion.div 
                    className="mt-8 text-center max-w-[180px]"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.2 + 0.3 }}
                  >
                    <h3
                      className="mb-2 font-bold text-xl tracking-wide"
                      style={{ 
                        color: world.unlocked ? world.color : '#64748b',
                        textShadow: world.unlocked ? `0 0 20px ${world.color}80` : 'none',
                      }}
                    >
                      {world.name}
                    </h3>
                    <p className="text-slate-300 text-sm leading-relaxed">{world.description}</p>
                  </motion.div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>

      </div>
    </div>
  );
}

