import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';

interface GridCanvasProps {
  zoom?: number;
  showRuler?: boolean;
  majorEvery?: number;
  reduceMotion?: boolean;
  highContrast?: boolean;
  onGridIntersectionHover?: (x: number, y: number) => void;
  snapRadius?: number;
  draggingElement?: { x: number; y: number } | null;
}

export function GridCanvas({
  zoom = 1,
  showRuler = false,
  majorEvery = 5,
  reduceMotion = false,
  highContrast = false,
  onGridIntersectionHover,
  snapRadius = 60,
  draggingElement = null,
}: GridCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [hoveredIntersection, setHoveredIntersection] = useState<{ x: number; y: number } | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [nearestMajorLine, setNearestMajorLine] = useState<{ x?: number; y?: number } | null>(null);
  const [stars, setStars] = useState<Array<{ x: number; y: number; size: number; opacity: number; vx: number; vy: number }>>([]);

  const gridSize = 24 * zoom;
  const majorSpacing = gridSize * majorEvery;

  // Initialize parallax stars
  useEffect(() => {
    if (reduceMotion) return;
    
    const starCount = 20;
    const newStars = Array.from({ length: starCount }, () => ({
      x: Math.random() * 100,
      y: Math.random() * 100,
      size: 2 + Math.random(),
      opacity: 0.2 + Math.random() * 0.3,
      vx: (Math.random() - 0.5) * 0.01,
      vy: (Math.random() - 0.5) * 0.01,
    }));
    setStars(newStars);

    const interval = setInterval(() => {
      setStars(prev => prev.map(star => ({
        ...star,
        x: (star.x + star.vx + 100) % 100,
        y: (star.y + star.vy + 100) % 100,
      })));
    }, 100);

    return () => clearInterval(interval);
  }, [reduceMotion]);

  // Find snap points near dragging element
  const getSnapPoints = () => {
    if (!draggingElement) return [];
    
    const points: Array<{ x: number; y: number }> = [];
    const centerX = Math.round(draggingElement.x / gridSize) * gridSize;
    const centerY = Math.round(draggingElement.y / gridSize) * gridSize;
    
    const radius = snapRadius;
    const cells = Math.ceil(radius / gridSize);
    
    for (let dx = -cells; dx <= cells; dx++) {
      for (let dy = -cells; dy <= cells; dy++) {
        const x = centerX + dx * gridSize;
        const y = centerY + dy * gridSize;
        const dist = Math.sqrt(
          Math.pow(x - draggingElement.x, 2) + 
          Math.pow(y - draggingElement.y, 2)
        );
        if (dist <= radius) {
          points.push({ x, y });
        }
      }
    }
    
    return points.slice(0, 5); // Limit to 5 closest points
  };

  const snapPoints = getSnapPoints();

  // Draw grid with animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const drawGrid = () => {
      // Use parent container dimensions to ensure full coverage
      const parent = canvas.parentElement;
      const width = canvas.width = parent ? parent.offsetWidth : canvas.offsetWidth || 800;
      const height = canvas.height = parent ? parent.offsetHeight : canvas.offsetHeight || 600;

      ctx.clearRect(0, 0, width, height);

    // Nebula background gradient (darker in high contrast for better visibility)
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    if (highContrast) {
      gradient.addColorStop(0, '#000000');
      gradient.addColorStop(0.3, '#0a0a0a');
      gradient.addColorStop(0.6, '#050505');
      gradient.addColorStop(1, '#000000');
    } else {
      gradient.addColorStop(0, '#0B1526');
      gradient.addColorStop(0.3, '#1a1f3a');
      gradient.addColorStop(0.6, '#0f1b2e');
      gradient.addColorStop(1, '#0B1526');
    }
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Draw parallax stars (nebula particles)
    if (!reduceMotion) {
      stars.forEach(star => {
        ctx.fillStyle = `rgba(123, 224, 255, ${star.opacity * 0.3})`;
        ctx.beginPath();
        ctx.arc(
          (star.x / 100) * width,
          (star.y / 100) * height,
          star.size,
          0,
          Math.PI * 2
        );
        ctx.fill();
      });
    }

    // Mid-visibility playful grid with gentle animation
    const playTime = reduceMotion ? 0 : performance.now() / 3500; // Slow, playful pulse
    const playOffset = Math.sin(playTime) * 0.15; // Gentle pulse
    
    // Draw minor grid lines - mid visibility, playful (much darker in high contrast)
    ctx.strokeStyle = highContrast 
      ? `rgba(100, 100, 100, ${0.6 + playOffset * 0.1})` // Much more visible grid in high contrast
      : `hsl(200 80% 60% / ${0.12 + playOffset * 0.03})`; // Mid opacity
    ctx.lineWidth = highContrast ? 2 : 1;
    ctx.shadowBlur = highContrast ? 4 : (4 + playOffset * 1.5);
    ctx.shadowColor = highContrast 
      ? `rgba(150, 150, 150, ${0.4})` // More visible shadow in high contrast
      : `rgba(123, 224, 255, ${0.25 + playOffset * 0.08})`; // Mid glow
    
    // Draw vertical lines with playful dotted pattern
    for (let x = 0; x <= width + gridSize; x += gridSize) {
      ctx.setLineDash([3, 5]); // Dotted pattern for playful look
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    
    // Draw horizontal lines with playful dotted pattern
    for (let y = 0; y <= height + gridSize; y += gridSize) {
      ctx.setLineDash([3, 5]); // Dotted pattern
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    
    ctx.setLineDash([]); // Reset

    // Draw major grid lines - more visible but still playful
    const majorPlayTime = reduceMotion ? 0 : performance.now() / 3000;
    const majorPlayOffset = Math.cos(majorPlayTime) * 0.18;
    
    ctx.shadowBlur = highContrast ? 6 : (8 + majorPlayOffset * 2);
    ctx.shadowColor = highContrast 
      ? `rgba(200, 200, 200, ${0.5})`
      : `rgba(123, 224, 255, ${0.4 + majorPlayOffset * 0.12})`;
    ctx.strokeStyle = highContrast 
      ? `rgba(150, 150, 150, ${0.8 + majorPlayOffset * 0.15})` // Much more visible major lines in high contrast
      : `hsl(200 80% 60% / ${0.22 + majorPlayOffset * 0.06})`; // Mid opacity
    ctx.lineWidth = highContrast ? 3 : 1.5; // Much thicker in high contrast
    
    // Draw vertical major lines with playful dashed pattern
    for (let x = 0; x <= width + majorSpacing; x += majorSpacing) {
      ctx.setLineDash([5, 7]); // Dashed for playful look
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    
    // Draw horizontal major lines with playful dashed pattern
    for (let y = 0; y <= height + majorSpacing; y += majorSpacing) {
      ctx.setLineDash([5, 7]); // Dashed
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    
    ctx.setLineDash([]); // Reset

    // Reset shadow
    ctx.shadowBlur = 0;
    ctx.shadowColor = 'transparent';

    // Draw snap dots
    if (draggingElement && snapPoints.length > 0) {
      snapPoints.forEach(point => {
        ctx.fillStyle = 'rgba(123, 224, 255, 0.4)';
        ctx.beginPath();
        ctx.arc(point.x, point.y, 3, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.strokeStyle = 'rgba(123, 224, 255, 0.6)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(point.x, point.y, 6, 0, Math.PI * 2);
        ctx.stroke();
      });
    }

    // Draw hovered intersection highlight
    if (hoveredIntersection) {
      ctx.fillStyle = 'rgba(123, 224, 255, 0.2)';
      ctx.beginPath();
      ctx.arc(hoveredIntersection.x, hoveredIntersection.y, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw ruler line and coordinates
    if (showRuler && cursorPos) {
      // Find nearest major line
      const nearestX = Math.round(cursorPos.x / majorSpacing) * majorSpacing;
      const nearestY = Math.round(cursorPos.y / majorSpacing) * majorSpacing;
      
      // Draw ruler line to nearest major line
      const distX = Math.abs(cursorPos.x - nearestX);
      const distY = Math.abs(cursorPos.y - nearestY);
      
      if (distX < distY) {
        // Vertical line
        ctx.strokeStyle = 'rgba(123, 224, 255, 0.5)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cursorPos.x, cursorPos.y);
        ctx.lineTo(cursorPos.x, nearestY);
        ctx.stroke();
        ctx.setLineDash([]);
        setNearestMajorLine({ y: nearestY });
      } else {
        // Horizontal line
        ctx.strokeStyle = 'rgba(123, 224, 255, 0.5)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(cursorPos.x, cursorPos.y);
        ctx.lineTo(nearestX, cursorPos.y);
        ctx.stroke();
        ctx.setLineDash([]);
        setNearestMajorLine({ x: nearestX });
      }
    }
    }; // End of drawGrid function
    
    // Start animation loop
    if (!reduceMotion) {
      const animate = () => {
        drawGrid();
        animationFrameId = requestAnimationFrame(animate);
      };
      animate();
    } else {
      drawGrid();
    }
    
    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [gridSize, majorSpacing, hoveredIntersection, cursorPos, showRuler, draggingElement, snapPoints, reduceMotion, stars]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    setCursorPos({ x, y });

    // Find nearest grid intersection
    const gridX = Math.round(x / gridSize) * gridSize;
    const gridY = Math.round(y / gridSize) * gridSize;
    const dist = Math.sqrt(Math.pow(x - gridX, 2) + Math.pow(y - gridY, 2));

    if (dist < 10) {
      setHoveredIntersection({ x: gridX, y: gridY });
      if (onGridIntersectionHover) {
        onGridIntersectionHover(gridX, gridY);
      }
    } else {
      setHoveredIntersection(null);
    }
  };

  const handleMouseLeave = () => {
    setHoveredIntersection(null);
    setCursorPos(null);
  };

  return (
    <div className="absolute inset-0 pointer-events-none">
      {/* Parallax stars background */}
      {!reduceMotion && (
        <div className="absolute inset-0">
          {stars.map((star, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full"
              style={{
                left: `${star.x}%`,
                top: `${star.y}%`,
                width: `${star.size}px`,
                height: `${star.size}px`,
                background: 'rgba(123, 224, 255, 0.6)',
                opacity: star.opacity,
              }}
              animate={{
                opacity: [star.opacity, star.opacity * 0.5, star.opacity],
              }}
              transition={{
                duration: 40 + Math.random() * 40,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>
      )}

      {/* Grid canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 w-full h-full"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        style={{ 
          pointerEvents: showRuler || draggingElement ? 'auto' : 'none',
          width: '100%',
          height: '100%',
        }}
      />

      {/* Ruler coordinates display */}
      {showRuler && cursorPos && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute pointer-events-none z-50"
          style={{
            left: cursorPos.x + 15,
            top: cursorPos.y - 30,
            background: 'rgba(11, 21, 38, 0.9)',
            border: '1px solid rgba(123, 224, 255, 0.5)',
            borderRadius: '6px',
            padding: '4px 8px',
            fontFamily: 'monospace',
            fontVariantNumeric: 'tabular-nums' as any,
          }}
        >
          <div className="text-xs text-cyan-300">
            X: {Math.round(cursorPos.x / gridSize)} Y: {Math.round(cursorPos.y / gridSize)}
          </div>
          {nearestMajorLine && (
            <div className="text-xs text-cyan-400 opacity-70">
              {nearestMajorLine.x !== undefined && `Major X: ${Math.round(nearestMajorLine.x / gridSize)}`}
              {nearestMajorLine.y !== undefined && `Major Y: ${Math.round(nearestMajorLine.y / gridSize)}`}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}

