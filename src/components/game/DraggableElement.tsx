import React, { useRef, useState, useEffect } from 'react';
import { useDrag } from 'react-dnd';
import { Move } from 'lucide-react';
import { motion } from 'motion/react';
import { Point, snapAngleToIncrement } from '../../utils/physics';
import { getMaterialFromN, getBeamIntensity } from '../../utils/materialStyles';

export interface DraggableElementProps {
  id: string;
  type: 'mirror' | 'lens' | 'prism' | 'block';
  position: { x: number; y: number };
  angle: number;
  element?: any; // Full element object for accessing properties like refractiveIndex
  onMove?: (id: string, position: Point) => void;
  onRemove?: (id: string) => void;
  onSelect?: (id: string) => void;
  isSelected?: boolean;
  isPlaced?: boolean;
  isHit?: boolean; // Green pulse when beam hits this element
  isMissed?: boolean; // Red flash when element doesn't intersect beam
  targetHit?: boolean; // True when target is reached (for success pulse)
  hideVisual?: boolean; // If true, render invisible but keep interactions (for Prism Garden)
  key?: string | number; // React key prop (ignored by component)
}

const elementStyles = {
  mirror: {
    gradient: 'from-slate-300 via-white to-slate-300',
    shadow: 'shadow-[0_0_20px_rgba(255,255,255,0.8)]',
    emoji: '🪞',
    color: '#e2e8f0',
  },
  lens: {
    gradient: 'from-purple-400 via-purple-200 to-purple-400',
    shadow: 'shadow-[0_0_20px_rgba(168,85,247,0.6)]',
    emoji: '🔍',
    color: '#a855f7',
  },
  prism: {
    gradient: 'from-pink-400 via-cyan-300 to-yellow-400',
    shadow: 'shadow-[0_0_20px_rgba(236,72,153,0.6)]',
    emoji: '🌈',
    color: '#ec4899',
  },
  block: {
    gradient: 'from-slate-600 via-slate-400 to-slate-600',
    shadow: 'shadow-[0_0_15px_rgba(100,116,139,0.5)]',
    emoji: '🧊',
    color: '#64748b',
  },
};

