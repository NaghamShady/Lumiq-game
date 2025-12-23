/**
 * Multi-wavelength beam renderer for Prism Garden
 * Renders white beam before prism, separated colored rays after prism
 */

import React from 'react';
import type { RayPath } from '../../game/engine/traceMulti';

interface BeamMultiRendererProps {
  paths: RayPath[];
  opacity?: number;
  showWhiteBeam?: boolean; // Deprecated - handled automatically
  highlightBand?: string; // Band to highlight (others will be dimmed)
}

// Vibrant ROYGBV color map
const BAND_COLORS: Record<string, string> = {
  R: '#ff4b4b', // Bright red
  O: '#ff9a3b', // Bright orange
  Y: '#ffd93b', // Bright yellow
  G: '#34d399', // Bright green (emerald)
  B: '#3b82f6', // Bright blue
  V: '#a855f7', // Bright violet
};

// Band order for consistent offset calculation
const BAND_ORDER: Record<string, number> = {
  R: 0,
  O: 1,
  Y: 2,
  G: 3,
  B: 4,
  V: 5,
};

// Visual dispersion parameters (render-only, doesn't affect physics)
const NUM_BANDS = 6; // R, O, Y, G, B, V
const BAND_SPACING = 10.0; // pixels per band separation (increased for perfect separation)
const CENTER = (NUM_BANDS - 1) / 2; // 2.5 (centers the spread)

