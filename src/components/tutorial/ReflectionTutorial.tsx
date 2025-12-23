import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Play, X, Sparkles, Clock, Target, TrendingUp, RotateCcw, RotateCw } from 'lucide-react';
import { DndProvider, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { Button } from '../ui/button';
import { Slider } from '../ui/slider';
import { Card } from '../ui/card';
import { Lumina } from '../Lumina';
import { DraggableElement } from '../game/DraggableElement';
import { AngleMeter } from '../game/LevelControls';
import { CrystalBat } from '../game/CrystalBat';
import { playClick, playChime, playSparkle, playPop, playMirrorClick, isSoundMuted } from '../../utils/sounds';

interface ReflectionTutorialProps {
  onComplete: () => void;
  onSkip?: () => void;
  forceShow?: boolean;
}

type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

interface Point {
  x: number;
  y: number;
}

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 450;
// Fixed positions: source and hit point on same horizontal line for clean geometry
const LIGHT_SOURCE = { x: 200, y: 225 }; // Centered vertically in 450px canvas
const MIRROR_DROP_ZONE = { x: 500, y: 225 }; // Same y as source - horizontal incident ray
const CRYSTAL_BAT_POSITION = { x: 600, y: 150 };

/**
 * Helper function to calculate reflected direction using the reflection formula:
 * r⃗ = i⃗ - 2(i⃗·n⃗)n⃗
 * 
 * @param incidentDir - Direction vector of the incident ray
 * @param normalAngleRad - Angle of the normal vector in radians
 * @returns Reflected direction vector {x, y}
 */
function getReflectedDir(incidentDir: { x: number; y: number }, normalAngleRad: number): { x: number; y: number } {
  const normal = { x: Math.cos(normalAngleRad), y: Math.sin(normalAngleRad) };
  const dot = incidentDir.x * normal.x + incidentDir.y * normal.y;
  return {
    x: incidentDir.x - 2 * dot * normal.x,
    y: incidentDir.y - 2 * dot * normal.y,
  };
}

/**
 * Calculate the shortest distance from a point to a line segment
 * @param point - Point to measure distance from
 * @param lineStart - Start of line segment
 * @param lineEnd - End of line segment
 * @returns Shortest distance from point to line segment
 */
function distanceToLineSegment(
  point: { x: number; y: number },
  lineStart: { x: number; y: number },
  lineEnd: { x: number; y: number }
): number {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const lengthSq = dx * dx + dy * dy;
  
  if (lengthSq === 0) {
    // Line segment is a point
    const distX = point.x - lineStart.x;
    const distY = point.y - lineStart.y;
    return Math.sqrt(distX * distX + distY * distY);
  }
  
  // Project point onto line segment
  const t = Math.max(0, Math.min(1, ((point.x - lineStart.x) * dx + (point.y - lineStart.y) * dy) / lengthSq));
  const projX = lineStart.x + t * dx;
  const projY = lineStart.y + t * dy;
  
  const distX = point.x - projX;
  const distY = point.y - projY;
  return Math.sqrt(distX * distX + distY * distY);
}

// Lumina Speech Bubble Component
function LuminaBubble({ message }: { message: string }) {
  // Split message by double newlines to create paragraphs
  const paragraphs = message.split(/\n\n+/).filter(p => p.trim().length > 0);
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className="flex items-start gap-3 mb-4"
    >
      <Lumina size="small" />
      <div className="bg-[#0B1526]/95 backdrop-blur-md border-2 border-cyan-400 rounded-2xl px-4 py-3 shadow-[0_0_30px_rgba(34,211,238,0.5)] max-w-md">
        <div className="space-y-2">
          {paragraphs.map((paragraph, index) => {
            const isImportant = paragraph.includes('💡') || paragraph.includes('Key Point') || paragraph.includes('Important') || paragraph.includes('How to do it:');
            const isNotice = paragraph.includes('Notice:');
            const isStep = paragraph.includes('Step 1:') || paragraph.includes('Step 2:') || paragraph.includes('Step 3:');
            const isStrategy = paragraph.includes('🎯') || paragraph.includes('Strategy:');
            const isBulletPoint = paragraph.trim().startsWith('•');
            
            return (
              <motion.p
                key={index}
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`text-cyan-100 text-sm leading-relaxed ${
                  isImportant 
                    ? 'font-semibold text-cyan-200' 
                    : isNotice 
                    ? 'text-cyan-300 italic' 
                    : isStep
                    ? 'font-bold text-cyan-300 mb-1'
                    : isStrategy
                    ? 'font-semibold text-cyan-300 mt-2'
                    : isBulletPoint
                    ? 'text-cyan-100 ml-4'
                    : ''
                }`}
                style={{
                  textShadow: isImportant ? '0 0 8px rgba(34, 211, 238, 0.5)' : isStep ? '0 0 6px rgba(34, 211, 238, 0.4)' : isStrategy ? '0 0 6px rgba(34, 211, 238, 0.4)' : 'none',
                }}
              >
                {paragraph.trim()}
              </motion.p>
            );
          })}
        </div>
      </div>
    </motion.div>
  );
}

// Canvas Drop Zone Component for Step 4
function CanvasDropZone({ 
  currentStep, 
  mirrorPlaced, 
  onMirrorDropped,
  children 
}: { 
  currentStep: Step; 
  mirrorPlaced: boolean; 
  onMirrorDropped: () => void;
  children: React.ReactNode;
}) {
  const [{ isOver }, drop] = useDrop(() => ({
    accept: 'optical-element',
    canDrop: () => currentStep === 4 && !mirrorPlaced,
    drop: (item: any) => {
      if (item.type === 'mirror' && currentStep === 4 && !mirrorPlaced) {
        onMirrorDropped();
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver() && monitor.canDrop(),
    }),
  }), [currentStep, mirrorPlaced, onMirrorDropped]);

  return (
    <div
      ref={(node) => {
        drop(node);
      }}
      className="relative"
      style={{
        opacity: isOver ? 0.9 : 1,
      }}
    >
      {children}
    </div>
  );
}