export function DraggableElement({
  id,
  type,
  position,
  angle,
  element,
  onMove = () => {},
  onRemove = () => {},
  onSelect = () => {},
  isSelected = false,
  isPlaced,
  isHit = false,
  isMissed = false,
  targetHit = false,
  hideVisual = false,
}: DraggableElementProps) {
  const elementRef = useRef<HTMLDivElement>(null);
  
  // Pointer-based drag state for placed elements
  const [isDraggingLocal, setIsDraggingLocal] = useState(false);
  const dragStartPointerRef = useRef<Point | null>(null);
  const dragStartPositionRef = useRef<Point | null>(null);
  const hasMovedRef = useRef(false); // Track if pointer moved (to distinguish click from drag)

  // React-dnd for toolbar elements only
  const [{ isDragging: isDraggingToolbar }, drag] = useDrag(() => ({
    type: 'optical-element',
    item: () => {
      return { id, type, position, angle, isPlaced: false };
    },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }), [id, type, position, angle]);

  // Pointer-based drag handlers for placed elements
  useEffect(() => {
    if (!isPlaced || !isDraggingLocal) return;

    const handlePointerMove = (e: PointerEvent) => {
      if (!dragStartPointerRef.current || !dragStartPositionRef.current) return;
      
      const dx = e.clientX - dragStartPointerRef.current.x;
      const dy = e.clientY - dragStartPointerRef.current.y;
      
      // If moved more than 5px, consider it a drag (not a click)
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
        hasMovedRef.current = true;
      }
      
      const newX = dragStartPositionRef.current.x + dx;
      const newY = dragStartPositionRef.current.y + dy;
      
      onMove(id, { x: newX, y: newY });
    };

    const handlePointerUp = (e: PointerEvent) => {
      // If we didn't move, treat it as a click (select)
      if (!hasMovedRef.current) {
        onSelect(id);
      }
      
      setIsDraggingLocal(false);
      dragStartPointerRef.current = null;
      dragStartPositionRef.current = null;
      hasMovedRef.current = false;
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
    };
  }, [isPlaced, isDraggingLocal, id, onMove, onSelect]);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (!isPlaced) return;
    
    e.stopPropagation();
    setIsDraggingLocal(true);
    hasMovedRef.current = false;
    dragStartPointerRef.current = { x: e.clientX, y: e.clientY };
    dragStartPositionRef.current = { x: position.x, y: position.y };
  };

  const style = elementStyles[type];

  const renderInvisiblePrismShell = () => {
    // Calculate prism size from element properties to ensure full coverage
    const material = element?.properties?.prismMaterial || 'crown';
    const apexAngle = element?.properties?.apexAngleDeg || 60;
    const width = element?.properties?.prismWidth || 120;
    const halfApex = (apexAngle * Math.PI / 180) / 2;
    const baseHalfWidth = (width * 0.5) * Math.tan(halfApex);
    const height = width * 0.5;
    const viewBoxSize = Math.max(width, baseHalfWidth * 2) + 20;
    const shellSize = Math.max(120, viewBoxSize); // Ensure shell is large enough
    
    return (
      <motion.div
        ref={elementRef}
        initial={{ scale: 0, opacity: 0 }}
        animate={{
          scale: isDraggingLocal ? 1.05 : 1,
          opacity: 0,
        }}
        exit={{ scale: 0, opacity: 0 }}
        style={{
          position: 'absolute',
          left: position.x - shellSize / 2,
          top: position.y - shellSize / 2,
          width: shellSize,
          height: shellSize,
          zIndex: isDraggingLocal ? 50 : isSelected ? 20 : 10,
          pointerEvents: 'auto',
          background: 'transparent',
          cursor: isDraggingLocal ? 'grabbing' : 'grab',
        }}
        transition={{ 
          scale: { duration: isDraggingLocal ? 0 : 0.1, ease: 'easeOut' },
          opacity: { duration: isDraggingLocal ? 0 : 0.1, ease: 'easeOut' },
        }}
        onPointerDown={handlePointerDown}
        onClick={(e) => {
          e.stopPropagation();
          if (!hasMovedRef.current) {
            onSelect(id);
          }
        }}
      />
    );
  };

  if (!isPlaced) {
    // Toolbar version - uses react-dnd
    return (
      <div
        ref={(node) => {
          if (node) {
            drag(node);
          }
        }}
        className={`cursor-grab active:cursor-grabbing p-4 rounded-lg bg-gradient-to-r ${style.gradient} ${style.shadow} border-2 border-white/30 hover:scale-105 transition-transform ${
          isDraggingToolbar ? 'opacity-50' : 'opacity-100'
        }`}
      >
        <div className="text-center">
          <span className="text-3xl select-none">{style.emoji}</span>
          <p className="text-xs mt-1 text-slate-700 capitalize">{type}</p>
        </div>
      </div>
    );
  }

  const isPrism = type === 'prism';

  if (isPrism && hideVisual) {
    return renderInvisiblePrismShell();
  }

  // Placed on canvas version - uses pointer-based drag
  return (
    <motion.div
      ref={elementRef}
      initial={{ scale: 0, opacity: 0 }}
      animate={{ 
        scale: isDraggingLocal ? 1.05 : 1, 
        opacity: hideVisual
          ? (isPrism ? 0.35 : 0)
          : isDraggingLocal ? 0.85 : 1,
      }}
      style={{
        position: 'absolute',
        left: position.x - 40,
        top: position.y - 40,
        zIndex: isDraggingLocal ? 50 : isSelected ? 20 : 10,
        pointerEvents: 'auto',
        cursor: isDraggingLocal ? 'grabbing' : 'grab',
      }}
      exit={{ scale: 0, opacity: 0 }}
      transition={{ 
        scale: { duration: isDraggingLocal ? 0 : 0.15, ease: 'easeOut' },
        opacity: { duration: isDraggingLocal ? 0 : 0.15, ease: 'easeOut' },
      }}
      onPointerDown={handlePointerDown}
      onClick={(e) => {
        e.stopPropagation();
        if (!hasMovedRef.current) {
          onSelect(id);
        }
      }}
      className={`${type === 'lens' ? 'cursor-zoom-in' : type === 'prism' ? 'cursor-grab active:cursor-grabbing' : 'cursor-nw-resize'} ${isDraggingLocal ? 'shadow-[0_0_40px_rgba(168,85,247,0.8)]' : ''}`}
    >
      <motion.div 
        className="relative group"
        animate={{ rotate: angle }}
        transition={{ 
          duration: 0.2, 
          ease: 'easeOut',
          type: 'spring',
          stiffness: 300,
          damping: 30,
        }}
        style={{ 
          transformOrigin: 'center center',
          width: hideVisual && type === 'prism' ? '140px' : undefined,
          height: hideVisual && type === 'prism' ? '140px' : undefined,
          pointerEvents: 'auto',
        }}
      >
        {type === 'prism' && (() => {
          const material = element?.properties?.prismMaterial || 'crown';
          const apexAngle = element?.properties?.apexAngleDeg || 60;
          const width = element?.properties?.prismWidth || 120;
          const halfApex = (apexAngle * Math.PI / 180) / 2;
          const baseHalfWidth = (width * 0.5) * Math.tan(halfApex);
          const height = width * 0.5;
          const viewBoxSize = Math.max(width, baseHalfWidth * 2) + 20;
          const offsetX = viewBoxSize / 2;
          const offsetY = 10;
          const apex = { x: offsetX, y: offsetY };
          const v2 = { x: offsetX - baseHalfWidth * 0.5, y: offsetY + height * 0.5 };
          const v3 = { x: offsetX + baseHalfWidth * 0.5, y: offsetY + height * 0.5 };
          const materialColors: Record<string, { fill: string; stroke: string }> = {
            crown: { fill: 'rgba(180, 200, 255, 0.35)', stroke: '#b4c8ff' },
            flint: { fill: 'rgba(160, 180, 240, 0.40)', stroke: '#a0b4f0' },
            diamond: { fill: 'rgba(220, 240, 255, 0.45)', stroke: '#dcf0ff' },
          };
          const colors = materialColors[material] || materialColors.crown;
          return (
            <svg
              width={viewBoxSize}
              height={viewBoxSize}
              className={style.shadow}
              style={{
                opacity: hideVisual ? 0 : 1,
                pointerEvents: hideVisual ? 'none' : 'auto',
              }}
            >
              <polygon
                points={`${apex.x},${apex.y} ${v2.x},${v2.y} ${v3.x},${v3.y}`}
                fill={colors.fill}
                stroke={isSelected ? '#7dd3fc' : colors.stroke}
                strokeWidth={isSelected ? 2.5 : 1.5}
              />
            </svg>
          );
        })()}
        {/* Mirrors and other elements - Holographic neon style */}
        {type === 'mirror' && (
          <div className="relative flex items-center justify-center w-20 h-20">
            <motion.div 
              className="w-2 h-20 rounded-sm transition-all duration-200"
              style={{
                background: isSelected
                  ? 'linear-gradient(90deg, rgba(255, 78, 224, 0.6), rgba(77, 243, 255, 1), rgba(255, 78, 224, 0.6))'
                  : isHit
                  ? 'linear-gradient(90deg, rgba(77, 243, 255, 0.8), rgba(77, 243, 255, 1), rgba(77, 243, 255, 0.8))'
                  : 'linear-gradient(90deg, rgba(255, 78, 224, 0.4), rgba(77, 243, 255, 0.8), rgba(255, 78, 224, 0.4))',
                boxShadow: isSelected
                  ? '0 0 25px rgba(255, 78, 224, 0.9), 0 0 50px rgba(77, 243, 255, 0.6), inset 0 0 15px rgba(77, 243, 255, 0.5)'
                  : isHit
                  ? '0 0 20px rgba(77, 243, 255, 0.8), inset 0 0 10px rgba(77, 243, 255, 0.5)'
                  : '0 0 15px rgba(77, 243, 255, 0.5), inset 0 0 8px rgba(255, 78, 224, 0.3)',
                border: `1px solid ${isSelected ? 'rgba(77, 243, 255, 0.9)' : isHit ? 'rgba(77, 243, 255, 0.8)' : 'rgba(255, 78, 224, 0.6)'}`,
              }}
              animate={isSelected ? {
                boxShadow: [
                  '0 0 25px rgba(255, 78, 224, 0.9), 0 0 50px rgba(77, 243, 255, 0.6)',
                  '0 0 35px rgba(77, 243, 255, 0.9), 0 0 70px rgba(255, 78, 224, 0.6)',
                  '0 0 25px rgba(255, 78, 224, 0.9), 0 0 50px rgba(77, 243, 255, 0.6)',
                ],
              } : {}}
              transition={{
                duration: 2,
                repeat: isSelected ? Infinity : 0,
                ease: 'easeInOut',
              }}
            />
            {/* Normal line when selected - show as SVG overlay */}
            {isSelected && (
              <svg
                className="absolute inset-0 pointer-events-none"
                style={{ width: '100%', height: '100%' }}
              >
                <motion.line
                  x1="50%"
                  y1="50%"
                  x2="50%"
                  y2="20%"
                  stroke="#4df3ff"
                  strokeWidth={1.5}
                  strokeDasharray="4,2"
                  opacity={0.6}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.6 }}
                  style={{
                    transformOrigin: '50% 50%',
                    transform: `rotate(${angle}deg)`,
                  }}
                />
              </svg>
            )}
            {/* Protractor arc and normal when mirror is selected */}
            {isSelected && type === 'mirror' && (() => {
              // Calculate center point (50% of element size)
              const centerX = 50;
              const centerY = 50;
              const arcRadius = 30;
              const arcEndX = centerX + arcRadius * Math.cos(Math.PI / 2);
              const arcEndY = centerY - arcRadius * Math.sin(Math.PI / 2);
              
              return (
                <svg
                  className="absolute inset-0 pointer-events-none"
                  style={{ width: '100%', height: '100%', overflow: 'visible' }}
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                >
                  {/* Ghost normal line */}
                  <motion.line
                    x1={centerX}
                    y1={centerY}
                    x2={centerX}
                    y2={20}
                    stroke="#2EE6B8"
                    strokeWidth={1.5}
                    strokeDasharray="4,2"
                    opacity={0.6}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 0.6 }}
                    style={{
                      transformOrigin: `${centerX} ${centerY}`,
                      transform: `rotate(${angle}deg)`,
                    }}
                  />
                  
                  {/* Protractor arc (0-90°) */}
                  <motion.path
                    d={`M ${centerX} ${centerY} A ${arcRadius} ${arcRadius} 0 0 1 ${arcEndX} ${arcEndY}`}
                    fill="none"
                    stroke="rgba(46, 230, 184, 0.4)"
                    strokeWidth={1}
                    style={{
                      transformOrigin: `${centerX} ${centerY}`,
                      transform: `rotate(${angle}deg)`,
                    }}
                  />
                  
                  {/* Current angle label */}
                  <motion.text
                    x={centerX}
                    y={15}
                    fill="#2EE6B8"
                    fontSize="10"
                    fontFamily="monospace"
                    textAnchor="middle"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    style={{
                      transformOrigin: `${centerX} ${centerY}`,
                      transform: `rotate(${angle}deg)`,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {Math.round(angle)}°
                  </motion.text>
                </svg>
              );
            })()}
          </div>
        )}
        
        {/* Lens - just the small rectangle, no wrapper */}
        {type === 'lens' && (() => {
            const n = element?.properties?.refractiveIndex ?? 1.5;
            const material = getMaterialFromN(n);
            const width = element?.properties?.width || 140;
            const height = element?.properties?.height || 28;
            const isOval = material.shape === 'ellipse';
            const isHexagon = material.shape === 'hexagon';
            
            return (
              <motion.div
                className="absolute"
                animate={{
                  opacity: material.opacity,
                  borderRadius: isOval ? '50%' : isHexagon ? '0%' : `${material.borderRadius}px`,
                }}
                transition={{
                  duration: 0.35,
                  ease: 'easeInOut',
                }}
                style={{
                  left: `-${width / 2}px`,
                  top: `-${height / 2}px`,
                  width: `${width}px`,
                  height: `${height}px`,
                  clipPath: isHexagon 
                    ? 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)'
                    : undefined,
                  background: isHexagon
                    ? `linear-gradient(135deg, ${material.color}40, ${material.color}80, ${material.color}40)`
                    : `linear-gradient(135deg, ${material.color}${Math.round(material.opacity * 50)}, ${material.color}${Math.round(material.opacity * 80)}, ${material.color}${Math.round(material.opacity * 50)})`,
                  // No external glow - only show exact interactive area
                  boxShadow: isHit 
                    ? `inset 0 0 ${material.bloomIntensity * 10}px ${material.glowColor}`
                    : 'none',
                  // Simple border showing exact interactive area (matches physics 140x28)
                  border: `2px solid ${isSelected ? 'rgba(139,92,246,1)' : 'rgba(139,92,246,0.7)'}`,
                  boxSizing: 'border-box',
                  // Remove backdropFilter to avoid extra visual layers
                }}
              >
                {/* Water ripple shader effect */}
                {material.rippleEnabled && isHit && (
                  <motion.div
                    className="absolute inset-0 pointer-events-none"
                    animate={{
                      backgroundPosition: ['0% 0%', '100% 100%'],
                      opacity: [0.3, 0.6, 0.3],
                    }}
                    transition={{
                      duration: 2,
                      repeat: Infinity,
                      ease: 'linear',
                    }}
                    style={{
                      background: `repeating-linear-gradient(
                        45deg,
                        transparent,
                        transparent 10px,
                        ${material.glowColor}40 10px,
                        ${material.glowColor}40 20px
                      )`,
                      backgroundSize: '20px 20px',
                    }}
                  />
                )}
                
                {/* Internal light scatter when beam hits */}
                {isHit && (
                  <motion.div
                    className="absolute inset-0 pointer-events-none"
                    initial={{ opacity: 0 }}
                    animate={{ 
                      opacity: [0, material.bloomIntensity * 0.8, material.bloomIntensity * 0.5],
                      scale: [0.8, 1.2, 1.0],
                    }}
                    transition={{
                      duration: 1.5,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                    style={{
                      background: `radial-gradient(ellipse at center, ${material.glowColor}FF, ${material.glowColor}80, transparent 70%)`,
                      borderRadius: isOval ? '50%' : `${material.borderRadius}px`,
                    }}
                  />
                )}
                
                {/* Diamond dispersion rainbow edges */}
                {material.dispersionEnabled && (
                  <div 
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background: `linear-gradient(90deg, 
                        #FF000040 0%, 
                        #FF7F0040 14%, 
                        #FFFF0040 28%, 
                        #00FF0040 42%, 
                        #0000FF40 56%, 
                        #4B008240 70%, 
                        #9400D340 84%, 
                        #FF000040 100%
                      )`,
                      mixBlendMode: 'screen',
                      opacity: isHit ? 0.4 : 0.1,
                      borderRadius: '50%',
                      clipPath: isHexagon 
                        ? 'polygon(25% 0%, 75% 0%, 100% 50%, 75% 100%, 25% 100%, 0% 50%)'
                        : undefined,
                    }}
                  />
                )}
              </motion.div>
            );
          })()}
          {type === 'prism' && (() => {
            // Render prism in toolbar; for placed prisms with hideVisual, render invisible hitbox
            const material = element?.properties?.prismMaterial || 'crown';
            const apexAngle = element?.properties?.apexAngleDeg || 60;
            const width = element?.properties?.prismWidth || 120;
            
            // Calculate triangle vertices for rendering
            const halfApex = (apexAngle * Math.PI / 180) / 2;
            const baseHalfWidth = (width * 0.5) * Math.tan(halfApex);
            const height = width * 0.5;
            
            // Center the triangle in viewBox
            const viewBoxSize = Math.max(width, baseHalfWidth * 2) + 20;
            const offsetX = viewBoxSize / 2;
            const offsetY = 10;
            
            const apex = { x: offsetX, y: offsetY };
            const v2 = { x: offsetX - baseHalfWidth * 0.5, y: offsetY + height * 0.5 };
            const v3 = { x: offsetX + baseHalfWidth * 0.5, y: offsetY + height * 0.5 };
            
            const materialColors: Record<string, { fill: string; stroke: string }> = {
              crown: { fill: 'rgba(180, 200, 255, 0.4)', stroke: '#b4c8ff' },
              flint: { fill: 'rgba(160, 180, 240, 0.5)', stroke: '#a0b4f0' },
              diamond: { fill: 'rgba(220, 240, 255, 0.6)', stroke: '#dcf0ff' },
            };
            
            const colors = materialColors[material] || materialColors.crown;
            
            return (
              <svg 
                width={viewBoxSize} 
                height={viewBoxSize} 
                style={{ 
                  opacity: hideVisual ? 0 : 1,
                  pointerEvents: 'auto',
                }}
              >
                <defs>
                  <linearGradient id={`prism-gradient-${id}`} x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#ff3b30" stopOpacity="0.6" />
                    <stop offset="16.67%" stopColor="#ff9500" stopOpacity="0.6" />
                    <stop offset="33.33%" stopColor="#ffd60a" stopOpacity="0.6" />
                    <stop offset="50%" stopColor="#34c759" stopOpacity="0.6" />
                    <stop offset="66.67%" stopColor="#0a84ff" stopOpacity="0.6" />
                    <stop offset="83.33%" stopColor="#af52de" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#ff3b30" stopOpacity="0.6" />
                  </linearGradient>
                </defs>
                <polygon 
                  points={`${apex.x},${apex.y} ${v2.x},${v2.y} ${v3.x},${v3.y}`}
                  fill={colors.fill}
                  stroke={isSelected ? '#7dd3fc' : colors.stroke}
                  strokeWidth={isSelected ? 2.5 : 1.5}
                  style={{
                    filter: hideVisual ? 'none' : 'drop-shadow(0 0 10px rgba(125,211,252,0.4))',
                  }}
                />
                {isHit && (
                  <polygon 
                    points={`${apex.x},${apex.y} ${v2.x},${v2.y} ${v3.x},${v3.y}`}
                    fill="none"
                    stroke="url(#prism-gradient)"
                    strokeWidth="2"
                    opacity="0.6"
                  />
                )}
              </svg>
            );
          })()}
          {type === 'block' && (
            <div 
              className={`w-16 h-16 ${style.shadow} rounded border-2`}
              style={{
                background: `linear-gradient(135deg, ${style.color}60, ${style.color}90)`,
                borderColor: style.color,
              }}
            />
          )}


          {/* Selection highlight / feedback - disabled for lenses to keep them clean */}
          {type !== 'lens' && !(type === 'prism' && hideVisual) && (
            <motion.div
              className="absolute inset-0 rounded-lg pointer-events-none"
              animate={{ 
                opacity: isSelected ? [0.7, 1, 0.7] : (isHit ? [0.5, 1, 0.5] : isMissed ? [0.4, 0.7, 0.4] : 0),
                scale: isSelected ? [1, 1.05, 1] : (isHit ? [1, 1.15, 1] : isMissed ? [1, 1.08, 1] : 1),
              }}
              whileHover={{ opacity: 1 }}
              style={{
                border: `2px ${isSelected ? 'solid' : 'dashed'} ${
                  isHit ? '#4ade80' : isMissed ? '#ef4444' : style.color
                }`,
                boxShadow: isSelected 
                  ? `0 0 30px ${style.color}` 
                  : isHit 
                    ? `0 0 40px #4ade80` 
                    : isMissed
                      ? `0 0 30px #ef4444`
                      : `0 0 20px ${style.color}60`,
              }}
              transition={{ 
                duration: isSelected ? 1.5 : isHit ? 0.6 : isMissed ? 0.8 : 0.2,
                repeat: isSelected || isHit || isMissed ? Infinity : 0,
                ease: 'easeInOut',
              }}
            />
          )}
          
          {/* Subtle hit feedback for lenses only - no border, just glow */}
          {type === 'lens' && isHit && (
            <motion.div
              className="absolute inset-0 pointer-events-none"
              animate={{ 
                opacity: [0.3, 0.6, 0.3],
              }}
              transition={{ 
                duration: 1,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              style={{
                boxShadow: `0 0 20px #4ade80`,
                borderRadius: 'inherit',
              }}
            />
          )}

        {/* Controls - completely hidden, only accessible via keyboard (Delete key) or right-click menu */}
        {/* All info (angle, material) is shown in the right panel via RefractionControls */}
        
        {/* Success pulse animation - color matching lens material */}
        {type === 'lens' && isHit && targetHit && (
          <motion.div
            className="absolute inset-0 pointer-events-none rounded-full z-10"
            initial={{ scale: 1, opacity: 0.8 }}
            animate={{
              scale: [1, 1.5, 2],
              opacity: [0.8, 0.4, 0],
            }}
            transition={{
              duration: 1.5,
              repeat: Infinity,
              ease: "easeOut",
            }}
            style={{
              background: `radial-gradient(circle, ${(() => {
                const material = getMaterialFromN(element?.properties?.refractiveIndex ?? 1.5);
                return material.glowColor;
              })()}FF, transparent 70%)`,
              boxShadow: `0 0 40px ${(() => {
                const material = getMaterialFromN(element?.properties?.refractiveIndex ?? 1.5);
                return material.glowColor;
              })()}`,
            }}
          />
        )}

        {/* Drag hint */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-30 pointer-events-none">
          <Move className="w-4 h-4 text-white" />
        </div>
      </motion.div>
    </motion.div>
  );
}
