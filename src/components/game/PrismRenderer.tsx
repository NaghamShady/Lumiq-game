/**
 * Prism renderer component for Prism Garden
 * Renders triangular prism elements with material-based styling
 */

import React from 'react';
import { prismVertices, type Prism } from '../../game/optics/prism';
import { DISPERSION_MATERIALS } from '../../game/physics/dispersion';

interface PrismRendererProps {
  prism: Prism;
  selected?: boolean;
  isHit?: boolean;
}

export const PrismRenderer: React.FC<PrismRendererProps> = ({ prism, selected = false, isHit = false }) => {
  const verts = prismVertices(prism);
  const material = DISPERSION_MATERIALS[prism.material];
  
  // Build SVG path string - Vec2 has x and y properties
  const pathData = `M ${verts[0].x},${verts[0].y} L ${verts[1].x},${verts[1].y} L ${verts[2].x},${verts[2].y} Z`;
  
  // Material-based colors - ENHANCED for better visibility
  const getPrismColor = () => {
    switch (prism.material) {
      case 'crown':
        return { fill: 'rgba(180, 200, 255, 0.35)', stroke: 'rgba(200, 220, 255, 0.9)' };
      case 'flint':
        return { fill: 'rgba(160, 180, 240, 0.40)', stroke: 'rgba(180, 200, 255, 0.95)' };
      case 'diamond':
        return { fill: 'rgba(220, 240, 255, 0.45)', stroke: 'rgba(240, 250, 255, 1.0)' };
      default:
        return { fill: 'rgba(180, 200, 255, 0.35)', stroke: 'rgba(200, 220, 255, 0.9)' };
    }
  };
  
  const colors = getPrismColor();
  const strokeWidth = selected ? 3.5 : isHit ? 3.0 : 2.5; // Thicker for visibility
  const glowIntensity = selected ? 0.8 : isHit ? 0.5 : 0.3; // Stronger glow
  
  return (
    <>
      {/* Outer glow layer */}
      <path
        d={pathData}
        fill="none"
        stroke={colors.stroke}
        strokeWidth={strokeWidth + 2}
        strokeOpacity={0.3}
        className="pointer-events-none"
        style={{
          filter: `blur(${glowIntensity * 8}px)`,
        }}
      />
      
      {/* Main prism triangle with glass effect */}
      <path
        d={pathData}
        fill={colors.fill}
        stroke={colors.stroke}
        strokeWidth={strokeWidth}
        style={{
          filter: `drop-shadow(0 0 ${glowIntensity * 15}px rgba(125, 211, 252, ${glowIntensity})) drop-shadow(0 0 ${glowIntensity * 25}px rgba(125, 211, 252, ${glowIntensity * 0.5}))`,
        }}
        className="pointer-events-none"
      />
      
      {/* Inner highlight for glass effect */}
      <path
        d={pathData}
        fill="none"
        stroke="rgba(255, 255, 255, 0.4)"
        strokeWidth={1}
        strokeOpacity={0.6}
        className="pointer-events-none"
        style={{
          transform: 'translate(1px, 1px)',
        }}
      />
      
      {/* Rainbow dispersion effect on edges when hit */}
      {isHit && (
        <>
          <path
            d={pathData}
            fill="none"
            stroke="url(#prismRainbowGradient)"
            strokeWidth={strokeWidth + 2}
            strokeOpacity={0.8}
            className="pointer-events-none"
            style={{
              filter: 'blur(2px)',
            }}
          />
          <path
            d={pathData}
            fill="none"
            stroke="url(#prismRainbowGradient)"
            strokeWidth={strokeWidth}
            strokeOpacity={1.0}
            className="pointer-events-none"
          />
        </>
      )}
      
      {/* Rotation handles (only when selected) */}
      {selected && verts.map((vert, idx) => (
        <g key={`handle-${idx}`}>
          {/* Glow circle */}
          <circle
            cx={vert.x}
            cy={vert.y}
            r={8}
            fill="rgba(34, 211, 238, 0.2)"
            stroke="rgba(34, 211, 238, 0.6)"
            strokeWidth={1.5}
            className="pointer-events-none"
            style={{
              filter: 'drop-shadow(0 0 6px rgba(34, 211, 238, 0.5))',
            }}
          />
          {/* Inner dot */}
          <circle
            cx={vert.x}
            cy={vert.y}
            r={3}
            fill="rgba(34, 211, 238, 0.9)"
            className="pointer-events-none"
          />
        </g>
      ))}
      
      {/* Material/rotation labels removed for cleaner view */}
    </>
  );
};

