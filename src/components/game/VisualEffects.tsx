import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, Star, Zap } from 'lucide-react';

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

interface VisualEffectsProps {
  targetHit: boolean;
  targetPosition: { x: number; y: number };
  showCelebration: boolean;
  stars?: number;
}

export function VisualEffects({ 
  targetHit, 
  targetPosition, 
  showCelebration,
  stars = 0 
}: VisualEffectsProps) {
  const [particles, setParticles] = useState<Particle[]>([]);
  const [screenShake, setScreenShake] = useState(0);
  const [showFireworks, setShowFireworks] = useState(false);

  // Generate particles on target hit
  useEffect(() => {
    if (targetHit && showCelebration) {
      // Create burst of particles
      const newParticles: Particle[] = [];
      const colors = ['#fbbf24', '#22d3ee', '#a855f7', '#ec4899', '#10b981'];
      
      for (let i = 0; i < 50; i++) {
        const angle = (Math.PI * 2 * i) / 50;
        const speed = 3 + Math.random() * 4;
        newParticles.push({
          id: `particle-${Date.now()}-${i}`,
          x: targetPosition.x,
          y: targetPosition.y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color: colors[Math.floor(Math.random() * colors.length)],
          size: 4 + Math.random() * 5,
          life: 1.0,
        });
      }
      
      setParticles(newParticles);
      setScreenShake(1);
      setShowFireworks(true);
      
      // Stop shake after animation
      setTimeout(() => setScreenShake(0), 600);
      setTimeout(() => setShowFireworks(false), 3000);
    }
  }, [targetHit, showCelebration, targetPosition]);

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
            vy: p.vy + 0.2, // gravity
            life: p.life - 0.02,
          }))
          .filter(p => p.life > 0)
      );
    }, 16);

    return () => clearInterval(interval);
  }, [particles.length]);

  return (
    <>
      {/* Screen shake effect with pulse */}
      <motion.div
        animate={{
          x: screenShake ? [0, -8, 8, -5, 5, 0] : 0,
          y: screenShake ? [0, 8, -8, 5, -5, 0] : 0,
          scale: screenShake ? [1, 1.02, 1] : 1,
        }}
        transition={{ duration: 0.6, ease: 'easeOut' }}
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
        }}
      />
      
      {/* Target pulse effect */}
      {targetHit && showCelebration && (
        <motion.div
          initial={{ scale: 1, opacity: 0.8 }}
          animate={{
            scale: [1, 1.5, 1.2, 1],
            opacity: [0.8, 1, 0.9, 0],
          }}
          transition={{ duration: 1, ease: 'easeOut' }}
          style={{
            position: 'absolute',
            left: targetPosition.x - 30,
            top: targetPosition.y - 30,
            width: 60,
            height: 60,
            borderRadius: '50%',
            background: 'radial-gradient(circle, rgba(251,191,36,0.6) 0%, rgba(34,211,238,0.4) 50%, transparent 100%)',
            pointerEvents: 'none',
            zIndex: 100,
          }}
        />
      )}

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

      {/* Fireworks celebration */}
      <AnimatePresence>
        {showFireworks && (
          <>
            {/* Central burst */}
            <motion.div
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [0, 1.5, 0], opacity: [1, 1, 0] }}
              exit={{ opacity: 0 }}
              style={{
                position: 'absolute',
                left: targetPosition.x,
                top: targetPosition.y,
                width: 100,
                height: 100,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(251,191,36,0.8), transparent)',
                pointerEvents: 'none',
                transform: 'translate(-50%, -50%)',
              }}
            />

            {/* Star burst effect */}
            {Array.from({ length: 8 }).map((_, i) => {
              const angle = (Math.PI * 2 * i) / 8;
              const distance = 60;
              return (
                <motion.div
                  key={`star-${i}`}
                  initial={{ scale: 0, opacity: 0, x: targetPosition.x, y: targetPosition.y }}
                  animate={{
                    scale: [0, 1, 0],
                    opacity: [1, 1, 0],
                    x: targetPosition.x + Math.cos(angle) * distance,
                    y: targetPosition.y + Math.sin(angle) * distance,
                  }}
                  transition={{ duration: 0.8, delay: i * 0.05 }}
                  style={{
                    position: 'absolute',
                    pointerEvents: 'none',
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  <Star className="w-6 h-6 text-yellow-400 fill-yellow-400" />
                </motion.div>
              );
            })}

            {/* Sparkles around target */}
            {Array.from({ length: 12 }).map((_, i) => {
              const angle = (Math.PI * 2 * i) / 12;
              const radius = 40 + Math.random() * 20;
              return (
                <motion.div
                  key={`sparkle-${i}`}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{
                    scale: [0, 1.5, 0],
                    opacity: [0, 1, 0],
                    x: targetPosition.x + Math.cos(angle) * radius,
                    y: targetPosition.y + Math.sin(angle) * radius,
                  }}
                  transition={{ duration: 1, delay: Math.random() * 0.3 }}
                  style={{
                    position: 'absolute',
                    pointerEvents: 'none',
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                </motion.div>
              );
            })}
          </>
        )}
      </AnimatePresence>

      {/* Success glow ring */}
      {targetHit && showCelebration && (
        <motion.div
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: [0, 1.5, 1.2], opacity: [1, 0.8, 0] }}
          transition={{ duration: 1 }}
          style={{
            position: 'absolute',
            left: targetPosition.x,
            top: targetPosition.y,
            width: 100,
            height: 100,
            borderRadius: '50%',
            border: '4px solid #fbbf24',
            boxShadow: '0 0 30px #fbbf24, inset 0 0 30px #fbbf24',
            pointerEvents: 'none',
            transform: 'translate(-50%, -50%)',
          }}
        />
      )}
    </>
  );
}

