import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { playSparkle, playPop } from '../../utils/sounds';

interface CrystalBatProps {
  position: { x: number; y: number };
  isHit: boolean;
  onHitComplete?: () => void;
  levelId: number;
  hp: number;
  initialX: number;
  hitColor?: string; // Color of the beam that hit (for Prism Garden)
  requiredColor?: string; // Which color is needed to defeat this bat (for Prism Garden)
  showWeaknessBadge?: boolean; // Whether to show the floating "Weak to: X" label (default: true)
}

interface Particle {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
}

export function CrystalBat({
  position,
  isHit,
  onHitComplete,
  levelId,
  hp,
  initialX,
  hitColor,
  requiredColor,
  showWeaknessBadge = true, // Default to true for backward compatibility
}: CrystalBatProps) {
  const [currentHP, setCurrentHP] = useState(hp);
  const [isDestroyed, setIsDestroyed] = useState(false);
  const [isHurt, setIsHurt] = useState(false);
  const [particles, setParticles] = useState<Particle[]>([]);
  const [showHitText, setShowHitText] = useState(false);
  const [isHitState, setIsHitState] = useState(false); // Track if bat has been hit (for red color)
  const hasProcessedHit = useRef(false); // Track if we've already processed the current hit
  
  // Animated position for levels 2-4 (slow horizontal float)
  const [animatedX, setAnimatedX] = useState(position.x);
  const [animatedY, setAnimatedY] = useState(position.y);
  
  // Idle animation: slow floating up/down
  useEffect(() => {
    if (isDestroyed || isHit) return;
    
    const startTime = Date.now();
    const startY = position.y;
    
    const animate = () => {
      const elapsed = (Date.now() - startTime) / 1000;
      const floatY = startY + Math.sin(elapsed * 1.3) * 6;
      setAnimatedY(floatY);
      
      // Horizontal movement for levels 2-4
      if (levelId >= 2 && levelId <= 4) {
        const floatX = position.x + Math.sin(elapsed * 0.8) * 40;
        setAnimatedX(floatX);
      } else {
        setAnimatedX(position.x);
      }
      
      if (!isDestroyed && !isHit) {
        requestAnimationFrame(animate);
      }
    };
    
    animate();
  }, [levelId, initialX, position.y, isDestroyed, isHit]);

  // Reset hit state when isHit becomes false (e.g., when Clear All is clicked)
  useEffect(() => {
    if (!isHit && isHitState) {
      // Reset all hit-related states when level is cleared
      setIsHitState(false);
      setIsDestroyed(false);
      setIsHurt(false);
      setCurrentHP(hp);
      setParticles([]);
      setShowHitText(false);
      hasProcessedHit.current = false; // Reset the hit processing flag
    }
  }, [isHit, isHitState, hp]);

  // Handle hit
  useEffect(() => {
    // Only process hit once per isHit change
    if (isHit && !isDestroyed && !hasProcessedHit.current) {
      hasProcessedHit.current = true; // Mark as processed
      
      if (currentHP > 1) {
        // Hurt animation (for boss bat with 2 HP)
        setIsHurt(true);
        setCurrentHP(currentHP - 1);
        playPop();
        
        setTimeout(() => {
          setIsHurt(false);
        }, 200);
      } else {
        // Hit animation - change to red and stay visible
        setIsHitState(true); // Mark as hit to change color to red
        playSparkle();
        
        // Create particle burst
        const newParticles: Particle[] = [];
        const colors = ['#8cecff', '#c49bff', '#7BE0FF', '#a855f7', '#ec4899'];
        
        for (let i = 0; i < 16; i++) {
          const angle = (Math.PI * 2 * i) / 16;
          const speed = 2 + Math.random() * 3;
          newParticles.push({
            id: `particle-${Date.now()}-${i}`,
            x: animatedX,
            y: animatedY,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            color: colors[Math.floor(Math.random() * colors.length)],
            size: 3 + Math.random() * 4,
            life: 1.0,
          });
        }
        
        setParticles(newParticles);
        setShowHitText(true);
        
        // Show hit text briefly
        setTimeout(() => {
          setShowHitText(false);
        }, 800);
        
        // Call onHitComplete immediately so UI updates fast
        onHitComplete?.();
      }
    }
    
    // Reset flag when isHit becomes false
    if (!isHit) {
      hasProcessedHit.current = false;
    }
  }, [isHit, currentHP, isDestroyed, animatedX, animatedY, onHitComplete]);

  // Animate particles
  useEffect(() => {
    if (particles.length === 0) return;

    const interval = setInterval(() => {
      setParticles(prev => 
        prev
          .map(p => ({
            ...p,
            x: p.x + p.vx,
            y: p.y + p.vy,
            vy: p.vy + 0.15, // gravity
            life: p.life - 0.03,
          }))
          .filter(p => p.life > 0)
      );
    }, 16);

    return () => clearInterval(interval);
  }, [particles.length]);

  // Always show the bat - never hide it, just change color to red when hit
  // const shouldShowBat = !isDestroyed || particles.length > 0;
  // if (!shouldShowBat) {
  //   return null; // Bat is gone
  // }

  const currentX = animatedX;
  const currentY = animatedY;

  return (
    <>
      {/* Outer pulsing ring - always visible */}
      <motion.div
        className="absolute z-[99] pointer-events-none"
        style={{
          left: currentX - 50,
          top: currentY - 50,
          width: '100px',
          height: '100px',
        }}
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.4, 0.7, 0.4],
        }}
        transition={{
          duration: 2,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
      >
        <div 
          className="w-full h-full rounded-full border-2"
          style={{
            borderColor: isHitState ? '#ff4444' : '#8cecff',
            boxShadow: isHitState 
              ? '0 0 30px rgba(255, 68, 68, 0.8), 0 0 60px rgba(255, 68, 68, 0.4)'
              : '0 0 20px rgba(140, 236, 255, 0.6), 0 0 40px rgba(140, 236, 255, 0.3)',
          }}
        />
      </motion.div>

      {/* Required Color Label (for Prism Garden) - can be disabled via prop */}
      {showWeaknessBadge && requiredColor && !isHit && (
        <motion.div
          className="absolute z-[101] pointer-events-none"
          style={{
            left: currentX - 60,
            top: currentY - 70,
          }}
          animate={{
            y: [0, -5, 0],
            opacity: [0.9, 1, 0.9],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        >
          <div 
            className="px-3 py-1.5 rounded-full text-xs font-bold backdrop-blur-md border-2 shadow-lg whitespace-nowrap"
            style={{
              backgroundColor: `${requiredColor}30`,
              borderColor: requiredColor,
              color: '#ffffff',
              textShadow: `0 0 8px ${requiredColor}, 0 0 12px ${requiredColor}`,
              boxShadow: `0 0 15px ${requiredColor}80, 0 0 25px ${requiredColor}40`,
            }}
          >
            Weak to: {(() => {
              const colorNames: Record<string, string> = {
                '#ff0000': 'Red',
                '#ff8800': 'Orange', 
                '#ffff00': 'Yellow',
                '#00ff00': 'Green',
                '#0088ff': 'Blue',
                '#8800ff': 'Violet',
              };
              return colorNames[requiredColor.toLowerCase()] || 'Light';
            })()}
          </div>
        </motion.div>
      )}

      {/* Crystal Bat Sprite */}
      <motion.div
        className="absolute z-[100] pointer-events-none"
        style={{
          left: currentX - 40, // Adjusted for larger size (80px / 2)
          top: currentY - 40,
        }}
        animate={{
          scale: isHitState 
            ? [1, 1.5, 1.3, 1.2, 1.1, 1] // Scale up on hit, then settle
            : isHurt 
            ? [1, 1.3, 1] 
            : [1, 1.1, 1], // Slightly larger breathing animation
          opacity: 1, // Always fully visible
          x: isHurt ? [0, -5, 5, -3, 3, 0] : 0,
          y: isHurt ? [0, 5, -5, 3, -3, 0] : 0,
        }}
        transition={{
          scale: isHitState 
            ? { duration: 0.8, times: [0, 0.1, 0.3, 0.5, 0.7, 1] } // Smooth scale on hit
            : isHurt
            ? { duration: 0.2 }
            : { duration: 1.5, repeat: Infinity, ease: 'easeInOut' },
          opacity: {},
          x: isHurt ? { duration: 0.2 } : {},
          y: isHurt ? { duration: 0.2 } : {},
        }}
      >
        {/* MASSIVE white flash on hit - EXTREMELY VISIBLE */}
        {isHit && currentHP === 1 && !isHitState && (
          <motion.div
            initial={{ opacity: 0, scale: 1 }}
            animate={{ 
              opacity: [0, 1, 0.8, 0],
              scale: [1, 2.5, 2, 1.5]
            }}
            transition={{ duration: 0.6 }}
            className="absolute inset-0 rounded-full bg-white"
            style={{ 
              filter: 'blur(20px)',
              zIndex: 20,
              left: '-50%',
              top: '-50%',
              width: '200%',
              height: '200%',
            }}
          />
        )}
        
        {/* Red glow when hit - stays visible */}
        {isHitState && (
          <motion.div
            initial={{ opacity: 0, scale: 1 }}
            animate={{ 
              opacity: [0, 0.8, 0.6],
              scale: [1, 1.5, 1.2]
            }}
            transition={{ duration: 0.5 }}
            className="absolute inset-0 rounded-full bg-red-500"
            style={{ 
              filter: 'blur(15px)',
              zIndex: 15,
              left: '-30%',
              top: '-30%',
              width: '160%',
              height: '160%',
            }}
          />
        )}
        
        {/* Red flash on hurt (boss bat) */}
        {isHurt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.8, 0] }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 rounded-full bg-red-500"
            style={{ filter: 'blur(6px)' }}
          />
        )}

        {/* Bat Body - Crystal-like shape - Made larger and more visible */}
        <svg
          width="80"
          height="80"
          viewBox="0 0 64 64"
          className="relative"
          style={{
            filter: (() => {
              // If hit with a specific color (Prism Garden), glow in that color
              if (hitColor && isHitState) {
                return `drop-shadow(0 0 15px ${hitColor}) drop-shadow(0 0 30px ${hitColor})`;
              }
              // Default red glow when hit (non-Prism Garden)
              if (isHitState) {
                return 'drop-shadow(0 0 15px rgba(255, 68, 68, 1)) drop-shadow(0 0 30px rgba(255, 68, 68, 0.6))';
              }
              // Default cyan/purple idle glow
              return 'drop-shadow(0 0 12px rgba(140, 236, 255, 0.9)) drop-shadow(0 0 24px rgba(140, 236, 255, 0.5))';
            })(),
          }}
        >
          <defs>
            {/* Shimmer gradient for wings */}
            <linearGradient id="wingShimmer" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8cecff" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#c49bff" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#8cecff" stopOpacity="0.9" />
            </linearGradient>
            
            {/* Red shimmer gradient for wings when hit */}
            <linearGradient id="redWingShimmer" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ff6666" stopOpacity="0.9" />
              <stop offset="50%" stopColor="#ff4444" stopOpacity="0.7" />
              <stop offset="100%" stopColor="#ff6666" stopOpacity="0.9" />
            </linearGradient>
            
            {/* Glow filter - Enhanced for better visibility */}
            <filter id="batGlow">
              <feGaussianBlur stdDeviation="3" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Wing shimmer animation */}
          <motion.g
            animate={{
              opacity: [0.9, 1.14, 0.9],
            }}
            transition={{
              duration: 3.8,
              repeat: Infinity,
              ease: 'easeInOut',
            }}
          >
            {/* Left wing (crystal triangle) - RED when hit - Made more visible */}
            <polygon
              points="20,32 10,20 20,10"
              fill={isHitState ? "url(#redWingShimmer)" : "url(#wingShimmer)"}
              stroke={isHitState ? "#ff4444" : "#8cecff"}
              strokeWidth="2.5"
              opacity="0.95"
              filter="url(#batGlow)"
            />
            
            {/* Right wing (crystal triangle) - RED when hit - Made more visible */}
            <polygon
              points="44,32 54,20 44,10"
              fill={isHitState ? "url(#redWingShimmer)" : "url(#wingShimmer)"}
              stroke={isHitState ? "#ff4444" : "#8cecff"}
              strokeWidth="2.5"
              opacity="0.95"
              filter="url(#batGlow)"
            />
          </motion.g>

          {/* Body (rounded blob) - RED when hit - Made more visible */}
          <ellipse
            cx="32"
            cy="32"
            rx="12"
            ry="16"
            fill={isHitState ? "#8b0000" : "#4a148c"}
            stroke={isHitState ? "#ff4444" : "#8cecff"}
            strokeWidth="3"
            opacity="1"
            filter="url(#batGlow)"
          />

          {/* Eyes (glowing) - RED when hit - Made brighter */}
          <circle
            cx="28"
            cy="30"
            r="3"
            fill={isHitState ? "#ff6666" : "#8cecff"}
            opacity="1"
          />
          <circle
            cx="36"
            cy="30"
            r="3"
            fill={isHitState ? "#ff6666" : "#8cecff"}
            opacity="1"
          />
          
          {/* Eye glow - RED when hit - Made stronger */}
          <circle
            cx="28"
            cy="30"
            r="6"
            fill={isHitState ? "#ff6666" : "#8cecff"}
            opacity={isHitState ? "0.6" : "0.5"}
            style={{ filter: 'blur(3px)' }}
          />
          <circle
            cx="36"
            cy="30"
            r="6"
            fill={isHitState ? "#ff6666" : "#8cecff"}
            opacity={isHitState ? "0.6" : "0.5"}
            style={{ filter: 'blur(3px)' }}
          />
        </svg>

        {/* Strong pulsing glow halo - RED when hit, stays visible */}
        <motion.div
          animate={{
            opacity: isHitState 
              ? [0.9, 1, 0.95] // Bright red glow when hit
              : [0.7, 1, 0.7], // Stronger pulsing when not hit
            scale: isHitState
              ? [1.3, 1.5, 1.3] // Larger when hit
              : [1.2, 1.4, 1.2], // More pronounced pulsing
          }}
          transition={{
            duration: isHitState ? 1.5 : 1.2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background: isHitState
              ? 'radial-gradient(circle, rgba(255, 68, 68, 1), rgba(255, 102, 102, 0.8), rgba(255, 68, 68, 0.4), transparent)'
              : 'radial-gradient(circle, rgba(140, 236, 255, 0.9), rgba(196, 155, 255, 0.6), rgba(140, 236, 255, 0.3), transparent)',
            filter: 'blur(15px)',
            transform: 'translate(-50%, -50%)',
            left: '50%',
            top: '50%',
            width: isHitState ? '180%' : '160%',
            height: isHitState ? '180%' : '160%',
            boxShadow: isHitState
              ? '0 0 40px rgba(255, 68, 68, 0.8), 0 0 80px rgba(255, 68, 68, 0.4)'
              : '0 0 30px rgba(140, 236, 255, 0.8), 0 0 60px rgba(140, 236, 255, 0.4)',
          }}
        />
        
        {/* Additional outer glow ring for extra visibility */}
        <motion.div
          animate={{
            opacity: [0.3, 0.6, 0.3],
            scale: [1, 1.2, 1],
          }}
          transition={{
            duration: 2,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background: isHitState
              ? 'radial-gradient(circle, transparent, rgba(255, 68, 68, 0.3), transparent)'
              : 'radial-gradient(circle, transparent, rgba(140, 236, 255, 0.4), transparent)',
            filter: 'blur(8px)',
            transform: 'translate(-50%, -50%)',
            left: '50%',
            top: '50%',
            width: '200%',
            height: '200%',
            border: `2px solid ${isHitState ? 'rgba(255, 68, 68, 0.5)' : 'rgba(140, 236, 255, 0.5)'}`,
          }}
        />
      </motion.div>

      {/* Hit text pop-up */}
      <AnimatePresence>
        {showHitText && (
          <motion.div
            initial={{ opacity: 0, y: 0, scale: 0.8 }}
            animate={{ opacity: 1, y: -60, scale: 1 }}
            exit={{ opacity: 0, y: -80, scale: 0.8 }}
            className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap pointer-events-none z-50"
            style={{
              left: currentX,
              top: currentY - 60,
              textShadow: '0 0 20px rgba(140, 236, 255, 1), 0 0 40px rgba(196, 155, 255, 0.8)',
            }}
          >
            <div className="text-2xl font-bold bg-gradient-to-r from-[#8cecff] to-[#c49bff] bg-clip-text text-transparent">
              Direct Hit! +200 XP ✨
            </div>
            <div className="text-sm text-cyan-300 mt-1 text-center">
              Shadow Eater dispersed!
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Particle burst */}
      <AnimatePresence>
        {particles.map(particle => (
          <motion.div
            key={particle.id}
            initial={{ opacity: 1, scale: 1 }}
            animate={{
              x: particle.x,
              y: particle.y,
              opacity: particle.life,
              scale: particle.life,
            }}
            exit={{ opacity: 0 }}
            style={{
              position: 'absolute',
              width: particle.size,
              height: particle.size,
              borderRadius: '50%',
              backgroundColor: particle.color,
              boxShadow: `0 0 ${particle.size * 2}px ${particle.color}`,
              pointerEvents: 'none',
              left: -particle.size / 2,
              top: -particle.size / 2,
            }}
          />
        ))}
      </AnimatePresence>
    </>
  );
}
