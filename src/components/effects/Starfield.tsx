import React, { useEffect, useState } from 'react';

interface StarfieldProps {
  count?: number;
  className?: string;
  paused?: boolean;
}

export function Starfield({ count = 15, className = '', paused = false }: StarfieldProps) {
  const [stars, setStars] = useState<Array<{ x: number; y: number; size: number; delay: number; duration: number }>>([]);

  useEffect(() => {
    const newStars = Array.from({ length: count }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: Math.random() * 2 + 0.5,
      delay: Math.random() * 1.6,
      duration: 0.8 + Math.random() * 0.8, // 0.8-1.6s
    }));
    setStars(newStars);
  }, [count]);

  return (
    <div className={`absolute inset-0 pointer-events-none ${className}`}>
      {stars.map((star, i) => (
        <div
          key={i}
          className="absolute rounded-full bg-white"
          style={{
            left: `${star.x}%`,
            top: `${star.y}%`,
            width: `${star.size}px`,
            height: `${star.size}px`,
            opacity: 0.35,
            animation: paused ? 'none' : `twinkle ${star.duration}s ease-in-out infinite`,
            animationDelay: `${star.delay}s`,
          }}
        />
      ))}
      <style>{`
        @keyframes twinkle {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.2); }
        }
      `}</style>
    </div>
  );
}