// Enhanced Instruction Display for Step 4
function Step4Instructions() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="w-full max-w-5xl mx-auto mb-2 px-4"
    >
      <div className="bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-xl border-2 border-cyan-400/60 rounded-2xl p-4 md:p-5 shadow-[0_0_40px_rgba(34,211,238,0.4),inset_0_0_60px_rgba(34,211,238,0.05)] overflow-hidden">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <motion.div
            animate={{
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
            }}
          >
            <Lumina size="small" />
          </motion.div>
          <h4 className="text-lg md:text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-blue-300 to-purple-300" style={{ letterSpacing: '0.5px' }}>
            Try it yourself!
          </h4>
        </div>
        
        <div className="space-y-2">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="flex items-start gap-3 p-3 rounded-lg bg-gradient-to-br from-cyan-900/30 to-blue-900/30 border-2 border-cyan-500/50"
          >
            <div className="flex-shrink-0 mt-0.5">
              <motion.div 
                className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.9)]"
                animate={{
                  scale: [1, 1.3, 1],
                  opacity: [0.8, 1, 0.8],
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-slate-200 text-sm md:text-base leading-relaxed font-medium break-words">
                <span className="font-bold text-cyan-300">Drag the mirror</span> from the Tools panel onto the grid
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="flex items-start gap-3 p-3 rounded-lg bg-gradient-to-br from-purple-900/30 to-pink-900/30 border-2 border-purple-500/50"
          >
            <div className="flex-shrink-0 mt-0.5">
              <motion.div 
                className="w-2.5 h-2.5 rounded-full bg-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.9)]"
                animate={{
                  scale: [1, 1.3, 1],
                  opacity: [0.8, 1, 0.8],
                }}
                transition={{
                  duration: 1.5,
                  repeat: Infinity,
                  delay: 0.3,
                }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-slate-200 text-sm md:text-base leading-relaxed font-medium break-words">
                Watch how the <span className="font-bold text-purple-300">light beam reflects</span> when you place it!
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

// Enhanced Instruction Display for Step 3
function Step3Instructions() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="w-full max-w-7xl mx-auto mb-6 px-4"
    >
      <div className="bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-xl border-2 border-cyan-400/60 rounded-3xl p-6 md:p-8 shadow-[0_0_40px_rgba(34,211,238,0.4),inset_0_0_60px_rgba(34,211,238,0.05)] overflow-hidden">
        <div className="flex items-center gap-3 mb-6 flex-wrap">
          <motion.div
            animate={{
              scale: [1, 1.1, 1],
            }}
            transition={{
              duration: 2,
              repeat: Infinity,
            }}
          >
            <Lumina size="small" />
          </motion.div>
          <h4 className="text-2xl md:text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-blue-300 to-purple-300" style={{ letterSpacing: '0.5px' }}>
            Your Game Layout
          </h4>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 md:gap-6">
          {/* Left Panel */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="flex items-start gap-4 p-5 rounded-xl bg-gradient-to-br from-cyan-900/25 to-blue-900/25 border-2 border-cyan-500/40 hover:border-cyan-400/60 transition-all min-w-0"
          >
            <div className="flex-shrink-0 mt-0.5">
              <motion.div 
                className="w-4 h-4 rounded-full bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.9)]"
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.8, 1, 0.8],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-cyan-200 font-bold text-lg md:text-xl mb-2 break-words" style={{ letterSpacing: '0.3px' }}>
                On the left:
              </p>
              <p className="text-slate-200 text-base md:text-lg leading-relaxed font-medium break-words">
                <span className="font-bold text-cyan-300">Tools panel</span> with mirrors
              </p>
            </div>
          </motion.div>

          {/* Center Panel */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex items-start gap-4 p-5 rounded-xl bg-gradient-to-br from-purple-900/25 to-pink-900/25 border-2 border-purple-500/40 hover:border-purple-400/60 transition-all min-w-0"
          >
            <div className="flex-shrink-0 mt-0.5">
              <motion.div 
                className="w-4 h-4 rounded-full bg-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.9)]"
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.8, 1, 0.8],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  delay: 0.3,
                }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-purple-200 font-bold text-lg md:text-xl mb-2 break-words" style={{ letterSpacing: '0.3px' }}>
                In the center:
              </p>
              <p className="text-slate-200 text-base md:text-lg leading-relaxed font-medium break-words">
                The <span className="font-bold text-purple-300">game grid</span> where you place mirrors
              </p>
            </div>
          </motion.div>

          {/* Right Panel */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.7 }}
            className="flex items-start gap-4 p-5 rounded-xl bg-gradient-to-br from-pink-900/25 to-rose-900/25 border-2 border-pink-500/40 hover:border-pink-400/60 transition-all min-w-0"
          >
            <div className="flex-shrink-0 mt-0.5">
              <motion.div 
                className="w-4 h-4 rounded-full bg-pink-400 shadow-[0_0_15px_rgba(244,114,182,0.9)]"
                animate={{
                  scale: [1, 1.2, 1],
                  opacity: [0.8, 1, 0.8],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  delay: 0.6,
                }}
              />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-pink-200 font-bold text-lg md:text-xl mb-2 break-words" style={{ letterSpacing: '0.3px' }}>
                On the right:
              </p>
              <p className="text-slate-200 text-base md:text-lg leading-relaxed font-medium break-words">
                <span className="font-bold text-pink-300">Timer</span>, <span className="font-bold text-pink-300">Learning Focus</span>, and game info
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

// Beam Scene Component
function BeamScene({
  step,
  beamProgress,
  mirrorPosition,
  incidenceAngleDeg,
  mirrorPlaced,
  showGhostPath,
  showAngles,
  showBat,
  batHit,
  onBeamEnd,
  beamShake,
  mirrorGlow,
  showGameStep,
}: {
  step: Step;
  beamProgress: number;
  mirrorPosition: Point;
  incidenceAngleDeg: number; // Angle of incidence in degrees (measured from normal)
  mirrorPlaced: boolean;
  showGhostPath: boolean;
  showAngles: boolean;
  showBat: boolean;
  batHit: boolean;
  onBeamEnd?: () => void;
  beamShake: boolean;
  mirrorGlow: boolean;
  showGameStep?: 'predict' | 'simulate' | 'compare';
}) {
  const calculateBeamPath = useCallback(() => {
    if (step === 1) {
      return [
        { x: LIGHT_SOURCE.x, y: LIGHT_SOURCE.y },
        { x: CANVAS_WIDTH - 50, y: LIGHT_SOURCE.y },
      ];
    }

    if (!mirrorPlaced) {
      return [
        { x: LIGHT_SOURCE.x, y: LIGHT_SOURCE.y },
        { x: CANVAS_WIDTH - 50, y: LIGHT_SOURCE.y },
      ];
    }

    // incidenceAngleDeg is the angle of incidence (θ) measured from the normal
    // Dial controls θ directly, not the raw mirror orientation
    // IMPORTANT: θ is always measured from the normal line (perpendicular to mirror),
    // not from the mirror surface. This ensures θᵢ = θᵣ (law of reflection).
    const thetaDeg = incidenceAngleDeg; // What the dial shows
    const thetaRad = (thetaDeg * Math.PI) / 180;
    
    // Incident ray is always horizontal (pointing right)
    // NOTE: If you ever change the incident ray direction, you MUST update both:
    // 1. incidentAngle (the angle in radians)
    // 2. incidentDir (the direction vector)
    // Otherwise the θ labels and calculations will be incorrect.
    const incidentAngle = 0; // fixed by design
    
    // Hit point is on the same horizontal line as source
    const hitPoint = {
      x: MIRROR_DROP_ZONE.x,
      y: LIGHT_SOURCE.y, // Same y - horizontal incident ray
    };
    
    // Normal angle: incident ray angle - theta (normal tilts upward by theta)
    const normalAngle = incidentAngle - thetaRad;
    
    // Mirror is perpendicular to normal (normal - 90°)
    const mirrorAngleRad = normalAngle - Math.PI / 2;
    
    // Calculate mirror line segment
    const mirrorLength = 120;
    const mirrorDir = { x: Math.cos(mirrorAngleRad), y: Math.sin(mirrorAngleRad) };
    const mirrorStart = {
      x: hitPoint.x - (mirrorLength / 2) * mirrorDir.x,
      y: hitPoint.y - (mirrorLength / 2) * mirrorDir.y,
    };
    const mirrorEnd = {
      x: hitPoint.x + (mirrorLength / 2) * mirrorDir.x,
      y: hitPoint.y + (mirrorLength / 2) * mirrorDir.y,
    };
    
    // Incident direction is horizontal (pointing right)
    const incidentDir = { x: 1, y: 0 };
    
    // Calculate reflection using helper function
    const reflectedDir = getReflectedDir(incidentDir, normalAngle);
    
    // Reflected ray end point
    const reflectedEnd = {
      x: hitPoint.x + reflectedDir.x * 300,
      y: hitPoint.y + reflectedDir.y * 300,
    };

    return [
      { x: LIGHT_SOURCE.x, y: LIGHT_SOURCE.y },
      hitPoint,
      reflectedEnd,
    ];
  }, [step, mirrorPosition, incidenceAngleDeg, mirrorPlaced]);

  const beamPath = calculateBeamPath();
  const beamEnd = beamPath[beamPath.length - 1];

  useEffect(() => {
    if (step === 11 && showBat && beamProgress > 0.8) {
      const distance = Math.sqrt((beamEnd.x - CRYSTAL_BAT_POSITION.x) ** 2 + (beamEnd.y - CRYSTAL_BAT_POSITION.y) ** 2);
      if (distance < 60 && onBeamEnd) {
        setTimeout(() => onBeamEnd(), 200);
      }
    }
  }, [step, showBat, beamProgress, beamEnd, onBeamEnd]);

  return (
    <>
    <svg width={CANVAS_WIDTH} height={CANVAS_HEIGHT} className="absolute inset-0">
      {/* Drop zone circle (Steps 4 & 5) */}
      {step === 4 && !mirrorPlaced && (
        <motion.circle
          cx={MIRROR_DROP_ZONE.x}
          cy={MIRROR_DROP_ZONE.y}
          r="60"
          fill="none"
          stroke="#00FFFF"
          strokeWidth="3"
          strokeDasharray="8 8"
          opacity={0.7}
          animate={{
            scale: [1, 1.1, 1],
            opacity: [0.5, 0.9, 0.5],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
          }}
        />
      )}

      {/* Ghost path (Step 6) */}
      {showGhostPath && step >= 6 && (
        <motion.path
          d={`M ${LIGHT_SOURCE.x} ${LIGHT_SOURCE.y} L ${MIRROR_DROP_ZONE.x} ${MIRROR_DROP_ZONE.y} L ${CRYSTAL_BAT_POSITION.x} ${CRYSTAL_BAT_POSITION.y}`}
          stroke="#8b5cf6"
          strokeWidth="4"
          strokeDasharray="12 8"
          fill="none"
          opacity={0.6}
          animate={{
            opacity: [0.4, 0.8, 0.4],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
          }}
        />
      )}

      {/* Normal line (Steps 4+) - passes through hit point, perpendicular to mirror */}
      {/* Only show when: (1) showAngles is true AND step >= 6 AND mirror is placed, OR (2) step is 4-7 AND mirror is placed */}
      {((showAngles && step >= 6 && mirrorPlaced) || (step >= 4 && step <= 7 && mirrorPlaced)) && (() => {
        // incidenceAngleDeg is the angle of incidence (θ)
        const thetaDeg = incidenceAngleDeg;
        const thetaRad = (thetaDeg * Math.PI) / 180;
        
        // Hit point is on same horizontal line as source
        const hitPoint = {
          x: MIRROR_DROP_ZONE.x,
          y: LIGHT_SOURCE.y,
        };
        
        // Incident ray is horizontal (angle = 0)
        const incidentAngle = 0;
        
        // Normal angle: incident angle - theta (normal tilts upward by theta)
        const normalAngle = incidentAngle - thetaRad;
        
        // Normal direction
        const normalDir = { x: Math.cos(normalAngle), y: Math.sin(normalAngle) };
        const normalLength = 80;
        
        // Show normal line in steps 4-7, with different opacity/emphasis
        const isStep6 = step === 6;
        const isEarlyStep = step >= 4 && step <= 5;
        const showNormal = showAngles || isEarlyStep;
        
        if (!showNormal) return null;
        
        return (
          <motion.line
            x1={hitPoint.x - normalDir.x * normalLength}
            y1={hitPoint.y - normalDir.y * normalLength}
            x2={hitPoint.x + normalDir.x * normalLength}
            y2={hitPoint.y + normalDir.y * normalLength}
            stroke="#ffffff"
            strokeWidth={isStep6 ? "3" : isEarlyStep ? "2" : "2"}
            strokeDasharray="6 4"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ 
              pathLength: 1, 
              opacity: isStep6 ? [0.9, 1, 0.9] : isEarlyStep ? 0.5 : 0.7 
            }}
            transition={{ 
              duration: 0.8, 
              delay: isStep6 ? 0.5 : isEarlyStep ? 0.3 : 0,
              repeat: isStep6 ? Infinity : 0,
              repeatType: 'reverse',
              repeatDelay: 0.5,
            }}
            style={{
              filter: isStep6 ? 'drop-shadow(0 0 8px rgba(255,255,255,0.8))' : 'none',
            }}
          />
        );
      })()}

      {/* Angle arcs (Step 6+) - Dial controls θ directly, arcs show same θ */}
      {showAngles && step >= 6 && mirrorPlaced && (() => {
        // Helper functions
        const toRad = (deg: number) => (deg * Math.PI) / 180;
        const toDeg = (rad: number) => Math.round((rad * 180) / Math.PI);
        
        // incidenceAngleDeg is the angle of incidence (θ) - what the dial shows
        const thetaDeg = incidenceAngleDeg;
        const thetaRad = toRad(thetaDeg);
        
        // Hit point is on same horizontal line as source
        const hitPoint = {
          x: MIRROR_DROP_ZONE.x,
          y: LIGHT_SOURCE.y,
        };
        
        // Incident ray is horizontal (angle = 0)
        const incidentAngle = 0;
        
        // Normal angle: incident angle - theta (normal tilts upward by theta)
        const normalAngle = incidentAngle - thetaRad;
        
        // Normal vector
        const normal = {
          x: Math.cos(normalAngle),
          y: Math.sin(normalAngle),
        };
        
        // Incident direction (horizontal, pointing right)
        const incidentDir = { x: 1, y: 0 };
        
        // Calculate reflection using helper function
        const reflectedDir = getReflectedDir(incidentDir, normalAngle);
        const reflectedAngle = Math.atan2(reflectedDir.y, reflectedDir.x);
        
        const isStep6 = step === 6;
        const arcRadius = step === 6 ? 70 : 50;
        
        // Determine which side is incident relative to normal
        // Since incident is horizontal (0°) and normal is at -theta, diff is positive
        const diff = thetaRad; // incident is above normal
        const signIncident = 1; // incident is on positive side
        const signReflected = -1; // reflected is on opposite side
        
        // Draw two symmetric arcs around the normal with the same θ
        // Incident arc: normal → incident side
        const startIncident = normalAngle;
        const endIncident = normalAngle + signIncident * thetaRad;
        
        // Reflected arc: normal → other side, same angle
        const startReflected = normalAngle;
        const endReflected = normalAngle + signReflected * thetaRad;
        
        // 7. Helper function to create arc path
        const arcPath = (start: number, end: number) => {
          const largeArc = Math.abs(end - start) > Math.PI ? 1 : 0;
          const sweep = end > start ? 1 : 0;
          const x1 = hitPoint.x + arcRadius * Math.cos(start);
          const y1 = hitPoint.y + arcRadius * Math.sin(start);
          const x2 = hitPoint.x + arcRadius * Math.cos(end);
          const y2 = hitPoint.y + arcRadius * Math.sin(end);
          return `M ${x1} ${y1} A ${arcRadius} ${arcRadius} 0 ${largeArc} ${sweep} ${x2} ${y2}`;
        };
        
        const incidentArcPath = arcPath(startIncident, endIncident);
        const reflectedArcPath = arcPath(startReflected, endReflected);
        
        // 8. Calculate label positions (at mid-angle of each arc)
        const midIncident = (startIncident + endIncident) / 2;
        const midReflected = (startReflected + endReflected) / 2;
        const labelRadius = arcRadius + 18;
        
        const incidentLabelPos = {
          x: hitPoint.x + labelRadius * Math.cos(midIncident),
          y: hitPoint.y + labelRadius * Math.sin(midIncident),
        };
        const reflectedLabelPos = {
          x: hitPoint.x + labelRadius * Math.cos(midReflected),
          y: hitPoint.y + labelRadius * Math.sin(midReflected),
        };
        
        // Angles always match because we use the same theta
        const anglesMatch = true;

        return (
          <>
            {/* Incident angle arc - from normal to incident ray (on incident side) */}
            <motion.path
              d={incidentArcPath}
              stroke="#fbbf24"
              strokeWidth={isStep6 ? "6" : "4"}
              fill="none"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ 
                pathLength: 1,
                opacity: isStep6 ? [1, 1.3, 1] : 1,
              }}
              transition={{ 
                duration: 1,
                delay: isStep6 ? 0.8 : 0,
                repeat: isStep6 ? Infinity : 0,
                repeatType: 'reverse',
                repeatDelay: 0.5,
              }}
              style={{
                filter: isStep6 
                  ? 'drop-shadow(0 0 15px #fbbf24), drop-shadow(0 0 25px rgba(251, 191, 36, 0.6))'
                  : 'drop-shadow(0 0 10px #fbbf24)',
              }}
            />
            {/* Reflected angle arc - from normal to reflected ray (on opposite side, same angle) */}
            <motion.path
              d={reflectedArcPath}
              stroke="#00FFFF"
              strokeWidth={isStep6 ? "6" : "4"}
              fill="none"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ 
                pathLength: 1,
                opacity: isStep6 ? [1, 1.3, 1] : 1,
              }}
              transition={{ 
                duration: 1, 
                delay: isStep6 ? 1.1 : 0.3,
                repeat: isStep6 ? Infinity : 0,
                repeatType: 'reverse',
                repeatDelay: 0.5,
              }}
              style={{
                filter: isStep6
                  ? 'drop-shadow(0 0 15px #00FFFF), drop-shadow(0 0 25px rgba(0, 255, 255, 0.6))'
                  : 'drop-shadow(0 0 10px #00FFFF)',
              }}
            />
            {/* Angle labels - ALWAYS show the SAME number for both */}
            <g>
              <motion.text
                x={incidentLabelPos.x}
                y={incidentLabelPos.y}
                fill="#fbbf24"
                fontSize={isStep6 ? "22" : "18"}
                fontWeight="bold"
                textAnchor="middle"
                dominantBaseline="middle"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ 
                  opacity: 1, 
                  scale: 1,
                  textShadow: isStep6 ? [
                    '0 0 10px rgba(251, 191, 36, 0.8)',
                    '0 0 20px rgba(251, 191, 36, 1)',
                    '0 0 10px rgba(251, 191, 36, 0.8)',
                  ] : [],
                }}
                transition={{ 
                  delay: isStep6 ? 1.2 : 0.5,
                  duration: 0.5,
                  repeat: isStep6 ? Infinity : 0,
                  repeatType: 'reverse',
                  repeatDelay: 0.5,
                }}
                style={{
                  filter: isStep6 ? 'drop-shadow(0 0 8px #fbbf24)' : 'none',
                }}
              >
                θᵢ = {thetaDeg}°
              </motion.text>
              <motion.text
                x={reflectedLabelPos.x}
                y={reflectedLabelPos.y}
                fill="#00FFFF"
                fontSize={isStep6 ? "22" : "18"}
                fontWeight="bold"
                textAnchor="middle"
                dominantBaseline="middle"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ 
                  opacity: 1, 
                  scale: 1,
                  textShadow: isStep6 ? [
                    '0 0 10px rgba(0, 255, 255, 0.8)',
                    '0 0 20px rgba(0, 255, 255, 1)',
                    '0 0 10px rgba(0, 255, 255, 0.8)',
                  ] : [],
                }}
                transition={{ 
                  delay: isStep6 ? 1.5 : 0.8,
                  duration: 0.5,
                  repeat: isStep6 ? Infinity : 0,
                  repeatType: 'reverse',
                  repeatDelay: 0.5,
                }}
                style={{
                  filter: isStep6 ? 'drop-shadow(0 0 8px #00FFFF)' : 'none',
                }}
              >
                θᵣ = {thetaDeg}°
              </motion.text>
            </g>
            {/* Sparkles when angles match (Step 6) - always true since we use same theta */}
            {isStep6 && [...Array(8)].map((_, i) => {
              const angle = (i * Math.PI * 2) / 8;
              const radius = 80;
              return (
                <motion.circle
                  key={i}
                  cx={hitPoint.x + Math.cos(angle) * radius}
                  cy={hitPoint.y + Math.sin(angle) * radius}
                  r="4"
                  fill={i % 2 === 0 ? "#fbbf24" : "#00FFFF"}
                  initial={{ opacity: 0, scale: 0 }}
                  animate={{
                    opacity: [0, 1, 0.8, 0],
                    scale: [0, 1.5, 1, 0],
                  }}
                  transition={{
                    duration: 2,
                    repeat: Infinity,
                    delay: i * 0.2,
                    ease: 'easeInOut',
                  }}
                  style={{
                    filter: i % 2 === 0 
                      ? 'drop-shadow(0 0 10px #fbbf24)' 
                      : 'drop-shadow(0 0 10px #00FFFF)',
                  }}
                />
              );
            })}
          </>
        );
      })()}

      {/* Beam */}
      {beamProgress > 0 && (
        <>
          {/* Incident beam (yellow) - travels first in straight line */}
          <motion.line
            x1={beamPath[0].x}
            y1={beamPath[0].y}
            x2={beamPath[1].x}
            y2={beamPath[1].y}
            stroke="#fbbf24"
            strokeWidth="6"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ 
              pathLength: beamProgress < 0.5 ? beamProgress * 2 : 1 
            }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            style={{
              filter: 'drop-shadow(0 0 12px #fbbf24), drop-shadow(0 0 24px rgba(251, 191, 36, 0.5))',
            }}
          />
          {/* Light particles along incident beam */}
          {mirrorPlaced && [...Array(3)].map((_, i) => {
            const incidentProgress = Math.min(beamProgress * 2, 1);
            const posX = beamPath[0].x + (beamPath[1].x - beamPath[0].x) * incidentProgress;
            const posY = beamPath[0].y + (beamPath[1].y - beamPath[0].y) * incidentProgress;
            return (
              <motion.circle
                key={`incident-${i}`}
                cx={posX + (i - 1) * 15}
                cy={posY + (i - 1) * 8}
                r="4"
                fill="#fbbf24"
                opacity={incidentProgress > 0.3 ? 0.8 : 0}
                style={{
                  filter: 'drop-shadow(0 0 8px #fbbf24)',
                }}
                animate={{
                  scale: [1, 1.5, 1],
                  opacity: [0.6, 1, 0.6],
                }}
                transition={{
                  duration: 1,
                  repeat: Infinity,
                  delay: i * 0.2,
                }}
              />
            );
          })}
          {/* Reflected beam (cyan) - only shows after incident beam reaches mirror */}
          {beamPath.length > 2 && beamProgress > 0.5 && (
            <>
              <motion.line
                x1={beamPath[1].x}
                y1={beamPath[1].y}
                x2={beamPath[2].x}
                y2={beamPath[2].y}
                stroke="#00FFFF"
                strokeWidth="6"
                strokeLinecap="round"
                initial={{ pathLength: 0 }}
                animate={{ 
                  pathLength: (beamProgress - 0.5) * 2 
                }}
                transition={{ duration: 0.6, ease: "easeOut" }}
                style={{
                  filter: 'drop-shadow(0 0 12px #00FFFF), drop-shadow(0 0 24px rgba(0, 255, 255, 0.5))',
                }}
              />
              {/* Light particles along reflected beam */}
              {[...Array(5)].map((_, i) => {
                const reflectedProgress = Math.max(0, Math.min((beamProgress - 0.5) * 2, 1));
                const posX = beamPath[1].x + (beamPath[2].x - beamPath[1].x) * reflectedProgress;
                const posY = beamPath[1].y + (beamPath[2].y - beamPath[1].y) * reflectedProgress;
                return (
                  <motion.circle
                    key={`reflected-${i}`}
                    cx={posX + Math.cos((i * Math.PI * 2) / 5) * 10}
                    cy={posY + Math.sin((i * Math.PI * 2) / 5) * 10}
                    r="5"
                    fill="#00FFFF"
                    opacity={reflectedProgress > 0.2 ? 0.9 : 0}
                    style={{
                      filter: 'drop-shadow(0 0 10px #00FFFF)',
                    }}
                    animate={{
                      scale: [1, 1.8, 1],
                      opacity: [0.7, 1, 0.7],
                    }}
                    transition={{
                      duration: 1.2,
                      repeat: Infinity,
                      delay: i * 0.15,
                    }}
                  />
                );
              })}
            </>
          )}
          {/* Main light particle (traveling along beam) */}
          <motion.circle
            cx={beamProgress < 0.5 
              ? beamPath[0].x + (beamPath[1].x - beamPath[0].x) * (beamProgress * 2)
              : beamPath[1].x + (beamPath[2]?.x - beamPath[1].x || 0) * ((beamProgress - 0.5) * 2)
            }
            cy={beamProgress < 0.5 
              ? beamPath[0].y + (beamPath[1].y - beamPath[0].y) * (beamProgress * 2)
              : beamPath[1].y + (beamPath[2]?.y - beamPath[1].y || 0) * ((beamProgress - 0.5) * 2)
            }
            r="12"
            fill={beamProgress < 0.5 ? "#fbbf24" : "#00FFFF"}
            style={{
              filter: beamProgress < 0.5 
                ? 'drop-shadow(0 0 15px #fbbf24), drop-shadow(0 0 30px rgba(251, 191, 36, 0.6))'
                : 'drop-shadow(0 0 15px #00FFFF), drop-shadow(0 0 30px rgba(0, 255, 255, 0.6))',
            }}
            animate={{
              scale: [1, 1.3, 1],
            }}
            transition={{
              duration: 0.5,
              repeat: Infinity,
            }}
          />
        </>
      )}

      {/* Mirror */}
      {(step >= 2) && (() => {
        const pos = mirrorPlaced ? MIRROR_DROP_ZONE : mirrorPosition;
        
        // For Step 6+: incidenceAngleDeg is θ, derive mirror angle from it
        // For other steps: use incidenceAngleDeg directly (legacy behavior)
        let angleRad: number;
        if (step >= 6 && mirrorPlaced) {
          // New approach: derive mirror angle from θ
          const thetaDeg = incidenceAngleDeg;
          const thetaRad = (thetaDeg * Math.PI) / 180;
          const incidentAngle = 0; // horizontal
          const normalAngle = incidentAngle - thetaRad;
          angleRad = normalAngle - Math.PI / 2; // mirror is perpendicular to normal
        } else {
          // Legacy: use incidenceAngleDeg directly
          angleRad = (incidenceAngleDeg * Math.PI) / 180;
        }
        
        const length = 120;
        const x1 = pos.x - (length / 2) * Math.cos(angleRad);
        const y1 = pos.y - (length / 2) * Math.sin(angleRad);
        const x2 = pos.x + (length / 2) * Math.cos(angleRad);
        const y2 = pos.y + (length / 2) * Math.sin(angleRad);

        return (
          <>
            {mirrorGlow && (
              <motion.line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#00FFFF"
                strokeWidth="20"
                strokeLinecap="round"
                opacity={0.4}
                animate={{
                  opacity: [0.4, 0.8, 0.4],
                }}
                transition={{
                  duration: 0.5,
                  repeat: Infinity,
                }}
              />
            )}
            {/* Mirror surface indicator - very faint thin line to distinguish from normal */}
            {(step >= 4 && step <= 7 && mirrorPlaced) && (
              <motion.line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#00FFFF"
                strokeWidth="6"
                strokeLinecap="round"
                strokeOpacity="0.2"
                style={{
                  filter: 'drop-shadow(0 0 3px rgba(0, 255, 255, 0.2))',
                }}
              />
            )}
            <motion.line
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="#00FFFF"
              strokeWidth="10"
              strokeLinecap="round"
              style={{
                filter: 'drop-shadow(0 0 15px #00FFFF), drop-shadow(0 0 30px rgba(0, 255, 255, 0.4))',
              }}
              initial={step === 2 || (step === 4 && mirrorPlaced) ? { opacity: 0, scale: 0.8 } : {}}
              animate={step === 2 || (step === 4 && mirrorPlaced) ? { 
                opacity: 1, 
                scale: 1,
              } : {}}
              transition={{ 
                duration: 0.5,
                type: 'spring',
                stiffness: 200,
              }}
            />
            {/* Reflection particles at mirror (Steps 4+) */}
            {mirrorPlaced && beamProgress > 0.4 && beamProgress < 0.6 && step >= 4 && (
              <motion.g
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.2 }}
              >
                {[...Array(8)].map((_, i) => {
                  const angle = (i * Math.PI * 2) / 8;
                  const reflectionAngle = angle + Math.PI / 2;
                  return (
                    <motion.circle
                      key={i}
                      cx={pos.x}
                      cy={pos.y}
                      r="6"
                      fill="#00FFFF"
                      style={{ filter: 'drop-shadow(0 0 10px #00FFFF)' }}
                      initial={{ opacity: 0, scale: 0, x: pos.x, y: pos.y }}
                      animate={{
                        x: pos.x + Math.cos(reflectionAngle) * (30 + i * 5),
                        y: pos.y + Math.sin(reflectionAngle) * (30 + i * 5),
                        opacity: [0, 1, 0.8, 0],
                        scale: [0, 1.5, 1, 0],
                      }}
                      transition={{
                        duration: 1,
                        delay: 0.1 * i,
                        repeat: Infinity,
                        repeatDelay: 0.5,
                      }}
                    />
                  );
                })}
              </motion.g>
            )}
          </>
        );
      })()}

      {/* Crystal Bat - Using actual game component */}
      {showBat && step >= 10 && (
        <foreignObject
          x={CRYSTAL_BAT_POSITION.x - 32}
          y={CRYSTAL_BAT_POSITION.y - 32}
          width="64"
          height="64"
        >
          <div className="relative w-full h-full">
            <CrystalBat
              position={{ x: 32, y: 32 }}
              isHit={batHit}
              onHitComplete={() => {
                // Hit animation complete
              }}
              levelId={1}
              hp={1}
              initialX={32}
              showWeaknessBadge={false}
            />
          </div>
        </foreignObject>
      )}

      {/* Light Source */}
      <circle
        cx={LIGHT_SOURCE.x}
        cy={LIGHT_SOURCE.y}
        r="20"
        fill="#fbbf24"
        style={{
          filter: 'drop-shadow(0 0 15px #fbbf24)',
        }}
      />
    </svg>
    {/* Crystal Bat - Using actual game component, rendered outside SVG */}
    {showBat && step >= 10 && (
      <>
        <style>{`
          /* Hide the outer pulsing ring (square/circle) behind the bat - very aggressive selectors */
          div[style*="100px"][style*="z-[99]"] {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
          }
          div[class*="z-[99]"] {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
          }
          div[style*="100px"] {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
          }
          div[class*="rounded-full"][class*="border"] {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
          }
          /* Hide the motion.div wrapper for the outer ring */
          div[style*="left"][style*="top"][style*="width"] > div[class*="rounded-full"] {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
          }
        `}</style>
        <div
          className="absolute pointer-events-none"
          style={{
            left: `${CRYSTAL_BAT_POSITION.x - 32}px`,
            top: `${CRYSTAL_BAT_POSITION.y - 32}px`,
            width: '64px',
            height: '64px',
          }}
        >
          <CrystalBat
            position={{ x: 32, y: 32 }}
            isHit={batHit}
            onHitComplete={() => {
              // Hit animation complete
            }}
            levelId={1}
            hp={1}
            initialX={32}
            showWeaknessBadge={false}
          />
        </div>
      </>
    )}
    </>
  );
}

