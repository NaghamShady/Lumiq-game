import React from 'react';
import { motion } from 'motion/react';

interface HeadingProps {
  title: string;
  subtitle?: string;
  className?: string;
  gradient?: string;
  glowColor?: string;
}

export function Heading({ 
  title, 
  subtitle, 
  className = '', 
  gradient = 'from-[#B794F4] via-[#7DD3FC] to-[#F9A8D4]',
  glowColor = 'rgba(125,211,252,0.35)'
}: HeadingProps) {
  return (
    <motion.div
      className={`relative ${className}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: 'easeOut' }}
    >
      {/* Subtle nebula glow behind title */}
      <div 
        className="absolute inset-0 -z-10 rounded-full blur-3xl opacity-50"
        style={{
          background: `radial-gradient(circle, ${glowColor}, transparent)`,
          width: '150%',
          height: '250%',
          left: '-25%',
          top: '-75%',
        }}
      />
      
      <motion.h2
        className={`text-6xl bg-gradient-to-r ${gradient} bg-clip-text text-transparent font-bold relative`}
        style={{ 
          textShadow: `0 0 40px ${glowColor}, 0 0 80px ${glowColor}, 0 2px 4px rgba(0,0,0,0.5)`,
          WebkitTextStroke: '1px rgba(255,255,255,0.1)',
        }}
      >
        {title}
      </motion.h2>
      
      {subtitle && (
        <p className="text-slate-400 text-sm mt-2">{subtitle}</p>
      )}
    </motion.div>
  );
}

