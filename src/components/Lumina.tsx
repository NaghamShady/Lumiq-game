import React from 'react';
import { motion } from 'motion/react';

interface LuminaProps {
  size?: 'small' | 'medium' | 'large';
  className?: string;
  animated?: boolean;
}

export function Lumina({ size = 'medium', className = '', animated = true }: LuminaProps) {
  const sizeMap = {
    small: 24,
    medium: 40,
    large: 64,
  };

  const pixelSize = sizeMap[size];

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center ${className}`}
      style={{ width: pixelSize, height: pixelSize }}
      animate={animated ? {
        scale: [1, 1.2, 1],
        opacity: [0.8, 1, 0.8],
      } : {}}
      transition={animated ? {
        duration: 2,
        repeat: Infinity,
        ease: 'easeInOut',
      } : {}}
    >
      {/* Outer glow */}
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{
          background: 'radial-gradient(circle, rgba(0, 255, 255, 0.4), transparent)',
          filter: 'blur(8px)',
        }}
        animate={animated ? {
          scale: [1, 1.3, 1],
          opacity: [0.5, 0.8, 0.5],
        } : {}}
        transition={animated ? {
          duration: 2,
          repeat: Infinity,
          ease: 'easeInOut',
        } : {}}
      />
      
      {/* Main light */}
      <div
        className="absolute rounded-full"
        style={{
          width: pixelSize * 0.6,
          height: pixelSize * 0.6,
          background: 'radial-gradient(circle, #00FFFF, #0066FF)',
          boxShadow: '0 0 20px rgba(0, 255, 255, 0.8), inset 0 0 10px rgba(255, 255, 255, 0.5)',
        }}
      />
      
      {/* Inner sparkle */}
      <motion.div
        className="absolute rounded-full"
        style={{
          width: pixelSize * 0.3,
          height: pixelSize * 0.3,
          background: 'radial-gradient(circle, #FFFFFF, transparent)',
        }}
        animate={animated ? {
          scale: [1, 1.5, 1],
          opacity: [0.8, 1, 0.8],
        } : {}}
        transition={animated ? {
          duration: 1.5,
          repeat: Infinity,
          ease: 'easeInOut',
        } : {}}
      />
    </motion.div>
  );
}