export function ReflectionTutorial({ onComplete, onSkip, forceShow = false }: ReflectionTutorialProps) {
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [beamProgress, setBeamProgress] = useState(0);
  const [mirrorPosition, setMirrorPosition] = useState<Point>({ x: 150, y: 150 });
  const [incidenceAngleDeg, setIncidenceAngleDeg] = useState(45); // Angle of incidence in degrees (measured from normal)
  const [mirrorPlaced, setMirrorPlaced] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showGhostPath, setShowGhostPath] = useState(false);
  const [showAngles, setShowAngles] = useState(false);
  const [showBat, setShowBat] = useState(false);
  const [canProceed, setCanProceed] = useState(false);
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; vx: number; vy: number }>>([]);
  const [batHit, setBatHit] = useState(false);
  const [mirrorGlow, setMirrorGlow] = useState(false);
  const [showPerfect, setShowPerfect] = useState(false);
  const [dragTrail, setDragTrail] = useState<Point[]>([]);
  const [selectedMirrorId, setSelectedMirrorId] = useState<string | null>(null);
  const [gameStep, setGameStep] = useState<'predict' | 'simulate' | 'compare'>('predict');
  
  const canvasRef = useRef<HTMLDivElement>(null);
  const beamAnimationRef = useRef<number | null>(null);

  // Animate beam progress from 0 to 1 over time
  const animateBeamProgress = useCallback((duration: number = 1500) => {
    // Cancel any existing animation
    if (beamAnimationRef.current !== null) {
      cancelAnimationFrame(beamAnimationRef.current);
    }
    
    setBeamProgress(0);
    const startTime = Date.now();
    
    const animate = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(elapsed / duration, 1);
      setBeamProgress(progress);
      
      if (progress < 1) {
        beamAnimationRef.current = requestAnimationFrame(animate);
      } else {
        beamAnimationRef.current = null;
      }
    };
    
    beamAnimationRef.current = requestAnimationFrame(animate);
  }, []);

  // Cleanup animation on unmount
  useEffect(() => {
    return () => {
      if (beamAnimationRef.current !== null) {
        cancelAnimationFrame(beamAnimationRef.current);
      }
    };
  }, []);

  // Generate particles
  useEffect(() => {
    const newParticles = Array.from({ length: 25 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      y: Math.random() * 100,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
    }));
    setParticles(newParticles);
  }, []);

  // Step initialization effects
  useEffect(() => {
    if (currentStep === 1) {
      setMirrorPlaced(false);
      setTimeout(() => {
        animateBeamProgress(1500);
        setTimeout(() => setCanProceed(true), 2000);
      }, 500);
    }
  }, [currentStep, animateBeamProgress]);

  useEffect(() => {
    if (currentStep === 2) {
      setMirrorPosition({ x: 550, y: 300 });
      setIncidenceAngleDeg(45);
      setMirrorPlaced(true);
      setMirrorGlow(false);
      setTimeout(() => {
        animateBeamProgress(1500);
        setTimeout(() => {
          setMirrorGlow(true);
          if (!isSoundMuted()) playMirrorClick();
          setTimeout(() => {
            setMirrorGlow(false);
            setCanProceed(true);
          }, 1000);
        }, 400);
      }, 800);
    }
  }, [currentStep]);

  useEffect(() => {
    if (currentStep === 3) {
      setCanProceed(true);
    }
  }, [currentStep]);

  useEffect(() => {
    if (currentStep === 4) {
      setMirrorPosition({ x: 150, y: 150 });
      setMirrorPlaced(false);
      setBeamProgress(0);
      setCanProceed(false); // User must drag mirror to proceed
      setDragTrail([]);
      setSelectedMirrorId(null);
    }
  }, [currentStep]);

  useEffect(() => {
    if (currentStep === 5) {
      setShowGhostPath(false); // Remove ghost path for this step - just explore rotation
      setIncidenceAngleDeg(45);
      setMirrorPlaced(true);
      setMirrorPosition(MIRROR_DROP_ZONE);
      setSelectedMirrorId('tutorial-mirror'); // Auto-select mirror for rotation
      setTimeout(() => {
        animateBeamProgress(1500);
        setTimeout(() => {
          setCanProceed(true); // Allow proceeding after seeing the beam
        }, 2000);
      }, 500);
      setShowPerfect(false);
    }
  }, [currentStep, animateBeamProgress]);

  useEffect(() => {
    if (currentStep === 5 && showGhostPath && false) { // Disabled for step 5 - just explore rotation
      const targetX = CRYSTAL_BAT_POSITION.x;
      const targetY = CRYSTAL_BAT_POSITION.y;
      
      const angleRad = (incidenceAngleDeg * Math.PI) / 180;
      const mirrorDir = { x: Math.cos(angleRad), y: Math.sin(angleRad) };
      const intersection = {
        x: MIRROR_DROP_ZONE.x - (50) * mirrorDir.x,
        y: MIRROR_DROP_ZONE.y - (50) * mirrorDir.y,
      };
      const incidentDir = { x: intersection.x - LIGHT_SOURCE.x, y: intersection.y - LIGHT_SOURCE.y };
      const incidentLength = Math.sqrt(incidentDir.x ** 2 + incidentDir.y ** 2);
      const incidentNorm = { x: incidentDir.x / incidentLength, y: incidentDir.y / incidentLength };
      // Calculate normal angle (mirror angle + 90°)
      const normalAngleRad = angleRad + Math.PI / 2;
      // Use helper function for reflection calculation
      const reflectedDir = getReflectedDir(incidentNorm, normalAngleRad);
      const beamEnd = {
        x: intersection.x + reflectedDir.x * 300,
        y: intersection.y + reflectedDir.y * 300,
      };
      
      // Use distance to ray segment for more accurate hit detection
      const distance = distanceToLineSegment(
        { x: targetX, y: targetY },
        intersection,
        beamEnd
      );
      if (distance < 50 && !showPerfect) {
        setShowPerfect(true);
        if (!isSoundMuted()) {
          playSparkle();
          playChime(800, 200);
        }
        setTimeout(() => setCanProceed(true), 1000);
      } else if (distance >= 50) {
        setShowPerfect(false);
      }
    }
  }, [currentStep, showGhostPath, incidenceAngleDeg, showPerfect]);

  useEffect(() => {
    if (currentStep === 6) {
      setShowAngles(true);
      setShowGhostPath(false);
      setIncidenceAngleDeg(45);
      setMirrorPlaced(true);
      setMirrorPosition(MIRROR_DROP_ZONE);
      setSelectedMirrorId('tutorial-mirror'); // Auto-select mirror
      setTimeout(() => {
        animateBeamProgress(1500);
        setTimeout(() => {
          if (!isSoundMuted()) {
            playSparkle();
            playChime(800, 200);
          }
          setTimeout(() => setCanProceed(true), 2500);
        }, 500);
      }, 500);
    }
  }, [currentStep, animateBeamProgress]);

  useEffect(() => {
    if (currentStep === 7) {
      setGameStep('predict');
      setCanProceed(true);
    }
  }, [currentStep]);

  useEffect(() => {
    if (currentStep === 8) {
      setGameStep('simulate');
      setTimeout(() => {
        animateBeamProgress(1500);
        setTimeout(() => {
          setGameStep('compare');
          setTimeout(() => setCanProceed(true), 2000);
        }, 1500);
      }, 500);
    }
  }, [currentStep, animateBeamProgress]);

  useEffect(() => {
    if (currentStep === 9) {
      setShowBat(true);
      setShowAngles(false);
      setMirrorPlaced(true);
      setMirrorPosition(MIRROR_DROP_ZONE);
      setIncidenceAngleDeg(45);
      setTimeout(() => {
        animateBeamProgress(1500);
        setTimeout(() => setCanProceed(true), 2000);
      }, 500);
    }
  }, [currentStep, animateBeamProgress]);

  useEffect(() => {
    if (currentStep === 10) {
      setShowBat(true);
      setMirrorPlaced(true);
      setMirrorPosition(MIRROR_DROP_ZONE);
      
      // Hit point is on same horizontal line as source
      const hitPoint = {
        x: MIRROR_DROP_ZONE.x,
        y: LIGHT_SOURCE.y,
      };
      
      const targetX = CRYSTAL_BAT_POSITION.x;
      const targetY = CRYSTAL_BAT_POSITION.y;
      
      // Incident ray is horizontal (pointing right)
      const incidentDir = { x: 1, y: 0 };
      
      // Reflected direction: from hit point to target
      const reflectedVec = {
        x: targetX - hitPoint.x,
        y: targetY - hitPoint.y,
      };
      const reflectedLen = Math.sqrt(reflectedVec.x ** 2 + reflectedVec.y ** 2);
      const reflectedDir = {
        x: reflectedVec.x / reflectedLen,
        y: reflectedVec.y / reflectedLen,
      };
      
      // Calculate normal from reflection formula: reflected = incident - 2*(incident·normal)*normal
      // Solving for normal: normal = (incident - reflected) / (2 * (incident·normal))
      // Actually, simpler: normal is the bisector of incident and reflected
      const incidentAngle = 0; // horizontal
      const reflectedAngle = Math.atan2(reflectedDir.y, reflectedDir.x);
      const normalAngle = (incidentAngle + reflectedAngle) / 2;
      
      // Calculate theta (angle from normal to incident ray)
      const thetaRad = Math.abs(incidentAngle - normalAngle);
      const thetaDeg = Math.round((thetaRad * 180) / Math.PI);
      
      // Set incidenceAngleDeg to thetaDeg (dial will show this value)
      setIncidenceAngleDeg(thetaDeg);
      setTimeout(() => {
        animateBeamProgress(1500);
      }, 500);
      setBatHit(false);
      setCanProceed(false);
    }
  }, [currentStep, animateBeamProgress]);

  // Hit detection for step 10 - check if reflected beam hits the bat
  useEffect(() => {
    if (currentStep === 10 && showBat && mirrorPlaced) {
      // Use new geometry: horizontal incident ray
      const hitPoint = {
        x: MIRROR_DROP_ZONE.x,
        y: LIGHT_SOURCE.y,
      };
      
      // incidenceAngleDeg is θ (angle of incidence)
      const thetaDeg = incidenceAngleDeg;
      const thetaRad = (thetaDeg * Math.PI) / 180;
      const incidentAngle = 0; // horizontal
      const normalAngle = incidentAngle - thetaRad;
      
      // Incident direction (horizontal, pointing right)
      const incidentDir = { x: 1, y: 0 };
      
      // Calculate reflection using helper function
      const reflectedDir = getReflectedDir(incidentDir, normalAngle);
      
      // Reflected ray end point (full length for hit detection)
      const beamEnd = {
        x: hitPoint.x + reflectedDir.x * 300,
        y: hitPoint.y + reflectedDir.y * 300,
      };
      
      // Calculate distance from bat to the reflected ray segment (more accurate than endpoint distance)
      const distance = distanceToLineSegment(
        CRYSTAL_BAT_POSITION,
        hitPoint,
        beamEnd
      );
      
      // Threshold for hit detection (bat radius ~50px, so 100px is reasonable)
      const isHit = distance < 100;
      
      if (isHit && !batHit) {
        setBatHit(true);
        setCanProceed(true);
        if (!isSoundMuted()) {
          playSparkle();
          playChime(1000, 300);
        }
      } else if (!isHit && batHit) {
        // Reset if beam moves away
        setBatHit(false);
        setCanProceed(false);
      }
    }
  }, [currentStep, showBat, mirrorPlaced, incidenceAngleDeg, batHit]);

  useEffect(() => {
    if (currentStep === 11) {
      setCanProceed(true);
    }
  }, [currentStep]);

  const handleBeamEnd = useCallback(() => {
    // This callback is called when beam reaches end in BeamScene
    // Hit detection is handled in the useEffect above
  }, []);

  const handleMirrorDrag = useCallback((e: React.MouseEvent | MouseEvent) => {
    if (currentStep !== 4 || mirrorPlaced || !isDragging) return;
    
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setMirrorPosition({ x, y });
    
    setDragTrail(prev => [...prev.slice(-5), { x, y }]);

    const dx = x - MIRROR_DROP_ZONE.x;
    const dy = y - MIRROR_DROP_ZONE.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < 60) {
      setMirrorPosition(MIRROR_DROP_ZONE);
      setMirrorPlaced(true);
      setIsDragging(false);
      setDragTrail([]);
      if (!isSoundMuted()) {
        playClick();
        playPop();
        playMirrorClick();
      }
      // Animate beam after mirror is placed
      setTimeout(() => {
        animateBeamProgress(1500);
        setTimeout(() => {
          setMirrorGlow(true);
          setTimeout(() => {
            setMirrorGlow(false);
            if (currentStep === 4) {
              setTimeout(() => setCanProceed(true), 1000);
            } else {
              setTimeout(() => setCanProceed(true), 500);
            }
          }, 800);
        }, 300);
      }, 200);
    }
  }, [currentStep, mirrorPlaced, isDragging]);

  useEffect(() => {
    if (isDragging && currentStep === 4) {
      const handleMove = (e: MouseEvent) => handleMirrorDrag(e);
      const handleUp = () => setIsDragging(false);
      document.addEventListener('mousemove', handleMove);
      document.addEventListener('mouseup', handleUp);
      return () => {
        document.removeEventListener('mousemove', handleMove);
        document.removeEventListener('mouseup', handleUp);
      };
    }
  }, [isDragging, currentStep, handleMirrorDrag]);

  const getStepText = (): { title: string; luminaMessage: string; formula?: string; note?: string; clearAllMessage?: string } => {
    switch (currentStep) {
      case 1:
        return {
          title: "Welcome to Mirror Lab!",
          luminaMessage: "Ready to master light reflection? 🎮\n\nLight travels in straight lines... but when it hits a mirror, everything changes!",
        };
      case 2:
        return {
          title: "This is a mirror!",
          luminaMessage: "Watch what happens when light hits it!\n\nThe beam BOUNCES off the mirror — this is called reflection.",
        };
      case 3:
        return {
          title: "Meet Your Game Screen",
          luminaMessage: "On the left: Tools panel with mirrors.\nIn the center: The game grid where you place mirrors.\nOn the right: Timer, Learning Focus, and game info.",
        };
      case 4:
        return {
          title: "The Tools Panel",
          luminaMessage: "Try it! Drag the mirror from the Tools panel onto the grid. Watch how the light beam reflects when you place it!",
        };
      case 5:
        return {
          title: "Rotate the Mirror",
          luminaMessage: "", // Empty - banner above grid shows the message instead
        };
      case 6:
        return {
          title: "The Secret Rule of Reflection!",
          luminaMessage: "",
          formula: "θᵢ = θᵣ",
          note: "When light hits a mirror, the angle it comes in equals the angle it goes out.\n\n✨ This rule ALWAYS applies! Remember: measure angles from the normal line.",
        };
      case 7:
        return {
          title: "Predict → Simulate → Compare",
          luminaMessage: "The game has 3 steps:\n\n🎯 Step 1: Predict\nArrange your mirrors based on the law you learned\n\n▶️ Step 2: Simulate\nClick 'Launch Beam' to see what happens\n\n📊 Step 3: Compare\nSee how accurate you were!",
        };
      case 8:
        return {
          title: "Launch Beam Button",
          luminaMessage: "Once your mirrors are positioned, click 'Launch Beam' at the bottom. Watch the light travel and reflect off your mirrors!",
        };
      case 9:
        return {
          title: "Timer & Learning Focus",
          luminaMessage: "Watch the timer at the top-right! You have limited time. The Learning Focus panel reminds you: 'Angle of incidence = Angle of reflection'.",
          clearAllMessage: "Use 'Clear All' to remove all mirrors and start fresh!",
        };
      case 10:
        return {
          title: "Hit the Crystal Bat!",
          luminaMessage: "Your goal: Reflect the beam to hit the Crystal Bat!\n\n💡 How to do it:\n• Rotate the mirror using the Angle Control slider\n• Watch the reflected beam change direction in real-time\n• Keep adjusting until the beam hits the target\n\n🎯 Strategy: Make the incident angle equal the reflected angle (θᵢ = θᵣ). Use the dotted normal line as your reference!",
        };
      case 11:
        return {
          title: "You're Ready to Play!",
          luminaMessage: "Remember: Drag mirror → Select it → Use Angle Control → Launch Beam → Hit the target! Use the rule: angle in = angle out. Good luck!",
        };
      default:
        return { title: "", luminaMessage: "" };
    }
  };

  const nextStep = () => {
    if (!canProceed && currentStep !== 4 && currentStep !== 5 && currentStep !== 10) return;
    if (currentStep < 11) {
      setCurrentStep((prev) => (prev + 1) as Step);
      setCanProceed(false);
      if (!isSoundMuted()) playClick();
    }
  };

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => (prev - 1) as Step);
      setCanProceed(false);
      if (!isSoundMuted()) playClick();
    }
  };

  return (
    <DndProvider backend={HTML5Backend}>
      <div className="fixed inset-0 z-[200] bg-gradient-to-br from-[#0B0C20] via-blue-950 to-purple-950" style={{ minHeight: '100vh' }}>
        {/* Floating particles */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none opacity-60">
          {particles.map((p) => (
            <motion.div
              key={p.id}
              className="absolute w-1 h-1 bg-cyan-400 rounded-full opacity-30"
              style={{
                left: `${p.x}%`,
                top: `${p.y}%`,
                boxShadow: '0 0 4px #00FFFF',
              }}
              animate={{
                scale: [1, 1.5, 1],
                opacity: [0.2, 0.5, 0.2],
              }}
              transition={{
                duration: 2 + Math.random() * 2,
                repeat: Infinity,
              }}
            />
          ))}
        </div>

        {/* Main content container */}
        {currentStep <= 2 ? (
          /* Welcome steps - centered like story screen with attention-grabbing visuals */
          <div className="relative z-10 h-full flex items-center justify-center px-4 text-center" style={{ pointerEvents: 'auto' }}>
            <div className="w-full max-w-4xl space-y-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.5 }}
                  className="space-y-6"
                >
                  {/* Large Animated Lumina Character */}
                  <div className="flex justify-center mb-6">
                    <motion.div
                      initial={{ scale: 0, rotate: -180 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ 
                        type: 'spring', 
                        stiffness: 200, 
                        damping: 15,
                        delay: 0.2 
                      }}
                    >
                      <Lumina size="large" animated={true} />
                    </motion.div>
                  </div>

                  {/* Glowing Title with Animation */}
                  <motion.h3 
                    className="text-5xl md:text-7xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-blue-300 to-purple-300 mb-4"
                    initial={{ opacity: 0, y: -30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4, duration: 0.6 }}
                    style={{
                      textShadow: '0 0 40px rgba(34, 211, 238, 0.8), 0 0 80px rgba(34, 211, 238, 0.4)',
                      filter: 'drop-shadow(0 0 20px rgba(34, 211, 238, 0.6))',
                    }}
                  >
                    {getStepText().title}
                  </motion.h3>

                  {/* Animated Subtitle */}
                  <motion.p 
                    className="text-xl md:text-2xl text-slate-100/90 leading-relaxed max-w-3xl mx-auto"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.6, duration: 0.6 }}
                  >
                    {getStepText().luminaMessage}
                  </motion.p>

                  {/* Preview Animation - Light Beam & Mirror (Step 1) */}
                  {currentStep === 1 && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.8, duration: 0.5 }}
                      className="relative mx-auto mt-8"
                      style={{ width: '600px', height: '300px' }}
                    >
                      <svg width="600" height="300" className="absolute inset-0">
                        {/* Animated light beam */}
                        <motion.line
                          x1="50"
                          y1="150"
                          x2="300"
                          y2="150"
                          stroke="#fbbf24"
                          strokeWidth="6"
                          strokeLinecap="round"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 1.5, delay: 1, repeat: Infinity, repeatDelay: 1 }}
                          style={{
                            filter: 'drop-shadow(0 0 10px #fbbf24)',
                          }}
                        />
                        {/* Animated mirror */}
                        <motion.line
                          x1="300"
                          y1="120"
                          x2="300"
                          y2="180"
                          stroke="#00FFFF"
                          strokeWidth="10"
                          strokeLinecap="round"
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 2, duration: 0.5 }}
                          style={{
                            filter: 'drop-shadow(0 0 15px #00FFFF)',
                          }}
                        />
                        {/* Reflected beam */}
                        <motion.line
                          x1="300"
                          y1="150"
                          x2="550"
                          y2="50"
                          stroke="#00FFFF"
                          strokeWidth="6"
                          strokeLinecap="round"
                          strokeDasharray="8 4"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: 1 }}
                          transition={{ duration: 1, delay: 2.5, repeat: Infinity, repeatDelay: 1 }}
                          style={{
                            filter: 'drop-shadow(0 0 10px #00FFFF)',
                          }}
                        />
                        {/* Light source */}
                        <motion.circle
                          cx="50"
                          cy="150"
                          r="15"
                          fill="#fbbf24"
                          animate={{
                            scale: [1, 1.2, 1],
                            opacity: [0.8, 1, 0.8],
                          }}
                          transition={{
                            duration: 1.5,
                            repeat: Infinity,
                          }}
                          style={{
                            filter: 'drop-shadow(0 0 15px #fbbf24)',
                          }}
                        />
                        {/* Light particles at target */}
                        {[0, 1, 2, 3, 4].map((i) => (
                          <motion.circle
                            key={i}
                            cx={550 + Math.cos((i * Math.PI * 2) / 5) * 25}
                            cy={50 + Math.sin((i * Math.PI * 2) / 5) * 25}
                            r="6"
                            fill="#00FFFF"
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{
                              opacity: [0, 1, 0.7, 0],
                              scale: [0, 1.5, 1, 0],
                            }}
                            transition={{
                              duration: 1.5,
                              delay: 2.5 + i * 0.15,
                              repeat: Infinity,
                              repeatDelay: 1,
                            }}
                            style={{
                              filter: 'drop-shadow(0 0 8px #00FFFF)',
                            }}
                          />
                        ))}
                      </svg>
                    </motion.div>
                  )}

                  {/* Preview Animation - Mirror Reflection (Step 2) */}
                  {currentStep === 2 && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.8, duration: 0.5 }}
                      className="relative mx-auto mt-8"
                      style={{ width: '600px', height: '300px' }}
                    >
                      <svg width="600" height="300" className="absolute inset-0">
                        {/* Light source */}
                        <motion.circle
                          cx="50"
                          cy="150"
                          r="20"
                          fill="#fbbf24"
                          animate={{
                            scale: [1, 1.3, 1],
                          }}
                          transition={{
                            duration: 2,
                            repeat: Infinity,
                          }}
                          style={{
                            filter: 'drop-shadow(0 0 20px #fbbf24)',
                          }}
                        />
                        {/* Incident beam */}
                        <motion.line
                          x1="50"
                          y1="150"
                          x2="300"
                          y2="150"
                          stroke="#fbbf24"
                          strokeWidth="6"
                          strokeLinecap="round"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 1, delay: 1, repeat: Infinity, repeatDelay: 1.5 }}
                          style={{
                            filter: 'drop-shadow(0 0 10px #fbbf24)',
                          }}
                        />
                        {/* Mirror with glow */}
                        <motion.g>
                          <motion.line
                            x1="300"
                            y1="100"
                            x2="300"
                            y2="200"
                            stroke="#00FFFF"
                            strokeWidth="12"
                            strokeLinecap="round"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 1.5 }}
                            style={{
                              filter: 'drop-shadow(0 0 20px #00FFFF)',
                            }}
                          />
                          <motion.line
                            x1="300"
                            y1="100"
                            x2="300"
                            y2="200"
                            stroke="#00FFFF"
                            strokeWidth="20"
                            strokeLinecap="round"
                            opacity={0.3}
                            animate={{
                              opacity: [0.3, 0.6, 0.3],
                            }}
                            transition={{
                              duration: 1.5,
                              repeat: Infinity,
                            }}
                          />
                        </motion.g>
                        {/* Reflected beam */}
                        <motion.line
                          x1="300"
                          y1="150"
                          x2="550"
                          y2="50"
                          stroke="#00FFFF"
                          strokeWidth="6"
                          strokeLinecap="round"
                          initial={{ pathLength: 0 }}
                          animate={{ pathLength: 1 }}
                          transition={{ duration: 1, delay: 2, repeat: Infinity, repeatDelay: 1.5 }}
                          style={{
                            filter: 'drop-shadow(0 0 10px #00FFFF)',
                          }}
                        />
                        {/* Angle arcs */}
                        {/* Incident angle arc (θᵢ) - from normal to incident ray */}
                        <motion.path
                          d="M 300 150 L 300 100 A 50 50 0 0 0 250 150"
                          stroke="#fbbf24"
                          strokeWidth="3"
                          fill="none"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: 1 }}
                          transition={{ delay: 2.5, duration: 0.8 }}
                        />
                        {/* Reflected angle arc (θᵣ) - from normal to reflected ray */}
                        {/* Hit point: (300, 150), Normal points up to (300, 100) */}
                        {/* Reflected ray goes from (300, 150) to (550, 50) */}
                        {/* Direction: (250, -100), angle = atan2(-100, 250) ≈ -21.8° from horizontal */}
                        {/* Normal is at -90° (pointing up), so arc sweeps from -90° to -21.8° = 68.2° clockwise */}
                        {/* Arc endpoint: 300 + 50*cos(-21.8°) ≈ 346, 150 + 50*sin(-21.8°) ≈ 131 */}
                        <motion.path
                          d="M 300 150 L 300 100 A 50 50 0 0 1 346 131"
                          stroke="#00FFFF"
                          strokeWidth="3"
                          fill="none"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ pathLength: 1, opacity: 1 }}
                          transition={{ delay: 3, duration: 0.8 }}
                        />
                        {/* Angle labels */}
                        <motion.text
                          x="280"
                          y="120"
                          fill="#fbbf24"
                          fontSize="18"
                          fontWeight="bold"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 2.5 }}
                        >
                          θᵢ
                        </motion.text>
                        <motion.text
                          x="320"
                          y="125"
                          fill="#00FFFF"
                          fontSize="18"
                          fontWeight="bold"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 3 }}
                        >
                          θᵣ
                        </motion.text>
                        {/* Light particles at reflection point */}
                        {[0, 1, 2, 3, 4].map((i) => (
                          <motion.circle
                            key={i}
                            cx={300 + Math.cos((i * Math.PI * 2) / 5 + Math.PI / 2) * 30}
                            cy={150 + Math.sin((i * Math.PI * 2) / 5 + Math.PI / 2) * 30}
                            r="5"
                            fill="#00FFFF"
                            initial={{ opacity: 0, scale: 0 }}
                            animate={{
                              opacity: [0, 1, 0.7, 0],
                              scale: [0, 1.5, 1, 0],
                            }}
                            transition={{
                              duration: 1.5,
                              delay: 2.2 + i * 0.1,
                              repeat: Infinity,
                              repeatDelay: 1.5,
                            }}
                            style={{
                              filter: 'drop-shadow(0 0 8px #00FFFF)',
                            }}
                          />
                        ))}
                      </svg>
                    </motion.div>
                  )}

                  {/* Floating Light Particles */}
                  <div className="absolute inset-0 pointer-events-none overflow-hidden">
                    {[...Array(11)].map((_, i) => (
                      <motion.div
                        key={i}
                        className="absolute"
                        style={{
                          width: '8px',
                          height: '8px',
                          borderRadius: '50%',
                          background: `radial-gradient(circle, #00FFFF, transparent)`,
                          boxShadow: '0 0 12px #00FFFF, 0 0 24px rgba(0, 255, 255, 0.5)',
                        }}
                        initial={{
                          x: `${15 + (i % 4) * 25}%`,
                          y: `${25 + Math.floor(i / 4) * 25}%`,
                          opacity: 0,
                          scale: 0,
                        }}
                        animate={{
                          y: [`${25 + Math.floor(i / 4) * 25}%`, `${15 + Math.floor(i / 4) * 25}%`, `${25 + Math.floor(i / 4) * 25}%`],
                          x: [`${15 + (i % 4) * 25}%`, `${20 + (i % 4) * 25}%`, `${15 + (i % 4) * 25}%`],
                          opacity: [0, 0.8, 0.6, 0],
                          scale: [0, 1.5, 1.2, 0],
                        }}
                        transition={{
                          duration: 4 + i * 0.3,
                          repeat: Infinity,
                          delay: i * 0.2,
                          ease: 'easeInOut',
                        }}
                      />
                    ))}
                  </div>
                </motion.div>
              </AnimatePresence>
              
              {/* Navigation buttons - centered */}
              <motion.div 
                className={`flex justify-center items-center gap-4 ${currentStep === 4 || currentStep === 5 ? 'mt-2 md:mt-3' : 'mt-12'}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1 }}
              >
                {onSkip && (
                  <Button
                    onClick={onSkip}
                    variant="outline"
                    className="bg-slate-800/50 border-slate-500/50 text-slate-300 hover:bg-slate-700/50 px-6 py-3"
                  >
                    <X className="mr-2 h-4 w-4" />
                    Skip
                  </Button>
                )}
                {currentStep > 1 && (
                  <Button
                    onClick={prevStep}
                    variant="outline"
                    className="bg-slate-800/50 border-cyan-500/50 text-cyan-300 hover:bg-cyan-900/30 px-6 py-3"
                  >
                    Previous
                  </Button>
                )}
                <Button
                  onClick={nextStep}
                  disabled={!canProceed && !(currentStep === 10 && batHit)}
                  variant="outline"
                  className="bg-slate-800/50 border-cyan-500/50 text-cyan-300 hover:bg-cyan-900/30 px-6 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </Button>
              </motion.div>
              
              {/* Progress dots */}
              <motion.div 
                className={`flex justify-center gap-2 flex-wrap ${currentStep === 4 || currentStep === 5 ? 'mt-1 md:mt-2' : 'mt-8'}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.2 }}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((step) => (
                  <motion.div
                    key={step}
                    className={`h-2 rounded-full transition-all ${
                      step === currentStep
                        ? 'bg-cyan-400 w-8 shadow-[0_0_10px_#00FFFF]'
                        : step < currentStep
                        ? 'bg-cyan-400/50 w-2'
                        : 'bg-slate-600/50 w-2'
                    }`}
                    animate={step === currentStep ? {
                      scale: [1, 1.2, 1],
                    } : {}}
                    transition={{
                      duration: 1.5,
                      repeat: step === currentStep ? Infinity : 0,
                    }}
                  />
                ))}
              </motion.div>
            </div>
          </div>
        ) : (
          /* Other steps - game layout */
            <div className={`relative z-10 w-full max-w-7xl mx-auto h-full flex flex-col ${currentStep === 4 ? 'p-2 md:p-4' : 'p-4 md:p-6'}`} style={{ pointerEvents: 'auto' }}>
            {/* Title and Subtitle */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4 }}
                className={`w-full text-center ${currentStep === 4 ? 'mb-1 md:mb-2' : 'mb-3 md:mb-4'}`}
              >
                <motion.h3 
                  className={`font-bold mb-3 md:mb-4 ${
                    currentStep === 11 
                      ? 'text-3xl md:text-4xl lg:text-5xl' 
                      : currentStep === 3
                      ? 'text-3xl md:text-4xl'
                      : 'text-3xl md:text-4xl'
                  }`}
                  style={{
                    background: currentStep === 3 
                      ? 'linear-gradient(135deg, #67e8f9, #a78bfa, #f472b6, #67e8f9)'
                      : currentStep === 11
                      ? 'linear-gradient(135deg, #fbbf24, #f59e0b, #ef4444, #ec4899, #a78bfa, #6366f1, #3b82f6, #06b6d4, #10b981, #fbbf24)'
                      : 'linear-gradient(135deg, #67e8f9, #22d3ee)',
                    backgroundSize: (currentStep === 3 || currentStep === 11) ? '200% 200%' : '100% 100%',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    filter: currentStep === 11 
                      ? 'drop-shadow(0 0 30px rgba(251, 191, 36, 0.8)) drop-shadow(0 0 60px rgba(236, 72, 153, 0.6))'
                      : 'drop-shadow(0 0 20px rgba(34, 211, 238, 0.6))',
                  }}
                  animate={(currentStep === 3 || currentStep === 11) ? {
                    backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                    scale: currentStep === 11 ? [1, 1.05, 1] : undefined,
                  } : {}}
                  transition={{
                    duration: currentStep === 11 ? 4 : 3,
                    repeat: (currentStep === 3 || currentStep === 11) ? Infinity : 0,
                    ease: 'linear',
                  }}
                >
                  {getStepText().title}
                </motion.h3>
                {currentStep === 3 ? (
                  <Step3Instructions />
                ) : currentStep === 4 ? (
                  <Step4Instructions />
                ) : (
                  <div className="mb-4 flex flex-col items-center gap-3">
                    {currentStep === 11 ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ delay: 0.3, type: 'spring', stiffness: 150 }}
                        className="w-full max-w-4xl"
                      >
                        <LuminaBubble message={getStepText().luminaMessage} />
                        {/* Enhanced visual elements for Step 11 */}
                        <motion.div
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ delay: 0.8 }}
                          className="mt-8 flex flex-wrap justify-center gap-4"
                        >
                          {['Drag', 'Select', 'Rotate', 'Launch', 'Hit'].map((action, i) => (
                            <motion.div
                              key={action}
                              initial={{ opacity: 0, y: 10, scale: 0.8 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              transition={{ delay: 1 + i * 0.1, type: 'spring', stiffness: 200 }}
                              whileHover={{ scale: 1.1, y: -2 }}
                              className="relative px-6 py-3 bg-gradient-to-br from-cyan-500/30 via-purple-500/30 to-pink-500/30 border-2 border-cyan-400/60 rounded-xl backdrop-blur-md overflow-hidden group"
                              style={{
                                boxShadow: '0 0 20px rgba(34, 211, 238, 0.4), inset 0 0 20px rgba(168, 85, 247, 0.2)',
                              }}
                            >
                              {/* Animated gradient overlay */}
                              <motion.div
                                className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent"
                                animate={{
                                  x: ['-100%', '200%'],
                                }}
                                transition={{
                                  duration: 2,
                                  repeat: Infinity,
                                  delay: i * 0.3,
                                  ease: 'linear',
                                }}
                              />
                              <span className="relative text-cyan-200 font-bold text-lg tracking-wide">
                                {action}
                              </span>
                            </motion.div>
                          ))}
                        </motion.div>
                      </motion.div>
                    ) : currentStep === 7 ? (
                      <div className="mb-2 flex flex-col items-center gap-2">
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 w-full max-w-4xl">
                          <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.1 }}
                            className="bg-[#0B1526]/95 backdrop-blur-md border-2 border-cyan-400 rounded-xl px-4 py-3 shadow-[0_0_30px_rgba(34,211,238,0.5)]"
                          >
                            <div className="text-center">
                              <p className="text-cyan-300 font-bold text-base mb-2">🎯 Step 1: Predict</p>
                              <p className="text-cyan-100 text-xs leading-tight">Arrange your mirrors based on the law you learned</p>
                            </div>
                          </motion.div>
                          <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: 0.2 }}
                            className="bg-[#0B1526]/95 backdrop-blur-md border-2 border-cyan-400 rounded-xl px-4 py-3 shadow-[0_0_30px_rgba(34,211,238,0.5)]"
                          >
                            <div className="text-center">
                              <p className="text-cyan-300 font-bold text-base mb-2">▶️ Step 2: Simulate</p>
                              <p className="text-cyan-100 text-xs leading-tight">Click 'Launch Beam' to see what happens</p>
                            </div>
                          </motion.div>
                          <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.3 }}
                            className="bg-[#0B1526]/95 backdrop-blur-md border-2 border-cyan-400 rounded-xl px-4 py-3 shadow-[0_0_30px_rgba(34,211,238,0.5)]"
                          >
                            <div className="text-center">
                              <p className="text-cyan-300 font-bold text-base mb-2">📊 Step 3: Compare</p>
                              <p className="text-cyan-100 text-xs leading-tight">See how accurate you were!</p>
                            </div>
                          </motion.div>
                        </div>
                      </div>
                    ) : (
                      <>
                        {getStepText().luminaMessage && <LuminaBubble message={getStepText().luminaMessage} />}
                        {currentStep === 9 && (() => {
                          const stepText = getStepText();
                          return stepText.clearAllMessage ? (
                            <motion.div
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{ delay: 0.8 }}
                            >
                              <LuminaBubble message={stepText.clearAllMessage} />
                            </motion.div>
                          ) : null;
                        })()}
                      </>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Formula Box (Step 6) */}
            {getStepText().formula && (
              <motion.div
                initial={{ opacity: 0, scale: 0.8, y: -20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                transition={{ delay: 0.3, type: 'spring', stiffness: 200 }}
                className="mb-6 flex justify-center"
              >
                <motion.div
                  className="relative bg-gradient-to-br from-slate-800/95 via-slate-900/95 to-slate-800/95 backdrop-blur-md border-2 rounded-2xl px-8 py-6 shadow-[0_0_40px_rgba(34,211,238,0.6),inset_0_0_30px_rgba(34,211,238,0.1)] overflow-hidden"
                  style={{
                    borderColor: currentStep === 6 ? '#22d3ee' : '#22d3ee80',
                  }}
                  animate={currentStep === 6 ? {
                    boxShadow: [
                      '0 0 40px rgba(34,211,238,0.6), inset 0 0 30px rgba(34,211,238,0.1)',
                      '0 0 60px rgba(34,211,238,0.9), inset 0 0 50px rgba(34,211,238,0.2)',
                      '0 0 40px rgba(34,211,238,0.6), inset 0 0 30px rgba(34,211,238,0.1)',
                    ],
                    scale: [1, 1.02, 1],
                  } : {}}
                  transition={{
                    duration: 2,
                    repeat: currentStep === 6 ? Infinity : 0,
                    ease: 'easeInOut',
                  }}
                >
                  {/* Animated gradient overlay for Step 6 */}
                  {currentStep === 6 && (
                    <motion.div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: 'linear-gradient(135deg, rgba(34, 211, 238, 0.2), rgba(168, 85, 247, 0.15), rgba(34, 211, 238, 0.2))',
                        backgroundSize: '200% 200%',
                      }}
                      animate={{
                        backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                      }}
                      transition={{
                        duration: 4,
                        repeat: Infinity,
                        ease: 'linear',
                      }}
                    />
                  )}
                  
                  {/* Floating particles around formula box for Step 6 */}
                  {currentStep === 6 && [...Array(12)].map((_, i) => (
                    <motion.div
                      key={i}
                      className="absolute rounded-full pointer-events-none"
                      style={{
                        width: '6px',
                        height: '6px',
                        background: i % 2 === 0 
                          ? 'radial-gradient(circle, #22d3ee, transparent)'
                          : 'radial-gradient(circle, #a78bfa, transparent)',
                        boxShadow: i % 2 === 0 
                          ? '0 0 10px #22d3ee' 
                          : '0 0 10px #a78bfa',
                      }}
                      initial={{
                        x: '50%',
                        y: '50%',
                        opacity: 0,
                      }}
                      animate={{
                        x: `${50 + Math.cos((i * Math.PI * 2) / 12) * 150}%`,
                        y: `${50 + Math.sin((i * Math.PI * 2) / 12) * 80}%`,
                        opacity: [0, 1, 0.8, 0],
                        scale: [0, 1.5, 1, 0],
                      }}
                      transition={{
                        duration: 3,
                        repeat: Infinity,
                        delay: i * 0.15,
                        ease: 'easeInOut',
                      }}
                    />
                  ))}
                  
                  <div className="relative z-10">
                    <motion.p 
                      className="text-cyan-300 text-4xl md:text-5xl font-bold text-center mb-3"
                      animate={currentStep === 6 ? {
                        textShadow: [
                          '0 0 20px rgba(34,211,238,0.8)',
                          '0 0 40px rgba(34,211,238,1), 0 0 60px rgba(168,85,247,0.6)',
                          '0 0 20px rgba(34,211,238,0.8)',
                        ],
                        scale: [1, 1.05, 1],
                      } : {}}
                      transition={{
                        duration: 2,
                        repeat: currentStep === 6 ? Infinity : 0,
                        ease: 'easeInOut',
                      }}
                      style={{
                        filter: 'drop-shadow(0 0 10px rgba(34,211,238,0.6))',
                      }}
                    >
                      {getStepText().formula}
                    </motion.p>
                    {getStepText().note && (() => {
                      const noteParts = getStepText().note?.split('\n\n') || [];
                      return (
                        <motion.div 
                          className="text-center whitespace-pre-line"
                          animate={currentStep === 6 ? {
                            opacity: [0.8, 1, 0.8],
                          } : {}}
                          transition={{
                            duration: 2,
                            repeat: currentStep === 6 ? Infinity : 0,
                          }}
                        >
                          <p className="text-cyan-100 text-base md:text-lg leading-relaxed mb-2">
                            {noteParts[0] || getStepText().note}
                          </p>
                          {noteParts[1] && (
                            <p className="text-cyan-300 text-sm md:text-base font-semibold">
                              {noteParts[1]}
                            </p>
                          )}
                        </motion.div>
                      );
                    })()}
                  </div>
                </motion.div>
              </motion.div>
            )}

            {/* Game Step Indicator (Steps 8-9) */}
            {(currentStep === 7 || currentStep === 8) && (
              <div className="flex justify-center gap-2 mb-4">
                {['predict', 'simulate', 'compare'].map((phase, idx) => (
                  <motion.div
                    key={phase}
                    className={`px-4 py-2 rounded-lg font-semibold ${
                      phase === gameStep
                        ? 'bg-cyan-500 text-white'
                        : idx < ['predict', 'simulate', 'compare'].indexOf(gameStep)
                        ? 'bg-cyan-600/50 text-cyan-200'
                        : 'bg-slate-700/50 text-slate-400'
                    }`}
                    animate={phase === gameStep ? { scale: [1, 1.05, 1] } : {}}
                    transition={{ duration: 0.3 }}
                  >
                    {phase.charAt(0).toUpperCase() + phase.slice(1)}
                  </motion.div>
                ))}
              </div>
            )}

            {/* Main Game Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 flex-1">
              {/* Left Toolbar - Tools Panel (Steps 3+) */}
              {(currentStep >= 3) && (
                <motion.div 
                  className={`lg:col-span-2 relative ${currentStep === 4 || currentStep === 5 ? 'space-y-2' : 'space-y-4'}`}
                  initial={{ opacity: 0, x: -50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: currentStep === 3 ? 0.3 : 0, duration: 0.5 }}
                >
                  {/* Step 3: Animated highlight overlay for Tools Panel */}
                  {currentStep === 3 && (
                    <>
                      <motion.div
                        className="absolute -inset-3 rounded-2xl pointer-events-none z-10"
                        style={{
                          background: 'linear-gradient(135deg, rgba(34, 211, 238, 0.4), rgba(168, 85, 247, 0.3), rgba(34, 211, 238, 0.4))',
                          backgroundSize: '200% 200%',
                        }}
                        animate={{
                          backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                          boxShadow: [
                            '0 0 30px rgba(34, 211, 238, 0.6), 0 0 60px rgba(168, 85, 247, 0.4)',
                            '0 0 50px rgba(34, 211, 238, 0.9), 0 0 100px rgba(168, 85, 247, 0.6)',
                            '0 0 30px rgba(34, 211, 238, 0.6), 0 0 60px rgba(168, 85, 247, 0.4)',
                          ],
                          scale: [1, 1.03, 1],
                        }}
                        transition={{
                          duration: 3,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                      />
                      {/* Floating particles around Tools Panel */}
                      {[...Array(6)].map((_, i) => (
                        <motion.div
                          key={i}
                          className="absolute rounded-full pointer-events-none z-10"
                          style={{
                            width: '8px',
                            height: '8px',
                            background: 'radial-gradient(circle, #67e8f9, transparent)',
                            boxShadow: '0 0 15px #67e8f9',
                          }}
                          initial={{
                            x: '50%',
                            y: '50%',
                            opacity: 0,
                          }}
                          animate={{
                            x: `${50 + Math.cos((i * Math.PI * 2) / 6) * 80}%`,
                            y: `${50 + Math.sin((i * Math.PI * 2) / 6) * 80}%`,
                            opacity: [0, 1, 0.7, 0],
                            scale: [0, 1.5, 1, 0],
                          }}
                          transition={{
                            duration: 3,
                            repeat: Infinity,
                            delay: i * 0.2,
                            ease: 'easeInOut',
                          }}
                        />
                      ))}
                    </>
                  )}
                  
                  <Card 
                    className="backdrop-blur-md border-2 rounded-2xl p-5 relative z-0 overflow-hidden" 
                    style={{ 
                      background: currentStep === 3
                        ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.9), rgba(30, 41, 59, 0.8))'
                        : 'rgba(15, 23, 42, 0.5)',
                      borderColor: currentStep === 3 ? '#67e8f9' : '#22d3ee40', 
                      borderWidth: currentStep === 3 ? '3px' : '2px',
                      boxShadow: currentStep === 3 
                        ? '0 0 40px rgba(103, 232, 249, 0.7), 0 0 80px rgba(168, 85, 247, 0.4), inset 0 0 40px rgba(34, 211, 238, 0.1)' 
                        : '0 0 20px rgba(34,211,238,0.25)',
                      transition: 'all 0.3s ease',
                    }}
                  >
                    {/* Gradient overlay for Step 3 */}
                    {currentStep === 3 && (
                      <motion.div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background: 'linear-gradient(135deg, rgba(103, 232, 249, 0.1), rgba(168, 85, 247, 0.1))',
                          backgroundSize: '200% 200%',
                        }}
                        animate={{
                          backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                        }}
                        transition={{
                          duration: 4,
                          repeat: Infinity,
                          ease: 'linear',
                        }}
                      />
                    )}
                    <motion.h3 
                      className="text-white mb-4 flex items-center gap-3 relative z-10"
                      style={{
                        textShadow: currentStep === 3 ? '0 0 20px rgba(103, 232, 249, 0.8)' : 'none',
                      }}
                      animate={currentStep === 3 ? {
                        scale: [1, 1.05, 1],
                      } : {}}
                      transition={{
                        duration: 2,
                        repeat: currentStep === 3 ? Infinity : 0,
                      }}
                    >
                      <motion.div
                        className="relative"
                        animate={currentStep === 3 ? {
                          rotate: [0, 360],
                          scale: [1, 1.2, 1],
                        } : {}}
                        transition={{
                          duration: 3,
                          repeat: currentStep === 3 ? Infinity : 0,
                        }}
                        style={{
                          filter: 'drop-shadow(0 0 10px rgba(103, 232, 249, 0.8))',
                        }}
                      >
                        <Sparkles className="w-6 h-6 text-cyan-400" />
                      </motion.div>
                      <span 
                        className="text-xl font-bold"
                        style={{
                          background: currentStep === 3
                            ? 'linear-gradient(135deg, #67e8f9, #a78bfa)'
                            : 'linear-gradient(135deg, #67e8f9, #22d3ee)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                        }}
                      >
                        Tools
                      </span>
                    </motion.h3>
                    <div className="space-y-3">
                      <motion.div
                        animate={currentStep === 3 ? {
                          scale: [1, 1.05, 1],
                        } : {}}
                        transition={{
                          duration: 1.5,
                          repeat: currentStep === 3 ? Infinity : 0,
                        }}
                      >
                        <DraggableElement
                          id="toolbar-mirror"
                          type="mirror"
                          position={{ x: 0, y: 0 }}
                          angle={45}
                          isPlaced={false}
                      />
                    </motion.div>
                  </div>
                </Card>

                  {/* Angle Control - Show when mirror is placed and selected (Steps 5+) */}
                  {(currentStep >= 5 && mirrorPlaced && selectedMirrorId) && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9, y: 20 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      transition={{ delay: 0.3, type: 'spring', stiffness: 200 }}
                      className={`relative ${currentStep === 4 || currentStep === 5 ? '-mt-2' : ''}`}
                    >
                      {/* Animated highlight overlay for Angle Control (all steps) */}
                      {currentStep >= 3 && (
                        <>
                          <motion.div
                            className="absolute -inset-3 rounded-2xl pointer-events-none z-10"
                            style={{
                              background: 'linear-gradient(135deg, rgba(34, 211, 238, 0.5), rgba(168, 85, 247, 0.4), rgba(34, 211, 238, 0.5))',
                              backgroundSize: '200% 200%',
                            }}
                            animate={{
                              backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                              boxShadow: [
                                '0 0 40px rgba(34, 211, 238, 0.8), 0 0 80px rgba(168, 85, 247, 0.5)',
                                '0 0 60px rgba(34, 211, 238, 1), 0 0 120px rgba(168, 85, 247, 0.7)',
                                '0 0 40px rgba(34, 211, 238, 0.8), 0 0 80px rgba(168, 85, 247, 0.5)',
                              ],
                              scale: [1, 1.05, 1],
                            }}
                            transition={{
                              duration: 2.5,
                              repeat: Infinity,
                              ease: 'easeInOut',
                            }}
                          />
                          {/* Floating particles around Angle Control */}
                          {[...Array(8)].map((_, i) => (
                            <motion.div
                              key={i}
                              className="absolute rounded-full pointer-events-none z-10"
                              style={{
                                width: '6px',
                                height: '6px',
                                background: 'radial-gradient(circle, #22d3ee, transparent)',
                                boxShadow: '0 0 12px #22d3ee',
                              }}
                              initial={{
                                x: '50%',
                                y: '50%',
                                opacity: 0,
                              }}
                              animate={{
                                x: `${50 + Math.cos((i * Math.PI * 2) / 8) * 100}%`,
                                y: `${50 + Math.sin((i * Math.PI * 2) / 8) * 100}%`,
                                opacity: [0, 1, 0.8, 0],
                                scale: [0, 1.5, 1, 0],
                              }}
                              transition={{
                                duration: 3,
                                repeat: Infinity,
                                delay: i * 0.2,
                                ease: 'easeInOut',
                              }}
                            />
                          ))}
                        </>
                      )}
                      <Card 
                        className="bg-slate-900/90 backdrop-blur-sm border-2 relative z-0 p-2"
                        style={{ 
                          borderColor: '#22d3ee',
                          borderWidth: '3px',
                          boxShadow: '0 0 30px rgba(34, 211, 238, 0.8), 0 0 60px rgba(168, 85, 247, 0.4), inset 0 0 30px rgba(34, 211, 238, 0.1)',
                          transition: 'all 0.3s ease',
                          background: 'linear-gradient(135deg, rgba(15, 23, 42, 0.95), rgba(30, 41, 59, 0.9))',
                        }}
                      >
                        {/* Gradient overlay for all steps */}
                        <motion.div
                          className="absolute inset-0 pointer-events-none rounded-xl"
                          style={{
                            background: 'linear-gradient(135deg, rgba(34, 211, 238, 0.15), rgba(168, 85, 247, 0.1))',
                            backgroundSize: '200% 200%',
                          }}
                          animate={{
                            backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                          }}
                          transition={{
                            duration: 4,
                            repeat: Infinity,
                            ease: 'linear',
                          }}
                        />
                        <div className="relative z-10">
                          <motion.h4 
                            className="text-cyan-300 font-bold flex items-center gap-2 mb-1"
                            animate={{
                              scale: [1, 1.05, 1],
                            }}
                            transition={{
                              duration: 2,
                              repeat: Infinity,
                            }}
                            style={{
                              textShadow: '0 0 15px rgba(34, 211, 238, 0.8)',
                            }}
                          >
                            <motion.div
                              animate={{
                                rotate: [0, 360],
                              }}
                              transition={{
                                duration: 3,
                                repeat: Infinity,
                                ease: 'linear',
                              }}
                            >
                              <RotateCw className="w-5 h-5" />
                            </motion.div>
                            Angle Control (from Normal)
                            {currentStep === 5 && (
                              <motion.span
                                className="text-xs bg-cyan-500/20 px-2 py-1 rounded-full border border-cyan-400/50 ml-2"
                                animate={{
                                  opacity: [0.7, 1, 0.7],
                                }}
                                transition={{
                                  duration: 1.5,
                                  repeat: Infinity,
                                }}
                              >
                                Try it!
                              </motion.span>
                            )}
                          </motion.h4>
                          <div className="-mt-2">
                            <AngleMeter
                              angle={incidenceAngleDeg}
                              onChange={(newAngle) => {
                                setIncidenceAngleDeg(newAngle);
                                // Update beam immediately when rotating
                                if (currentStep === 5) {
                                  setBeamProgress(1); // Show full beam path
                                }
                                if (!isSoundMuted() && Math.random() > 0.7) {
                                  playMirrorClick();
                                }
                              }}
                              color="#22d3ee"
                              selectedElement={selectedMirrorId}
                              compact={true}
                            />
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  )}
                </motion.div>
              )}

              {/* Center Canvas Area */}
              <motion.div 
                className={currentStep >= 3 ? "lg:col-span-7" : "lg:col-span-12"}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: currentStep === 3 ? 0.6 : 0, duration: 0.5 }}
              >
                {/* Step 3: Animated highlight overlay for Canvas */}
                {currentStep === 3 && (
                  <>
                    <motion.div
                      className="absolute -inset-3 rounded-3xl pointer-events-none z-10"
                      style={{
                        background: 'linear-gradient(135deg, rgba(103, 232, 249, 0.4), rgba(168, 85, 247, 0.3), rgba(103, 232, 249, 0.4))',
                        backgroundSize: '200% 200%',
                      }}
                      animate={{
                        backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                        boxShadow: [
                          '0 0 40px rgba(103, 232, 249, 0.7), 0 0 80px rgba(168, 85, 247, 0.5)',
                          '0 0 60px rgba(103, 232, 249, 0.9), 0 0 120px rgba(168, 85, 247, 0.7)',
                          '0 0 40px rgba(103, 232, 249, 0.7), 0 0 80px rgba(168, 85, 247, 0.5)',
                        ],
                        scale: [1, 1.02, 1],
                      }}
                      transition={{
                        duration: 3,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: 0.3,
                      }}
                    />
                    {/* Floating particles around Canvas */}
                    {[...Array(10)].map((_, i) => (
                      <motion.div
                        key={i}
                        className="absolute rounded-full pointer-events-none z-10"
                        style={{
                          width: '10px',
                          height: '10px',
                          background: i % 2 === 0 
                            ? 'radial-gradient(circle, #67e8f9, transparent)'
                            : 'radial-gradient(circle, #a78bfa, transparent)',
                          boxShadow: i % 2 === 0 
                            ? '0 0 20px #67e8f9' 
                            : '0 0 20px #a78bfa',
                        }}
                        initial={{
                          x: '50%',
                          y: '50%',
                          opacity: 0,
                        }}
                        animate={{
                          x: `${50 + Math.cos((i * Math.PI * 2) / 10) * 120}%`,
                          y: `${50 + Math.sin((i * Math.PI * 2) / 10) * 120}%`,
                          opacity: [0, 1, 0.8, 0],
                          scale: [0, 1.8, 1.2, 0],
                        }}
                        transition={{
                          duration: 4,
                          repeat: Infinity,
                          delay: i * 0.15,
                          ease: 'easeInOut',
                        }}
                      />
                    ))}
                  </>
                )}

                <CanvasDropZone
                  currentStep={currentStep}
                  mirrorPlaced={mirrorPlaced}
                  onMirrorDropped={() => {
                    if (currentStep === 4 && !mirrorPlaced) {
                      setMirrorPosition(MIRROR_DROP_ZONE);
                      setMirrorPlaced(true);
                      if (!isSoundMuted()) {
                        playClick();
                        playPop();
                        playMirrorClick();
                      }
                      setTimeout(() => {
                        animateBeamProgress(1500);
                        setTimeout(() => {
                          setMirrorGlow(true);
                          setTimeout(() => {
                            setMirrorGlow(false);
                            setCanProceed(true);
                          }, 1200);
                        }, 300);
                      }, 200);
                    }
                  }}
                >
                {/* Message Banner Above Grid - Shows when mirror is placed (matches game styling) */}
                {currentStep === 5 && mirrorPlaced && (
                  <motion.div
                    initial={{ opacity: 0, y: -20, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ delay: 0.3, type: 'spring', stiffness: 300, damping: 20 }}
                    className="absolute -top-14 left-1/2 -translate-x-1/2 z-50 pointer-events-none w-full max-w-2xl px-4"
                  >
                    <div className="bg-gradient-to-r from-cyan-900/98 via-blue-900/98 to-purple-900/98 backdrop-blur-md border-[3px] border-cyan-400 rounded-xl px-6 py-4 shadow-[0_0_40px_rgba(34,211,238,0.8),0_0_80px_rgba(34,211,238,0.4)]">
                      <p className="text-white text-base md:text-lg font-bold text-center leading-relaxed" style={{
                        textShadow: '0 2px 8px rgba(0,0,0,0.8), 0 0 20px rgba(34,211,238,0.6)',
                        letterSpacing: '0.02em',
                      }}>
                        ✨ <span className="text-cyan-300" style={{ textShadow: '0 2px 8px rgba(0,0,0,0.8), 0 0 20px rgba(34,211,238,0.8)' }}>Great! Mirror placed!</span> Now rotate it using the Angle Control to aim the beam at the Crystal Bat! ✨
                      </p>
                    </div>
                  </motion.div>
                )}
                
                <div
                  ref={canvasRef}
                  className={`relative rounded-3xl border backdrop-blur-xl overflow-hidden ${currentStep === 4 || currentStep === 5 ? 'p-3 md:p-4' : 'p-6'}`}
                  style={{
                    width: '100%',
                    height: currentStep === 4 || currentStep === 5 ? CANVAS_HEIGHT - 40 : CANVAS_HEIGHT,
                    backgroundColor: 'rgba(15, 23, 42, 0.4)',
                    backgroundImage: currentStep === 3
                      ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.6), rgba(30, 41, 59, 0.5), rgba(15, 23, 42, 0.6))'
                      : currentStep === 4
                      ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.7), rgba(30, 41, 59, 0.6), rgba(15, 23, 42, 0.7))'
                      : currentStep === 5
                      ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.65), rgba(30, 41, 59, 0.55), rgba(15, 23, 42, 0.65))'
                      : currentStep === 6
                      ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.7), rgba(30, 41, 59, 0.6), rgba(15, 23, 42, 0.7))'
                      : undefined,
                    backgroundSize: (currentStep === 3 || currentStep === 4 || currentStep === 5 || currentStep === 6) ? '200% 200%' : undefined,
                    borderColor: currentStep === 3 ? 'rgba(103, 232, 249, 0.9)' : currentStep === 4 ? 'rgba(34, 211, 238, 0.6)' : currentStep === 5 ? 'rgba(34, 211, 238, 0.7)' : currentStep === 6 ? 'rgba(34, 211, 238, 0.8)' : 'rgba(34, 211, 238, 0.3)',
                    borderWidth: (currentStep === 3 || currentStep === 4 || currentStep === 5 || currentStep === 6) ? '3px' : '1px',
                    boxShadow: currentStep === 3
                      ? '0 0 60px rgba(103, 232, 249, 0.7), 0 0 120px rgba(168, 85, 247, 0.5), inset 0 0 80px rgba(34, 211, 238, 0.15)'
                      : currentStep === 4
                      ? '0 0 50px rgba(34, 211, 238, 0.6), 0 0 100px rgba(168, 85, 247, 0.4), inset 0 0 60px rgba(34, 211, 238, 0.1)'
                      : currentStep === 5
                      ? '0 0 45px rgba(34, 211, 238, 0.7), 0 0 90px rgba(168, 85, 247, 0.5), inset 0 0 50px rgba(34, 211, 238, 0.12)'
                      : currentStep === 6
                      ? '0 0 55px rgba(34, 211, 238, 0.8), 0 0 110px rgba(168, 85, 247, 0.6), inset 0 0 70px rgba(34, 211, 238, 0.15)'
                      : '0 0 40px rgba(56,189,248,0.35)',
                    transition: 'all 0.3s ease',
                  }}
                  onMouseUp={() => setIsDragging(false)}
                  onMouseLeave={() => setIsDragging(false)}
                >
                  {/* Animated gradient overlay for Steps 3, 4, 5 & 6 */}
                  {(currentStep === 3 || currentStep === 4 || currentStep === 5 || currentStep === 6) && (
                    <motion.div
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: 'linear-gradient(135deg, rgba(103, 232, 249, 0.15), rgba(168, 85, 247, 0.1), rgba(103, 232, 249, 0.15))',
                        backgroundSize: '200% 200%',
                      }}
                      animate={{
                        backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                      }}
                      transition={{
                        duration: 5,
                        repeat: Infinity,
                        ease: 'linear',
                      }}
                    />
                  )}
                  <BeamScene
                    step={currentStep}
                    beamProgress={beamProgress}
                    mirrorPosition={mirrorPosition}
                    incidenceAngleDeg={incidenceAngleDeg}
                    mirrorPlaced={mirrorPlaced}
                    showGhostPath={showGhostPath}
                    showAngles={showAngles}
                    showBat={showBat}
                    batHit={batHit}
                    onBeamEnd={handleBeamEnd}
                    beamShake={false}
                    mirrorGlow={mirrorGlow}
                    showGameStep={gameStep}
                  />


                  {/* Drag trail (Steps 4 & 5) */}
                  {currentStep === 4 && dragTrail.length > 0 && (
                    <svg className="absolute inset-0 pointer-events-none">
                      {dragTrail.map((point, idx) => (
                        <motion.circle
                          key={idx}
                          cx={point.x}
                          cy={point.y}
                          r="8"
                          fill="#00FFFF"
                          opacity={0.3}
                          initial={{ scale: 1 }}
                          animate={{ scale: 0, opacity: 0 }}
                          transition={{ duration: 0.5 }}
                        />
                      ))}
                    </svg>
                  )}


                  {/* Mirror drag element (Steps 4 & 5) */}
                  {currentStep === 4 && !mirrorPlaced && (
                    <motion.div
                      className="absolute cursor-grab active:cursor-grabbing"
                      style={{
                        left: mirrorPosition.x - 60,
                        top: mirrorPosition.y - 6,
                        width: 120,
                        height: 12,
                        transform: `rotate(${incidenceAngleDeg}deg)`,
                      }}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                        if (!isSoundMuted()) playClick();
                      }}
                      animate={!isDragging ? {
                        y: [0, -5, 0],
                      } : {}}
                      transition={{
                        duration: 1,
                        repeat: Infinity,
                      }}
                    >
                      <div className="w-full h-full bg-gradient-to-r from-transparent via-cyan-400 to-transparent rounded-full shadow-[0_0_20px_#00FFFF]" />
                    </motion.div>
                  )}

                  {/* Placed Mirror (Steps 4+) - Make it selectable */}
                  {currentStep >= 4 && mirrorPlaced && (
                    <div
                      className="absolute cursor-pointer z-10"
                      style={{
                        left: MIRROR_DROP_ZONE.x - 60,
                        top: MIRROR_DROP_ZONE.y - 6,
                        width: 120,
                        height: 12,
                        transform: `rotate(${incidenceAngleDeg}deg)`,
                      }}
                      onClick={() => {
                        setSelectedMirrorId('tutorial-mirror');
                        if (!isSoundMuted()) playClick();
                      }}
                    >
                      <div className={`w-full h-full bg-gradient-to-r from-transparent via-cyan-400 to-transparent rounded-full shadow-[0_0_20px_#00FFFF] transition-all ${selectedMirrorId === 'tutorial-mirror' ? 'ring-2 ring-cyan-400 ring-offset-2' : ''}`} />
                    </div>
                  )}

                  {/* Launch Beam Button (Step 9) */}
                  {currentStep === 8 && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 }}
                      className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20"
                    >
                      <Button
                        onClick={() => {
                          animateBeamProgress(1500);
                          if (!isSoundMuted()) playClick();
                          setTimeout(() => setCanProceed(true), 2000);
                        }}
                        className="bg-gradient-to-r from-green-500 to-teal-500 text-white border-2 border-green-400 shadow-[0_0_25px_rgba(16,185,129,0.5)] text-lg px-8 py-4 font-bold"
                      >
                        Launch Beam
                      </Button>
                    </motion.div>
                  )}

                  {/* Clear All Button (Step 9) */}
                  {currentStep === 9 && (
                    <motion.div
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 }}
                      className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 relative"
                    >
                      {/* Step 9: Highlight overlay for Clear All button */}
                      <motion.div
                        className="absolute -inset-4 rounded-xl pointer-events-none z-0"
                        style={{
                          background: 'linear-gradient(135deg, rgba(239, 68, 68, 0.4), rgba(220, 38, 38, 0.3), rgba(239, 68, 68, 0.4))',
                          backgroundSize: '200% 200%',
                        }}
                        animate={{
                          backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                          boxShadow: [
                            '0 0 30px rgba(239, 68, 68, 0.6), 0 0 60px rgba(220, 38, 38, 0.4)',
                            '0 0 50px rgba(239, 68, 68, 0.9), 0 0 100px rgba(220, 38, 38, 0.6)',
                            '0 0 30px rgba(239, 68, 68, 0.6), 0 0 60px rgba(220, 38, 38, 0.4)',
                          ],
                          scale: [1, 1.05, 1],
                        }}
                        transition={{
                          duration: 2.5,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                      />
                      {/* Floating particles around Clear All button */}
                      {[...Array(4)].map((_, i) => (
                        <motion.div
                          key={i}
                          className="absolute rounded-full pointer-events-none z-0"
                          style={{
                            width: '5px',
                            height: '5px',
                            background: 'radial-gradient(circle, #ef4444, transparent)',
                            boxShadow: '0 0 10px #ef4444',
                          }}
                          initial={{
                            x: '50%',
                            y: '50%',
                            opacity: 0,
                          }}
                          animate={{
                            x: `${50 + Math.cos((i * Math.PI * 2) / 4) * 80}%`,
                            y: `${50 + Math.sin((i * Math.PI * 2) / 4) * 80}%`,
                            opacity: [0, 1, 0.8, 0],
                            scale: [0, 1.5, 1, 0],
                          }}
                          transition={{
                            duration: 3,
                            repeat: Infinity,
                            delay: i * 0.25,
                            ease: 'easeInOut',
                          }}
                        />
                      ))}
                      {/* Pulsing arrow pointing down to Clear All button */}
                      <motion.div
                        className="absolute -top-12 left-1/2 -translate-x-1/2 pointer-events-none z-10"
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.8 }}
                      >
                        <motion.div
                          animate={{
                            y: [-5, 0, -5],
                            opacity: [0.6, 1, 0.6],
                          }}
                          transition={{
                            duration: 1.5,
                            repeat: Infinity,
                          }}
                          className="text-red-400 text-3xl font-bold"
                          style={{
                            filter: 'drop-shadow(0 0 12px #ef4444)',
                          }}
                        >
                          ↓
                        </motion.div>
                      </motion.div>
                      <Button
                        onClick={() => {
                          setMirrorPlaced(false);
                          setSelectedMirrorId(null);
                          setBeamProgress(0);
                          if (!isSoundMuted()) playClick();
                          setTimeout(() => setCanProceed(true), 500);
                        }}
                        variant="outline"
                        className="bg-slate-800/80 border-red-500/70 text-red-300 hover:bg-red-900/40 relative z-10 shadow-[0_0_20px_rgba(239,68,68,0.5)]"
                      >
                        <RotateCcw className="mr-2 h-4 w-4" />
                        Clear All
                      </Button>
                    </motion.div>
                  )}
                </div>
                </CanvasDropZone>
              </motion.div>

              {/* Right Sidebar (Steps 3+) */}
              {(currentStep >= 3) && (
                <motion.div 
                  className="lg:col-span-3 space-y-4 relative"
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: currentStep === 3 ? 0.9 : 0, duration: 0.5 }}
                >
                  {/* Step 3: Animated highlight overlay for Sidebar */}
                  {currentStep === 3 && (
                    <>
                      <motion.div
                        className="absolute -inset-3 rounded-2xl pointer-events-none z-10"
                        style={{
                          background: 'linear-gradient(135deg, rgba(103, 232, 249, 0.4), rgba(168, 85, 247, 0.3), rgba(103, 232, 249, 0.4))',
                          backgroundSize: '200% 200%',
                        }}
                        animate={{
                          backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                          boxShadow: [
                            '0 0 30px rgba(103, 232, 249, 0.6), 0 0 60px rgba(168, 85, 247, 0.4)',
                            '0 0 50px rgba(103, 232, 249, 0.9), 0 0 100px rgba(168, 85, 247, 0.6)',
                            '0 0 30px rgba(103, 232, 249, 0.6), 0 0 60px rgba(168, 85, 247, 0.4)',
                          ],
                          scale: [1, 1.03, 1],
                        }}
                        transition={{
                          duration: 3,
                          repeat: Infinity,
                          ease: 'easeInOut',
                          delay: 0.6,
                        }}
                      />
                      {/* Floating particles around Sidebar */}
                      {[...Array(6)].map((_, i) => (
                        <motion.div
                          key={i}
                          className="absolute rounded-full pointer-events-none z-10"
                          style={{
                            width: '8px',
                            height: '8px',
                            background: 'radial-gradient(circle, #a78bfa, transparent)',
                            boxShadow: '0 0 15px #a78bfa',
                          }}
                          initial={{
                            x: '50%',
                            y: '50%',
                            opacity: 0,
                          }}
                          animate={{
                            x: `${50 + Math.cos((i * Math.PI * 2) / 6) * 80}%`,
                            y: `${50 + Math.sin((i * Math.PI * 2) / 6) * 80}%`,
                            opacity: [0, 1, 0.7, 0],
                            scale: [0, 1.5, 1, 0],
                          }}
                          transition={{
                            duration: 3,
                            repeat: Infinity,
                            delay: 0.6 + i * 0.2,
                            ease: 'easeInOut',
                          }}
                        />
                      ))}
                    </>
                  )}

                  {/* Step 9: Arrows pointing to Timer and Learning Focus - positioned completely outside sidebar */}
                  {currentStep === 9 && (
                    <>
                      {/* Arrow pointing to Timer */}
                      <motion.div
                        className="absolute pointer-events-none z-30"
                        style={{
                          left: '-80px',
                          top: '60px',
                        }}
                        initial={{ opacity: 0, x: -30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.5 }}
                      >
                        <motion.div
                          animate={{
                            x: [-10, 0, -10],
                            opacity: [0.6, 1, 0.6],
                          }}
                          transition={{
                            duration: 1.5,
                            repeat: Infinity,
                          }}
                          className="text-cyan-400 text-5xl font-bold"
                          style={{
                            filter: 'drop-shadow(0 0 20px #22d3ee)',
                          }}
                        >
                          →
                        </motion.div>
                      </motion.div>
                      {/* Arrow pointing to Learning Focus */}
                      <motion.div
                        className="absolute pointer-events-none z-30"
                        style={{
                          left: '-80px',
                          top: '220px',
                        }}
                        initial={{ opacity: 0, x: -30 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.7 }}
                      >
                        <motion.div
                          animate={{
                            x: [-10, 0, -10],
                            opacity: [0.6, 1, 0.6],
                          }}
                          transition={{
                            duration: 1.5,
                            repeat: Infinity,
                            delay: 0.2,
                          }}
                          className="text-purple-400 text-5xl font-bold"
                          style={{
                            filter: 'drop-shadow(0 0 20px #a78bfa)',
                          }}
                        >
                          →
                        </motion.div>
                      </motion.div>
                    </>
                  )}

                  {/* Timer Card */}
                  <motion.div
                    className="relative"
                    animate={(currentStep === 3 || currentStep === 9) ? {
                      scale: [1, 1.02, 1],
                    } : {}}
                    transition={{
                      duration: 2,
                      repeat: (currentStep === 3 || currentStep === 9) ? Infinity : 0,
                      delay: 0.3,
                    }}
                  >
                    {/* Step 9: Animated highlight overlay for Timer */}
                    {currentStep === 9 && (
                      <>
                        <motion.div
                          className="absolute -inset-3 rounded-2xl pointer-events-none z-10"
                          style={{
                            background: 'linear-gradient(135deg, rgba(34, 211, 238, 0.5), rgba(168, 85, 247, 0.4), rgba(34, 211, 238, 0.5))',
                            backgroundSize: '200% 200%',
                          }}
                          animate={{
                            backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                            boxShadow: [
                              '0 0 40px rgba(34, 211, 238, 0.8), 0 0 80px rgba(168, 85, 247, 0.5)',
                              '0 0 60px rgba(34, 211, 238, 1), 0 0 120px rgba(168, 85, 247, 0.7)',
                              '0 0 40px rgba(34, 211, 238, 0.8), 0 0 80px rgba(168, 85, 247, 0.5)',
                            ],
                            scale: [1, 1.05, 1],
                          }}
                          transition={{
                            duration: 2.5,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          }}
                        />
                        {/* Floating particles around Timer */}
                        {[...Array(6)].map((_, i) => (
                          <motion.div
                            key={i}
                            className="absolute rounded-full pointer-events-none z-10"
                            style={{
                              width: '6px',
                              height: '6px',
                              background: 'radial-gradient(circle, #22d3ee, transparent)',
                              boxShadow: '0 0 12px #22d3ee',
                            }}
                            initial={{
                              x: '50%',
                              y: '50%',
                              opacity: 0,
                            }}
                            animate={{
                              x: `${50 + Math.cos((i * Math.PI * 2) / 6) * 100}%`,
                              y: `${50 + Math.sin((i * Math.PI * 2) / 6) * 100}%`,
                              opacity: [0, 1, 0.8, 0],
                              scale: [0, 1.5, 1, 0],
                            }}
                            transition={{
                              duration: 3,
                              repeat: Infinity,
                              delay: i * 0.2,
                              ease: 'easeInOut',
                            }}
                          />
                        ))}
                      </>
                    )}
                    <motion.div
                      animate={(currentStep === 3 || currentStep === 9) ? {
                        backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                      } : {}}
                      transition={{
                        backgroundPosition: {
                          duration: 5,
                          repeat: Infinity,
                          ease: 'linear',
                        },
                      }}
                    >
                      <Card 
                        className="backdrop-blur-md border-2 p-6 overflow-hidden relative z-0 rounded-xl" 
                        style={{ 
                          background: (currentStep === 3 || currentStep === 9)
                            ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.98), rgba(30, 41, 59, 0.92), rgba(15, 23, 42, 0.98))'
                            : 'linear-gradient(135deg, rgba(15, 23, 42, 0.9), rgba(30, 41, 59, 0.85))',
                          backgroundSize: '200% 200%',
                          borderColor: (currentStep === 3 || currentStep === 9) ? '#22d3ee' : '#22d3ee50',
                          borderWidth: (currentStep === 3 || currentStep === 9) ? '3px' : '2px',
                          boxShadow: (currentStep === 3 || currentStep === 9)
                            ? '0 0 50px rgba(34, 211, 238, 0.9), 0 0 100px rgba(168, 85, 247, 0.6), 0 8px 32px rgba(0, 0, 0, 0.4), inset 0 0 50px rgba(34, 211, 238, 0.2)'
                            : '0 0 20px rgba(34, 211, 238, 0.3), 0 4px 16px rgba(0, 0, 0, 0.3)',
                          transition: 'all 0.3s ease',
                        }}
                      >
                      {/* Gradient overlay for Steps 3 & 9 */}
                      {(currentStep === 3 || currentStep === 9) && (
                        <motion.div
                          className="absolute inset-0 pointer-events-none"
                          style={{
                            background: 'linear-gradient(135deg, rgba(34, 211, 238, 0.15), rgba(168, 85, 247, 0.1))',
                            backgroundSize: '200% 200%',
                          }}
                          animate={{
                            backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                          }}
                          transition={{
                            duration: 4,
                            repeat: Infinity,
                            ease: 'linear',
                          }}
                        />
                      )}
                      <div className="flex items-center justify-between mb-3 relative z-10">
                        <div className="flex items-center gap-3">
                          <motion.div
                            className="p-2 rounded-lg bg-cyan-500/10 border border-cyan-400/30"
                            animate={(currentStep === 3 || currentStep === 9) ? {
                              rotate: [0, 360],
                              scale: [1, 1.15, 1],
                              boxShadow: [
                                '0 0 15px rgba(34, 211, 238, 0.5)',
                                '0 0 25px rgba(34, 211, 238, 0.8)',
                                '0 0 15px rgba(34, 211, 238, 0.5)',
                              ],
                            } : {}}
                            transition={{
                              duration: 2,
                              repeat: (currentStep === 3 || currentStep === 9) ? Infinity : 0,
                            }}
                          >
                            <Clock className="w-6 h-6 text-cyan-400" />
                          </motion.div>
                          <motion.span 
                            className="text-cyan-200 font-bold text-lg"
                            animate={currentStep === 9 ? {
                              textShadow: [
                                '0 0 10px rgba(34, 211, 238, 0.8)',
                                '0 0 20px rgba(34, 211, 238, 1)',
                                '0 0 10px rgba(34, 211, 238, 0.8)',
                              ],
                            } : {}}
                            transition={{
                              duration: 2,
                              repeat: currentStep === 9 ? Infinity : 0,
                            }}
                          >
                            Timer
                          </motion.span>
                        </div>
                        <motion.div
                          className="px-4 py-2 rounded-lg bg-cyan-500/10 border border-cyan-400/40"
                          animate={(currentStep === 3 || currentStep === 9) ? {
                            scale: [1, 1.1, 1],
                            boxShadow: currentStep === 9 ? [
                              '0 0 15px rgba(34, 211, 238, 0.6), inset 0 0 10px rgba(34, 211, 238, 0.2)',
                              '0 0 25px rgba(34, 211, 238, 0.9), inset 0 0 15px rgba(34, 211, 238, 0.3)',
                              '0 0 15px rgba(34, 211, 238, 0.6), inset 0 0 10px rgba(34, 211, 238, 0.2)',
                            ] : [],
                          } : {}}
                          transition={{
                            duration: 1.5,
                            repeat: (currentStep === 3 || currentStep === 9) ? Infinity : 0,
                          }}
                        >
                          <motion.span 
                            className="text-cyan-300 text-2xl font-extrabold"
                            animate={(currentStep === 3 || currentStep === 9) ? {
                              scale: [1, 1.1, 1],
                              textShadow: currentStep === 9 ? [
                                '0 0 10px rgba(34, 211, 238, 0.8)',
                                '0 0 20px rgba(34, 211, 238, 1)',
                                '0 0 10px rgba(34, 211, 238, 0.8)',
                              ] : [],
                            } : {}}
                            transition={{
                              duration: 1.5,
                              repeat: (currentStep === 3 || currentStep === 9) ? Infinity : 0,
                            }}
                          >
                            1:00
                          </motion.span>
                        </motion.div>
                      </div>
                      <div className="h-3 bg-slate-800/60 rounded-full overflow-hidden relative z-10 border border-slate-700/50">
                        <motion.div 
                          className="h-full bg-gradient-to-r from-cyan-500 via-cyan-400 to-cyan-500 rounded-full" 
                          style={{ width: '100%' }}
                          animate={(currentStep === 3 || currentStep === 9) ? {
                            opacity: [0.8, 1, 0.8],
                            boxShadow: currentStep === 9 ? [
                              '0 0 15px rgba(34, 211, 238, 0.8), inset 0 0 10px rgba(34, 211, 238, 0.3)',
                              '0 0 25px rgba(34, 211, 238, 1), inset 0 0 15px rgba(34, 211, 238, 0.5)',
                              '0 0 15px rgba(34, 211, 238, 0.8), inset 0 0 10px rgba(34, 211, 238, 0.3)',
                            ] : [],
                          } : {}}
                          transition={{
                            duration: 1.5,
                            repeat: (currentStep === 3 || currentStep === 9) ? Infinity : 0,
                          }}
                        />
                      </div>
                      <motion.p 
                        className="text-slate-300 text-sm mt-3 font-medium relative z-10"
                        animate={currentStep === 9 ? {
                          opacity: [0.7, 1, 0.7],
                        } : {}}
                        transition={{
                          duration: 2,
                          repeat: currentStep === 9 ? Infinity : 0,
                        }}
                      >
                        Time remaining
                      </motion.p>
                      </Card>
                    </motion.div>
                  </motion.div>

                  {/* Learning Focus Card */}
                  <motion.div
                    className="relative"
                    animate={(currentStep === 3 || currentStep === 9) ? {
                      scale: [1, 1.02, 1],
                    } : {}}
                    transition={{
                      duration: 2,
                      repeat: (currentStep === 3 || currentStep === 9) ? Infinity : 0,
                      delay: 0.5,
                    }}
                  >
                    {/* Step 9: Animated highlight overlay for Learning Focus */}
                    {currentStep === 9 && (
                      <>
                        <motion.div
                          className="absolute -inset-3 rounded-2xl pointer-events-none z-10"
                          style={{
                            background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.5), rgba(34, 211, 238, 0.4), rgba(168, 85, 247, 0.5))',
                            backgroundSize: '200% 200%',
                          }}
                          animate={{
                            backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                            boxShadow: [
                              '0 0 40px rgba(168, 85, 247, 0.8), 0 0 80px rgba(34, 211, 238, 0.5)',
                              '0 0 60px rgba(168, 85, 247, 1), 0 0 120px rgba(34, 211, 238, 0.7)',
                              '0 0 40px rgba(168, 85, 247, 0.8), 0 0 80px rgba(34, 211, 238, 0.5)',
                            ],
                            scale: [1, 1.05, 1],
                          }}
                          transition={{
                            duration: 2.5,
                            repeat: Infinity,
                            ease: 'easeInOut',
                            delay: 0.3,
                          }}
                        />
                        {/* Floating particles around Learning Focus */}
                        {[...Array(6)].map((_, i) => (
                          <motion.div
                            key={i}
                            className="absolute rounded-full pointer-events-none z-10"
                            style={{
                              width: '6px',
                              height: '6px',
                              background: 'radial-gradient(circle, #a78bfa, transparent)',
                              boxShadow: '0 0 12px #a78bfa',
                            }}
                            initial={{
                              x: '50%',
                              y: '50%',
                              opacity: 0,
                            }}
                            animate={{
                              x: `${50 + Math.cos((i * Math.PI * 2) / 6) * 100}%`,
                              y: `${50 + Math.sin((i * Math.PI * 2) / 6) * 100}%`,
                              opacity: [0, 1, 0.8, 0],
                              scale: [0, 1.5, 1, 0],
                            }}
                            transition={{
                              duration: 3,
                              repeat: Infinity,
                              delay: 0.5 + i * 0.2,
                              ease: 'easeInOut',
                            }}
                          />
                        ))}
                      </>
                    )}
                    <motion.div
                      animate={(currentStep === 3 || currentStep === 9) ? {
                        backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                      } : {}}
                      transition={{
                        backgroundPosition: {
                          duration: 5,
                          repeat: Infinity,
                          ease: 'linear',
                        },
                      }}
                    >
                      <Card 
                        className="backdrop-blur-md border-2 p-6 overflow-hidden relative z-0 rounded-xl" 
                        style={{ 
                          background: (currentStep === 3 || currentStep === 9)
                            ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.98), rgba(30, 41, 59, 0.92), rgba(15, 23, 42, 0.98))'
                            : 'linear-gradient(135deg, rgba(15, 23, 42, 0.9), rgba(30, 41, 59, 0.85))',
                          backgroundSize: '200% 200%',
                          borderColor: (currentStep === 3 || currentStep === 9) ? '#a78bfa' : '#22d3ee50',
                          borderWidth: (currentStep === 3 || currentStep === 9) ? '3px' : '2px',
                          boxShadow: (currentStep === 3 || currentStep === 9)
                            ? '0 0 50px rgba(168, 85, 247, 0.9), 0 0 100px rgba(34, 211, 238, 0.6), 0 8px 32px rgba(0, 0, 0, 0.4), inset 0 0 50px rgba(168, 85, 247, 0.2)'
                            : '0 0 20px rgba(34, 211, 238, 0.3), 0 4px 16px rgba(0, 0, 0, 0.3)',
                          transition: 'all 0.3s ease',
                        }}
                      >
                      {/* Gradient overlay for Steps 3 & 9 */}
                      {(currentStep === 3 || currentStep === 9) && (
                        <motion.div
                          className="absolute inset-0 pointer-events-none"
                          style={{
                            background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.15), rgba(34, 211, 238, 0.1))',
                            backgroundSize: '200% 200%',
                          }}
                          animate={{
                            backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                          }}
                          transition={{
                            duration: 4,
                            repeat: Infinity,
                            ease: 'linear',
                          }}
                        />
                      )}
                      <motion.h4 
                        className="text-cyan-200 font-bold text-lg mb-3 flex items-center gap-3 relative z-10"
                        animate={currentStep === 9 ? {
                          textShadow: [
                            '0 0 10px rgba(168, 85, 247, 0.8)',
                            '0 0 20px rgba(168, 85, 247, 1)',
                            '0 0 10px rgba(168, 85, 247, 0.8)',
                          ],
                        } : {}}
                        transition={{
                          duration: 2,
                          repeat: currentStep === 9 ? Infinity : 0,
                        }}
                      >
                        <motion.div
                          className="p-2 rounded-lg bg-purple-500/10 border border-purple-400/30"
                          animate={(currentStep === 3 || currentStep === 9) ? {
                            scale: [1, 1.2, 1],
                            rotate: [0, 10, -10, 0],
                            boxShadow: [
                              '0 0 15px rgba(168, 85, 247, 0.5)',
                              '0 0 25px rgba(168, 85, 247, 0.8)',
                              '0 0 15px rgba(168, 85, 247, 0.5)',
                            ],
                          } : {}}
                          transition={{
                            duration: 1.5,
                            repeat: (currentStep === 3 || currentStep === 9) ? Infinity : 0,
                          }}
                        >
                          <Target className="w-5 h-5 text-purple-400" />
                        </motion.div>
                        Learning Focus
                        {currentStep === 9 && (
                          <motion.span
                            className="text-xs bg-gradient-to-r from-purple-500/30 to-cyan-500/30 px-3 py-1 rounded-full border-2 border-purple-400/60 ml-2 font-bold"
                            animate={{
                              opacity: [0.8, 1, 0.8],
                              scale: [1, 1.05, 1],
                              boxShadow: [
                                '0 0 10px rgba(168, 85, 247, 0.5)',
                                '0 0 20px rgba(168, 85, 247, 0.8)',
                                '0 0 10px rgba(168, 85, 247, 0.5)',
                              ],
                            }}
                            transition={{
                              duration: 1.5,
                              repeat: Infinity,
                            }}
                          >
                            Key Rule!
                          </motion.span>
                        )}
                      </motion.h4>
                      <motion.div
                        className="p-4 rounded-lg bg-gradient-to-br from-purple-500/10 via-cyan-500/10 to-purple-500/10 border-2 border-purple-400/30 relative z-10 mb-3"
                        animate={(currentStep === 3 || currentStep === 9) ? {
                          borderColor: currentStep === 9 ? [
                            'rgba(168, 85, 247, 0.4)',
                            'rgba(34, 211, 238, 0.6)',
                            'rgba(168, 85, 247, 0.4)',
                          ] : undefined,
                          boxShadow: currentStep === 9 ? [
                            '0 0 15px rgba(168, 85, 247, 0.4), inset 0 0 20px rgba(168, 85, 247, 0.1)',
                            '0 0 25px rgba(168, 85, 247, 0.6), inset 0 0 30px rgba(168, 85, 247, 0.15)',
                            '0 0 15px rgba(168, 85, 247, 0.4), inset 0 0 20px rgba(168, 85, 247, 0.1)',
                          ] : [],
                        } : {}}
                        transition={{
                          duration: 2,
                          repeat: (currentStep === 3 || currentStep === 9) ? Infinity : 0,
                        }}
                      >
                        <motion.p 
                          className="text-slate-100 text-base font-bold relative z-10"
                          animate={(currentStep === 3 || currentStep === 9) ? {
                            opacity: [0.9, 1, 0.9],
                            textShadow: currentStep === 9 ? [
                              '0 0 10px rgba(168, 85, 247, 0.6), 0 0 5px rgba(34, 211, 238, 0.4)',
                              '0 0 18px rgba(168, 85, 247, 0.9), 0 0 10px rgba(34, 211, 238, 0.6)',
                              '0 0 10px rgba(168, 85, 247, 0.6), 0 0 5px rgba(34, 211, 238, 0.4)',
                            ] : [],
                          } : {}}
                          transition={{
                            duration: 1.5,
                            repeat: (currentStep === 3 || currentStep === 9) ? Infinity : 0,
                          }}
                        >
                          <span className="text-purple-300 font-extrabold">Angle of incidence</span> = <span className="text-cyan-300 font-extrabold">Angle of reflection</span>
                        </motion.p>
                      </motion.div>
                      <motion.p 
                        className="text-slate-300 text-sm mt-2 font-medium relative z-10"
                        animate={currentStep === 9 ? {
                          opacity: [0.7, 1, 0.7],
                        } : {}}
                        transition={{
                          duration: 2,
                          repeat: currentStep === 9 ? Infinity : 0,
                        }}
                      >
                        Suggested: 1 elements
                      </motion.p>
                      </Card>
                    </motion.div>
                  </motion.div>

                </motion.div>
              )}
            </div>

            {/* Navigation buttons */}
            <div className="flex items-center justify-center gap-4 mt-4 md:mt-6">
              {onSkip && (
                <Button
                  onClick={onSkip}
                  variant="outline"
                  className="bg-slate-800/50 border-slate-500/50 text-slate-300 hover:bg-slate-700/50"
                >
                  <X className="mr-2 h-4 w-4" />
                  Skip
                </Button>
              )}
              {currentStep > 1 && (
                <Button
                  onClick={prevStep}
                  variant="outline"
                  className="bg-slate-800/50 border-cyan-500/50 text-cyan-300 hover:bg-cyan-900/30"
                >
                  Previous
                </Button>
              )}
              {currentStep < 11 ? (
                <Button
                  onClick={nextStep}
                  disabled={!canProceed}
                  variant="outline"
                  className="bg-slate-800/50 border-cyan-500/50 text-cyan-300 hover:bg-cyan-900/30 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </Button>
              ) : (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                  className="flex justify-center"
                >
                  <motion.button
                    onClick={() => {
                      if (!isSoundMuted()) {
                        playClick();
                        playChime(800, 200);
                      }
                      onComplete();
                    }}
                    className="relative bg-gradient-to-r from-purple-600 via-pink-500 via-rose-500 to-orange-500 text-white border-4 border-white/90 shadow-[0_0_50px_rgba(147,51,234,0.9),0_0_100px_rgba(236,72,153,0.7),0_0_150px_rgba(251,146,60,0.5)] text-3xl px-16 py-10 font-extrabold rounded-3xl overflow-hidden group cursor-pointer"
                    whileHover={{ scale: 1.08, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    animate={{
                      boxShadow: [
                        '0 0 50px rgba(147,51,234,0.9), 0 0 100px rgba(236,72,153,0.7), 0 0 150px rgba(251,146,60,0.5)',
                        '0 0 80px rgba(147,51,234,1), 0 0 150px rgba(236,72,153,0.9), 0 0 200px rgba(251,146,60,0.7)',
                        '0 0 50px rgba(147,51,234,0.9), 0 0 100px rgba(236,72,153,0.7), 0 0 150px rgba(251,146,60,0.5)',
                      ],
                      backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                    }}
                    transition={{
                      boxShadow: {
                        duration: 2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      },
                      backgroundPosition: {
                        duration: 3,
                        repeat: Infinity,
                        ease: 'linear',
                      },
                    }}
                    style={{
                      backgroundSize: '200% 200%',
                    }}
                  >
                    {/* Animated gradient overlay */}
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-transparent via-white/40 to-transparent"
                      animate={{
                        x: ['-100%', '200%'],
                      }}
                      transition={{
                        duration: 1.5,
                        repeat: Infinity,
                        ease: 'linear',
                      }}
                    />
                    {/* Pulsing glow effect */}
                    <motion.div
                      className="absolute inset-0 bg-gradient-to-r from-purple-400/50 via-pink-400/50 to-rose-400/50 rounded-3xl"
                      animate={{
                        opacity: [0.3, 0.6, 0.3],
                        scale: [1, 1.05, 1],
                      }}
                      transition={{
                        duration: 2,
                        repeat: Infinity,
                        ease: 'easeInOut',
                      }}
                    />
                    {/* Sparkle particles */}
                    {[...Array(6)].map((_, i) => (
                      <motion.div
                        key={i}
                        className="absolute w-2 h-2 bg-white rounded-full"
                        style={{
                          left: `${20 + i * 15}%`,
                          top: '50%',
                        }}
                        animate={{
                          y: ['-20px', '20px', '-20px'],
                          opacity: [0, 1, 0],
                          scale: [0, 1, 0],
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          delay: i * 0.3,
                          ease: 'easeInOut',
                        }}
                      />
                    ))}
                    <span className="relative flex items-center gap-4 z-10">
                      <motion.span
                        animate={{
                          rotate: [0, 360],
                          scale: [1, 1.2, 1],
                        }}
                        transition={{
                          rotate: {
                            duration: 2,
                            repeat: Infinity,
                            ease: 'linear',
                          },
                          scale: {
                            duration: 1.5,
                            repeat: Infinity,
                            ease: 'easeInOut',
                          },
                        }}
                      >
                        <Play className="h-8 w-8" />
                      </motion.span>
                      <span className="tracking-wide">Start Mission</span>
                      <motion.span
                        animate={{
                          x: [0, 8, 0],
                          opacity: [1, 0.7, 1],
                        }}
                        transition={{
                          duration: 1.5,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                        className="text-3xl"
                      >
                        →
                      </motion.span>
                    </span>
                  </motion.button>
                </motion.div>
              )}
            </div>

            {/* Progress dots */}
            <div className="flex justify-center gap-2 mt-3 md:mt-4 flex-wrap max-w-4xl mx-auto">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((step) => (
                <div
                  key={step}
                  className={`w-2 h-2 rounded-full transition-all ${
                    step === currentStep
                      ? 'bg-cyan-400 w-8 shadow-[0_0_10px_#00FFFF]'
                      : step < currentStep
                      ? 'bg-cyan-600'
                      : 'bg-slate-600'
                  }`}
                />
              ))}
            </div>
          </div>
        )}

      </div>
    </DndProvider>
  );
}