export const BeamMultiRenderer: React.FC<BeamMultiRendererProps> = ({ 
  paths, 
  opacity = 1,
  highlightBand 
}) => {
  if (paths.length === 0) return null;
  
  // Helper: find first refraction event (marks prism entry)
  const getFirstRefractionEvent = (path: RayPath) => {
    return path.events.find(e => e.type === 'refraction');
  };
  
  // Helper: find point index closest to a target point
  const findClosestPointIndex = (points: Array<{ x: number; y: number }>, target: { x: number; y: number }, tolerance: number = 5): number => {
    let closestIdx = 0;
    let minDist = Infinity;
    for (let i = 0; i < points.length; i++) {
      const dist = Math.sqrt(
        Math.pow(points[i].x - target.x, 2) +
        Math.pow(points[i].y - target.y, 2)
      );
      if (dist < minDist) {
        minDist = dist;
        closestIdx = i;
      }
    }
    return minDist < tolerance ? closestIdx : -1;
  };
  
  // Helper: apply perpendicular offset to a point (render-only)
  const applyDispersionOffset = (
    point: { x: number; y: number },
    segmentDir: { x: number; y: number },
    bandIndex: number
  ): { x: number; y: number } => {
    const len = Math.sqrt(segmentDir.x * segmentDir.x + segmentDir.y * segmentDir.y);
    if (len < 0.001) return point; // Avoid division by zero
    
    // Perpendicular normal (rotate 90° counterclockwise)
    const nx = -segmentDir.y / len;
    const ny = segmentDir.x / len;
    
    // Offset based on band index (centered around 0)
    // R=-25px, O=-15px, Y=-5px, G=+5px, B=+15px, V=+25px
    const spread = (bandIndex - CENTER) * BAND_SPACING;
    
    return {
      x: point.x + nx * spread,
      y: point.y + ny * spread,
    };
  };
  
  // Separate pre-prism and post-prism segments
  const prePrismPoints: Array<{ x: number; y: number }> = [];
  const postPrismPaths: Array<{
    band: string;
    color: string;
    bandIndex: number;
    points: Array<{ x: number; y: number }>;
  }> = [];
  
  paths.forEach((path) => {
    const firstRefraction = getFirstRefractionEvent(path);
    const bandIndex = BAND_ORDER[path.band] ?? 0;
    const baseColor = BAND_COLORS[path.band] || path.color || '#ffffff';
    
    // Convert Vec2 points to plain objects
    const plainPoints = path.points.map(p => ({ x: p.x, y: p.y }));
    
    if (!firstRefraction) {
      // No refraction events - entire path is pre-prism (use first path)
      if (prePrismPoints.length === 0) {
        prePrismPoints.push(...plainPoints);
      }
      return;
    }
    
    // Find the point index where first refraction occurs
    const firstRefractionPointIdx = findClosestPointIndex(plainPoints, { x: firstRefraction.point.x, y: firstRefraction.point.y });
    
    if (firstRefractionPointIdx === -1) {
      // Couldn't find matching point - treat entire path as pre-prism
      if (prePrismPoints.length === 0) {
        prePrismPoints.push(...plainPoints);
      }
      return;
    }
    
    // Pre-prism: points up to and including the refraction point (use first path's pre-prism points)
    if (prePrismPoints.length === 0 && firstRefractionPointIdx >= 0) {
      for (let i = 0; i <= firstRefractionPointIdx; i++) {
        prePrismPoints.push(plainPoints[i]);
      }
    }
    
    // Post-prism: points after first refraction with visual offsets
    if (firstRefractionPointIdx < plainPoints.length - 1) {
      const postPrismPoints: Array<{ x: number; y: number }> = [];
      
      // Start from the refraction point (included for continuity, no offset)
      const refractionPoint = plainPoints[firstRefractionPointIdx];
      postPrismPoints.push(refractionPoint);
      
      // Process remaining points with offsets
      let lastOffsetPoint = refractionPoint;
      
      for (let i = firstRefractionPointIdx; i < plainPoints.length - 1; i++) {
        const current = plainPoints[i];
        const next = plainPoints[i + 1];
        
        // Direction vector for this segment
        const segmentDir = {
          x: next.x - current.x,
          y: next.y - current.y,
        };
        
        // Apply offset to next point
        const offsetNext = applyDispersionOffset(next, segmentDir, bandIndex);
        postPrismPoints.push(offsetNext);
        lastOffsetPoint = offsetNext;
      }
      
      postPrismPaths.push({
        band: path.band,
        color: baseColor,
        bandIndex,
        points: postPrismPoints,
      });
    }
  });
  
  // Build white beam path (pre-prism)
  const whiteBeamPath = prePrismPoints.length > 1
    ? prePrismPoints.map((pt, i) => 
        i === 0 ? `M ${pt.x},${pt.y}` : `L ${pt.x},${pt.y}`
      ).join(' ')
    : null;
  
  return (
    <g>
      {/* White beam: source to prism */}
      {whiteBeamPath && (
        <>
          {/* White glow */}
          <path
            d={whiteBeamPath}
            fill="none"
            stroke="#ffffff"
            strokeWidth={12}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={0.5}
            className="pointer-events-none"
            style={{
              filter: 'blur(6px)',
            }}
          />
          {/* White core */}
          <path
            d={whiteBeamPath}
            fill="none"
            stroke="#ffffff"
            strokeWidth={4}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={1.0}
            className="pointer-events-none"
            style={{
              filter: 'drop-shadow(0 0 8px #ffffff) drop-shadow(0 0 14px #ffffff)',
            }}
          />
        </>
      )}
      
      {/* Colored rays: after prism with visual dispersion */}
      {postPrismPaths.map((pathData, idx) => {
        if (pathData.points.length < 2) return null;
        
        const isWinningRay = highlightBand === pathData.band;
        const shouldDim = highlightBand && !isWinningRay;
        
        // Build path string from offset points
        const pathD = pathData.points.map((pt, i) => 
          i === 0 ? `M ${pt.x},${pt.y}` : `L ${pt.x},${pt.y}`
        ).join(' ');
        
        // Perfectly distinct laser-like stripes - no blending
        const coreWidth = 4.0; // Fixed width for all bands (crisp and equal)
        const coreOpacity = shouldDim ? 0.8 : 1.0; // Full opacity for crisp colors
        
        // Minimal outward-only glow (reduced to prevent any overlap)
        const glowWidth = 6; // Very narrow glow
        const glowOpacity = shouldDim ? 0.3 : 0.4; // Low opacity to prevent bleeding
        
        return (
          <g key={`${pathData.band}-${idx}`} className="prism-beam-band">
            {/* Minimal outward glow - very tight to prevent overlap */}
            <path
              d={pathD}
              fill="none"
              stroke={pathData.color}
              strokeWidth={glowWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={glowOpacity}
              className="pointer-events-none"
              style={{
                filter: 'blur(3px)', // Very tight blur - minimal spread
              }}
            />
            {/* Core beam - crisp, fully opaque laser stripe */}
            <path
              d={pathD}
              fill="none"
              stroke={pathData.color}
              strokeWidth={coreWidth}
              strokeLinecap="round"
              strokeLinejoin="round"
              opacity={coreOpacity}
              className="pointer-events-none"
              style={{
                // Minimal drop-shadow, no additive blending
                filter: isWinningRay || paths.find(p => p.band === pathData.band)?.hitTarget
                  ? `drop-shadow(0 0 8px ${pathData.color})`
                  : `drop-shadow(0 0 4px ${pathData.color})`,
                transition: 'all 0.3s ease-in-out',
              }}
            />
          </g>
        );
      })}
    </g>
  );
};

