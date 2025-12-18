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
import { GridCanvas } from '../game/GridCanvas';
import { SimulationCanvas } from '../game/SimulationCanvas';
import { playClick, playChime, playSparkle, playPop, playMirrorClick, isSoundMuted } from '../../utils/sounds';
import { refract } from '../../game/physics/refraction';
import { Vec2 } from '../../game/geometry/vec2';
import { MaterialSelector } from './MaterialSelector';
import { OpticalElement, Point as PhysicsPoint, simulateLightPath, SimulationResult } from '../../utils/physics';

interface RefractionTutorialProps {
  onComplete: () => void;
  onSkip?: () => void;
  forceShow?: boolean;
}

type Step = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

interface Point {
  x: number;
  y: number;
}

const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const LIGHT_SOURCE = { x: 200, y: 250 };
const BOUNDARY_DROP_ZONE = { x: 500, y: 300 };
const CRYSTAL_FISH_POSITION = { x: 600, y: 450 };
const BOUNDARY_LENGTH = 200;
const N_AIR = 1.0;
const N_WATER = 1.33;
const N_GLASS = 1.5;

// Enhanced Step 1 Text - Compact and Polished
function Step1TextBoxes() {
  return (
    <div className="w-full mb-2 flex flex-col items-center justify-center gap-4 px-4">
      {/* Box 1 - Observation (cause → effect) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ delay: 0.3, type: 'spring', stiffness: 150, damping: 20 }}
        className="relative bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-lg border border-cyan-500/40 rounded-2xl px-10 py-6 max-w-5xl mx-auto w-full overflow-hidden"
        style={{
          boxShadow: `
            0 8px 32px rgba(0, 0, 0, 0.5),
            0 0 0 1px rgba(34, 211, 238, 0.2),
            inset 0 1px 0 rgba(255, 255, 255, 0.08),
            0 0 20px rgba(34, 211, 238, 0.1)
          `,
        }}
      >
        {/* Subtle cyan inner glow */}
        <div 
          className="absolute inset-0 opacity-20"
          style={{
            background: 'radial-gradient(circle at 50% 50%, rgba(34, 211, 238, 0.15) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />
        
        <div className="relative space-y-4 text-center z-10">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, type: 'spring', stiffness: 150 }}
            className="text-slate-100 text-xl md:text-2xl leading-relaxed"
            style={{
              fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
              fontWeight: 500,
              letterSpacing: '0.4px',
              textShadow: '0 2px 12px rgba(0, 0, 0, 0.4)',
            }}
          >
            Light travels in <span className="text-cyan-300 font-semibold">straight lines</span>.
          </motion.p>
          
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7, type: 'spring', stiffness: 150 }}
            className="text-slate-100 text-xl md:text-2xl leading-relaxed"
            style={{
              fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
              fontWeight: 500,
              letterSpacing: '0.4px',
              textShadow: '0 2px 12px rgba(0, 0, 0, 0.4)',
            }}
          >
            When it enters a new material, it <span className="text-cyan-300 font-semibold">bends</span>.
          </motion.p>
        </div>
      </motion.div>
          
      {/* Box 2 - Definition (lock the concept) */}
          <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ delay: 0.9, type: 'spring', stiffness: 150, damping: 20 }}
        className="relative bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-lg border border-cyan-500/40 rounded-2xl px-10 py-6 max-w-5xl mx-auto w-full overflow-hidden"
        style={{
          boxShadow: `
            0 8px 32px rgba(0, 0, 0, 0.5),
            0 0 0 1px rgba(34, 211, 238, 0.2),
            inset 0 1px 0 rgba(255, 255, 255, 0.08),
            0 0 20px rgba(34, 211, 238, 0.1)
          `,
        }}
      >
        {/* Subtle cyan inner glow */}
        <div 
          className="absolute inset-0 opacity-20"
              style={{
            background: 'radial-gradient(circle at 50% 50%, rgba(34, 211, 238, 0.15) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />
        
        <div className="relative text-center z-10">
          <p
            className="text-slate-100 text-xl md:text-2xl leading-relaxed"
            style={{
              fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
              fontWeight: 500,
              letterSpacing: '0.4px',
              textShadow: '0 2px 12px rgba(0, 0, 0, 0.4)',
            }}
          >
            This bending is called <span className="text-cyan-400 font-bold" style={{ fontWeight: 700 }}>refraction</span>.
          </p>
        </div>
      </motion.div>
    </div>
  );
}

// Enhanced Step 2 Text Box Component - Refractive Index Materials
function Step2TextBox() {
  return (
    <div className="w-full mb-1 flex flex-col items-center gap-1.5 px-4">
      {/* Key Concept Card - Enhanced to match Step 1 style */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 150, damping: 20 }}
        className="relative bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-lg border border-cyan-500/40 rounded-2xl px-6 py-4 max-w-2xl mx-auto w-full overflow-hidden"
        style={{
          boxShadow: `
            0 8px 32px rgba(0, 0, 0, 0.5),
            0 0 0 1px rgba(34, 211, 238, 0.2),
            inset 0 1px 0 rgba(255, 255, 255, 0.08),
            0 0 20px rgba(34, 211, 238, 0.1)
          `,
        }}
      >
        {/* Subtle cyan inner glow */}
        <div 
          className="absolute inset-0 opacity-20"
          style={{
            background: 'radial-gradient(circle at 50% 50%, rgba(34, 211, 238, 0.15) 0%, transparent 70%)',
            pointerEvents: 'none',
          }}
        />
        <div className="relative z-10 text-center">
          <div className="flex items-center justify-center gap-2 mb-2">
            <motion.div 
              className="w-3 h-3 rounded-full bg-cyan-400"
              animate={{ scale: [1, 1.2, 1], opacity: [0.8, 1, 0.8] }}
              transition={{ duration: 2, repeat: Infinity }}
              style={{
                boxShadow: '0 0 10px rgba(34, 211, 238, 0.8)',
              }}
            />
            <h3 className="text-cyan-300 font-semibold text-base tracking-wide" style={{
              fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
              letterSpacing: '0.3px',
            }}>The Key Rule</h3>
          </div>
          <p className="text-slate-100 text-sm leading-relaxed mb-1.5" style={{
            fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
            fontWeight: 500,
            letterSpacing: '0.2px',
            textShadow: '0 2px 8px rgba(0, 0, 0, 0.4)',
          }}>
            <span className="text-cyan-400 font-bold">Higher refractive index = More bending!</span>
          </p>
          <p className="text-slate-300 text-xs leading-relaxed" style={{
            fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
            fontWeight: 400,
            letterSpacing: '0.1px',
          }}>
            Each material has a different refractive index (n). The higher the number, the more light bends when entering that material.
          </p>
        </div>
      </motion.div>

      {/* Materials Grid - 4 materials in 2x2 - Compact spacing */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-w-3xl mx-auto w-full mt-2">
        {/* Air */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8, x: -50 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ delay: 0.4, type: 'spring', stiffness: 120 }}
          className="relative bg-gradient-to-br from-slate-800/90 via-slate-700/85 to-slate-800/90 backdrop-blur-lg border border-slate-500/60 rounded-xl px-3 py-2 overflow-hidden group transition-all cursor-pointer"
          style={{
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
          }}
          whileHover={{ 
            scale: 1.02,
            borderColor: 'rgba(148, 163, 184, 0.8)',
            boxShadow: '0 6px 24px rgba(148, 163, 184, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
          }}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-1.5">
              <h4 className="text-slate-200 font-semibold text-sm tracking-wide" style={{
                fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
                letterSpacing: '0.2px',
              }}>Air</h4>
              <span className="text-slate-300 font-mono text-[10px] bg-slate-700/80 px-2 py-0.5 rounded font-semibold" style={{
                boxShadow: '0 0 6px rgba(148, 163, 184, 0.3)',
              }}>n = 1.00</span>
            </div>
            <p className="text-slate-300 text-xs leading-tight" style={{
              fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
              fontWeight: 400,
              letterSpacing: '0.1px',
            }}>Light travels almost straight. Very little bending.</p>
          </div>
        </motion.div>

        {/* Water */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8, x: 50 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ delay: 0.5, type: 'spring', stiffness: 120 }}
          className="relative bg-gradient-to-br from-blue-900/90 via-blue-800/85 to-cyan-900/90 backdrop-blur-lg border border-blue-500/60 rounded-xl px-3 py-2 overflow-hidden group transition-all cursor-pointer"
          style={{
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
          }}
          whileHover={{ 
            scale: 1.02,
            borderColor: 'rgba(59, 130, 246, 0.8)',
            boxShadow: '0 6px 24px rgba(59, 130, 246, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
          }}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-1.5">
              <h4 className="text-blue-200 font-semibold text-sm tracking-wide" style={{
                fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
                letterSpacing: '0.2px',
              }}>💧 Water</h4>
              <span className="text-blue-300 font-mono text-[10px] bg-blue-700/80 px-2 py-0.5 rounded font-semibold" style={{
                boxShadow: '0 0 6px rgba(59, 130, 246, 0.3)',
              }}>n = 1.33</span>
            </div>
            <p className="text-blue-200 text-xs leading-tight" style={{
              fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
              fontWeight: 400,
              letterSpacing: '0.1px',
            }}>Light bends more. Notice the difference!</p>
          </div>
        </motion.div>

        {/* Glass */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8, x: -50 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ delay: 0.6, type: 'spring', stiffness: 120 }}
          className="relative bg-gradient-to-br from-cyan-900/90 via-cyan-800/85 to-blue-900/90 backdrop-blur-lg border border-cyan-500/60 rounded-xl px-3 py-2 overflow-hidden group transition-all cursor-pointer"
          style={{
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
          }}
          whileHover={{ 
            scale: 1.02,
            borderColor: 'rgba(34, 211, 238, 0.8)',
            boxShadow: '0 6px 24px rgba(34, 211, 238, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
          }}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-1.5">
              <h4 className="text-cyan-200 font-semibold text-sm tracking-wide" style={{
                fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
                letterSpacing: '0.2px',
              }}>🔷 Glass</h4>
              <span className="text-cyan-300 font-mono text-[10px] bg-cyan-700/80 px-2 py-0.5 rounded font-semibold" style={{
                boxShadow: '0 0 6px rgba(34, 211, 238, 0.3)',
              }}>n = 1.50</span>
            </div>
            <p className="text-cyan-200 text-xs leading-tight" style={{
              fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
              fontWeight: 400,
              letterSpacing: '0.1px',
            }}>Even more bending! Light slows down significantly.</p>
          </div>
        </motion.div>

        {/* Diamond */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8, x: 50 }}
          animate={{ opacity: 1, scale: 1, x: 0 }}
          transition={{ delay: 0.7, type: 'spring', stiffness: 120 }}
          className="relative bg-gradient-to-br from-purple-900/90 via-pink-800/85 to-purple-900/90 backdrop-blur-lg border border-purple-500/60 rounded-xl px-3 py-2 overflow-hidden group transition-all cursor-pointer"
          style={{
            boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.05)',
          }}
          whileHover={{ 
            scale: 1.02,
            borderColor: 'rgba(168, 85, 247, 0.8)',
            boxShadow: '0 6px 24px rgba(168, 85, 247, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1)',
          }}
        >
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-1.5">
              <h4 className="text-purple-200 font-semibold text-sm tracking-wide" style={{
                fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
                letterSpacing: '0.2px',
              }}>💎 Diamond</h4>
              <span className="text-purple-300 font-mono text-[10px] bg-purple-700/80 px-2 py-0.5 rounded font-semibold" style={{
                boxShadow: '0 0 6px rgba(168, 85, 247, 0.3)',
              }}>n = 2.42</span>
            </div>
            <p className="text-purple-200 text-xs leading-tight" style={{
              fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
              fontWeight: 400,
              letterSpacing: '0.1px',
            }}>Maximum bending! That's why diamonds sparkle so much!</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}

// Step 2 Dedicated Visualization - Interactive with draggable light source
function Step2Visualization() {
  const [lightSourcePos, setLightSourcePos] = useState({ x: 75, y: 50 });
  const [isDragging, setIsDragging] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  
  // Four material positions - evenly spaced with realistic colors
  const materials = [
    { 
      name: 'Air', 
      n: 1.00, 
      x: 150, 
      color: '#94a3b8', 
      boundaryY: 240, 
      materialColor: 'rgba(148, 163, 184, 0.05)',
      surfaceColor: '#cbd5e1',
    },
    { 
      name: 'Water', 
      n: 1.33, 
      x: 300, 
      color: '#3b82f6', 
      boundaryY: 240, 
      materialColor: 'rgba(59, 130, 246, 0.25)',
      surfaceColor: '#60a5fa',
    },
    { 
      name: 'Glass', 
      n: 1.50, 
      x: 450, 
      color: '#46D6FF', 
      boundaryY: 240, 
      materialColor: 'rgba(70, 214, 255, 0.3)',
      surfaceColor: '#67e8f9',
    },
    { 
      name: 'Diamond', 
      n: 2.42, 
      x: 600, 
      color: '#a78bfa', 
      boundaryY: 240, 
      materialColor: 'rgba(167, 139, 250, 0.35)',
      surfaceColor: '#c084fc',
    },
  ];
  
  const lightSourceRadius = 14;
  const n1 = 1.0; // Air (incident medium)
  
  // Calculate incident angle from light source to each material boundary
  // Returns angle from vertical (normal) - positive = right, negative = left
  const getIncidentAngle = (materialX: number, materialBoundaryY: number) => {
    const dx = materialX - lightSourcePos.x;
    const dy = materialBoundaryY - lightSourcePos.y;
    if (dy === 0) return Math.PI / 2; // Horizontal ray
    
    // Calculate angle from vertical (normal points down)
    // atan2(dx, dy) gives angle from vertical
    return Math.atan2(dx, dy);
  };
  
  // Calculate refracted ray using Snell's law - works from any direction
  const calculateRefractedRay = (materialIndex: number) => {
    const material = materials[materialIndex];
    const incidentAngle = getIncidentAngle(material.x, material.boundaryY);
    
    // Snell's law: n1 * sin(θ1) = n2 * sin(θ2)
    // θ1 is the angle from normal (vertical)
    const sinTheta1 = Math.sin(Math.abs(incidentAngle));
    const sinTheta2 = (n1 * sinTheta1) / material.n;
    
    if (sinTheta2 >= 1) {
      // Total internal reflection - return reflected ray
      const reflectedAngle = -incidentAngle; // Reflect across normal
      const distance = 180;
      return {
        x: material.x + distance * Math.sin(reflectedAngle),
        y: material.boundaryY + distance * Math.cos(reflectedAngle),
        isReflected: true,
      };
    }
    
    // Calculate refracted angle from normal
    const refractedAngle = Math.asin(sinTheta2);
    // Preserve direction (left/right) based on incident angle sign
    const finalAngle = incidentAngle >= 0 ? refractedAngle : -refractedAngle;
    const distance = 180;
    
    return {
      x: material.x + distance * Math.sin(finalAngle),
      y: material.boundaryY + distance * Math.cos(finalAngle),
      isReflected: false,
    };
  };
  
  // Handle light source dragging
  const handlePointerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    setIsDragging(true);
    if (!isSoundMuted()) {
      playClick();
    }
  };
  
  const handlePointerMove = useCallback((e: PointerEvent) => {
    if (!isDragging || !svgRef.current) return;
    
    const rect = svgRef.current.getBoundingClientRect();
    const svg = svgRef.current;
    const point = svg.createSVGPoint();
    point.x = e.clientX;
    point.y = e.clientY;
    const svgPoint = point.matrixTransform(svg.getScreenCTM()?.inverse());
    
    // Constrain to reasonable bounds
    const newX = Math.max(50, Math.min(700, svgPoint.x));
    const newY = Math.max(30, Math.min(220, svgPoint.y));
    
    setLightSourcePos({ x: newX, y: newY });
  }, [isDragging]);
  
  const handlePointerUp = useCallback(() => {
    setIsDragging(false);
  }, []);
  
  useEffect(() => {
    if (isDragging) {
      document.addEventListener('pointermove', handlePointerMove);
      document.addEventListener('pointerup', handlePointerUp);
      return () => {
        document.removeEventListener('pointermove', handlePointerMove);
        document.removeEventListener('pointerup', handlePointerUp);
      };
    }
  }, [isDragging, handlePointerMove, handlePointerUp]);
  
  // Sequential animation state - show rays one by one
  const [visibleRays, setVisibleRays] = useState<number[]>([]);
  
  useEffect(() => {
    // Animate rays sequentially with delays
    const timers = materials.map((_, index) => {
      return setTimeout(() => {
        setVisibleRays(prev => [...prev, index]);
      }, 1000 + index * 600); // 1s initial delay, then 600ms between each
    });
    
    return () => timers.forEach(timer => clearTimeout(timer));
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.5, duration: 0.6 }}
      className="relative mx-auto mt-0 flex justify-center items-center w-full"
      style={{ maxWidth: '900px', height: '450px' }}
    >
      {/* Simple background */}
      <div className="absolute inset-0 -z-10 overflow-hidden rounded-2xl opacity-30">
        {materials.map((mat, i) => (
          <div
            key={i}
            className="absolute rounded-full blur-2xl"
            style={{
              left: `${mat.x - 40}px`,
              top: '120px',
              width: '80px',
              height: '80px',
              background: `${mat.color}40`,
            }}
          />
        ))}
      </div>
      
      <svg 
        ref={svgRef}
        width="900" 
        height="540" 
        viewBox="0 0 750 540" 
        className="w-full h-full" 
        preserveAspectRatio="xMidYMid meet"
        style={{ touchAction: 'none' }}
      >
        <defs>
          {/* Simple Arrowhead markers */}
          <marker
            id="arrowhead-yellow-step2"
            markerWidth="4"
            markerHeight="4"
            refX="3"
            refY="2"
            orient="auto"
          >
            <polygon points="0 0, 4 2, 0 4" fill="#fbbf24" />
          </marker>
          <marker
            id="arrowhead-slate-step2"
            markerWidth="4"
            markerHeight="4"
            refX="3"
            refY="2"
            orient="auto"
          >
            <polygon points="0 0, 4 2, 0 4" fill="#94a3b8" />
          </marker>
          <marker
            id="arrowhead-blue-step2"
            markerWidth="4"
            markerHeight="4"
            refX="3"
            refY="2"
            orient="auto"
          >
            <polygon points="0 0, 4 2, 0 4" fill="#3b82f6" />
          </marker>
          <marker
            id="arrowhead-cyan-step2"
            markerWidth="4"
            markerHeight="4"
            refX="3"
            refY="2"
            orient="auto"
          >
            <polygon points="0 0, 4 2, 0 4" fill="#46D6FF" />
          </marker>
          <marker
            id="arrowhead-purple-step2"
            markerWidth="4"
            markerHeight="4"
            refX="3"
            refY="2"
            orient="auto"
          >
            <polygon points="0 0, 4 2, 0 4" fill="#a78bfa" />
          </marker>
          {/* Gradient definitions for materials */}
          {materials.map((material, index) => (
            <g key={`grad-${index}`}>
              <linearGradient id={`airGrad-${index}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="rgba(148, 163, 184, 0.1)" />
                <stop offset="100%" stopColor="rgba(148, 163, 184, 0.02)" />
              </linearGradient>
              <linearGradient id={`materialGrad-${index}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={`${material.color}25`} />
                <stop offset="100%" stopColor={`${material.color}08`} />
              </linearGradient>
              <linearGradient id={`materialFill-${index}`} x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor={material.materialColor} />
                <stop offset="50%" stopColor={`${material.color}30`} />
                <stop offset="100%" stopColor={`${material.color}20`} />
              </linearGradient>
            </g>
          ))}
        </defs>
        
        {/* Interactive Draggable Light Source */}
        <g
          style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
        >
          {/* Outer pulsing glow when dragging */}
          {isDragging && (
            <motion.circle
              cx={lightSourcePos.x}
              cy={lightSourcePos.y}
              r={lightSourceRadius + 8}
              fill="#fbbf24"
              opacity="0.4"
              animate={{
                r: [lightSourceRadius + 8, lightSourceRadius + 12, lightSourceRadius + 8],
                opacity: [0.4, 0.6, 0.4],
              }}
              transition={{
                duration: 1,
                repeat: Infinity,
              }}
              style={{
                filter: 'blur(4px)',
              }}
            />
          )}
          {/* Outer glow */}
          <circle
            cx={lightSourcePos.x}
            cy={lightSourcePos.y}
            r={lightSourceRadius + 4}
            fill="#fbbf24"
            opacity="0.3"
            style={{
              filter: 'blur(3px)',
            }}
          />
          {/* Main light source - draggable */}
          <circle
            cx={lightSourcePos.x}
            cy={lightSourcePos.y}
            r={lightSourceRadius}
            fill="#fbbf24"
            onPointerDown={handlePointerDown}
            style={{
              filter: isDragging 
                ? 'drop-shadow(0 0 20px #fbbf24) drop-shadow(0 0 40px rgba(251, 191, 36, 0.8))'
                : 'drop-shadow(0 0 12px #fbbf24) drop-shadow(0 0 24px rgba(251, 191, 36, 0.6))',
              cursor: isDragging ? 'grabbing' : 'grab',
            }}
          />
          {/* Inner bright core */}
          <circle
            cx={lightSourcePos.x}
            cy={lightSourcePos.y}
            r={lightSourceRadius * 0.5}
            fill="#ffffff"
            style={{
              filter: 'drop-shadow(0 0 6px #ffffff)',
            }}
          />
        </g>
        
        {/* Render each material - All visible together */}
        {materials.map((material, index) => {
          const refractedRay = calculateRefractedRay(index);
          const incidentEndX = material.x;
          const incidentEndY = material.boundaryY;
          
          return (
            <g key={index}>
              {/* Air region (top) */}
              <rect
                x={material.x - 80}
                y="40"
                width="160"
                height="200"
                fill="rgba(148, 163, 184, 0.05)"
                rx="4"
              />
              
              {/* Material region (bottom) - Realistic appearance with depth */}
              <rect
                x={material.x - 80}
                y={material.boundaryY}
                width="160"
                height="260"
                fill={`url(#materialFill-${index})`}
                rx="4"
                style={{
                  filter: `drop-shadow(0 0 25px ${material.color}50)`,
                }}
              />
              
              {/* Material surface - Realistic with reflection */}
              <rect
                x={material.x - 80}
                y={material.boundaryY}
                width="160"
                height="5"
                fill={material.surfaceColor}
                opacity="0.9"
                style={{
                  filter: `drop-shadow(0 0 15px ${material.color}) drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3))`,
                }}
              />
              {/* Surface highlight */}
              <rect
                x={material.x - 80}
                y={material.boundaryY}
                width="160"
                height="2.5"
                fill="rgba(255, 255, 255, 0.4)"
                opacity="0.6"
              />
              
              {/* Normal line - Always visible */}
              <line
                x1={material.x}
                y1={material.boundaryY - 80}
                x2={material.x}
                y2={material.boundaryY + 80}
                stroke="#ffffff"
                strokeWidth="3"
                strokeDasharray="5 5"
                opacity="0.6"
              />
              
              {/* Incident ray - Dynamic from light source with sequential animation */}
              {visibleRays.includes(index) && (
                <motion.line
                x1={lightSourcePos.x}
                y1={lightSourcePos.y}
                x2={incidentEndX}
                y2={incidentEndY}
                stroke="#fbbf24"
                  strokeWidth="8"
                strokeLinecap="round"
                markerEnd="url(#arrowhead-yellow-step2)"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 1 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                style={{
                    filter: 'drop-shadow(0 0 12px #fbbf24) drop-shadow(0 0 24px rgba(251, 191, 36, 0.6))',
                }}
              />
              )}
              
              {/* Refracted ray - Sequential animation */}
              {visibleRays.includes(index) && (
                <motion.line
                x1={material.x}
                y1={material.boundaryY}
                x2={refractedRay.x}
                y2={refractedRay.y}
                stroke={material.color}
                  strokeWidth="9"
                strokeLinecap="round"
                markerEnd={`url(#arrowhead-${index === 0 ? 'slate' : index === 1 ? 'blue' : index === 2 ? 'cyan' : 'purple'}-step2)`}
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: refractedRay.isReflected ? 0.3 : 0.9 }}
                  transition={{ duration: 0.6, delay: 0.3, ease: "easeOut" }}
                style={{
                    filter: `drop-shadow(0 0 14px ${material.color}) drop-shadow(0 0 28px ${material.color}80)`,
                }}
              />
              )}
              
              {/* Intersection point - Animated when ray appears */}
              {visibleRays.includes(index) && (
                <motion.circle
                cx={material.x}
                cy={material.boundaryY}
                  r="10"
                fill={material.color}
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.4, delay: 0.2 }}
                style={{
                    filter: `drop-shadow(0 0 16px ${material.color}) drop-shadow(0 0 32px ${material.color}80)`,
                }}
              />
              )}
              
              {/* Material label */}
              <text
                x={material.x}
                y="450"
                fill={material.color}
                fontSize="18"
                fontWeight="bold"
                textAnchor="middle"
                style={{
                  filter: `drop-shadow(0 0 10px ${material.color})`,
                  letterSpacing: '0.5px',
                }}
              >
                {material.name}
              </text>
              
              {/* Refractive index label */}
              <text
                x={material.x}
                y="480"
                fill={material.color}
                fontSize="20"
                fontWeight="bold"
                textAnchor="middle"
                style={{
                  filter: `drop-shadow(0 0 12px ${material.color})`,
                  letterSpacing: '0.3px',
                }}
              >
                n = {material.n.toFixed(2)}
              </text>
            </g>
          );
        })}
        
        {/* Enhanced Comparison arrow - More visible and polished */}
        <motion.g
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 3.5, duration: 0.6 }}
        >
          <path
            d={`M ${materials[0].x} 510 L ${materials[3].x} 510`}
            stroke="#46D6FF"
            strokeWidth="4"
            strokeDasharray="6 4"
            opacity="0.9"
            style={{
              filter: 'drop-shadow(0 0 10px rgba(70, 214, 255, 0.6))',
            }}
          />
          <motion.polygon
            points={`${materials[3].x - 10},507 ${materials[3].x},510 ${materials[3].x - 10},513`}
            fill="#46D6FF"
            opacity="0.9"
            animate={{ x: [0, 2, 0] }}
            transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
            style={{
              filter: 'drop-shadow(0 0 10px rgba(70, 214, 255, 0.6))',
            }}
          />
          <text
            x={(materials[0].x + materials[3].x) / 2}
            y="505"
            fill="#46D6FF"
            fontSize="16"
            fontWeight="700"
            textAnchor="middle"
            opacity="1"
            style={{
              fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
              letterSpacing: '0.5px',
              filter: 'drop-shadow(0 0 12px rgba(70, 214, 255, 0.8))',
            }}
          >
            More bending →
          </text>
        </motion.g>
        
      </svg>
    </motion.div>
  );
}

// Lumina Speech Bubble Component
function LuminaBubble({ message }: { message: string }) {
  // For Step 1, use special 3-box layout (handled separately in render)
  if (message.includes("Watch what happens when light moves from air into glass")) {
    return null; // Step1TextBoxes will be rendered separately
  }
  
  // For Step 2, use special refractive index materials display (handled separately in render)
  if (message.includes("Refractive Index: The Bending Power") || message.includes("Each material has a refractive index")) {
    return null; // Step2TextBox will be rendered separately
  }
  
  // For other steps, split by double newlines
  const paragraphs = message.split(/\n\n+/).filter(p => p.trim().length > 0);
  
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.8, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      className="flex items-start gap-3 mb-4"
    >
      <Lumina size="small" />
      <div className="bg-[#0B1526]/95 backdrop-blur-md border-2 border-cyan-400 rounded-2xl px-4 py-3 shadow-[0_0_30px_rgba(34,211,238,0.5)] max-w-md">
        <div className="flex flex-col space-y-3 text-center leading-relaxed">
          {paragraphs.map((paragraph, index) => (
            <motion.p
              key={index}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className="text-cyan-100 text-sm"
              dangerouslySetInnerHTML={{
                __html: paragraph.trim().replace(/\*\*(.*?)\*\*/g, '<span class="font-bold text-cyan-300" style="text-shadow: 0 0 10px rgba(34, 211, 238, 0.8);">$1</span>')
              }}
            />
          ))}
        </div>
      </div>
    </motion.div>
  );
}

// Canvas Drop Zone Component for Step 4 - Using game logic
function CanvasDropZone({ 
  currentStep, 
  boundaryPlaced, 
  onBoundaryDropped,
  canvasRef,
  children,
}: { 
  currentStep: Step; 
  boundaryPlaced: boolean; 
  onBoundaryDropped: (position: Point) => void;
  canvasRef: React.RefObject<HTMLElement | null>;
  children: React.ReactNode;
}) {
  const lastDropRef = useRef<{ type: string; time: number } | null>(null);
  
  const [{ isOver, canDrop }, drop] = useDrop(() => ({
    accept: 'optical-element',
    canDrop: (item: any) => {
      if (currentStep !== 4 || boundaryPlaced) return false;
      
      // Check if we just dropped this type of element (within 100ms) - prevent duplicates
      const now = Date.now();
      if (lastDropRef.current && 
          lastDropRef.current.type === item.type && 
          now - lastDropRef.current.time < 100) {
        return false;
      }
      
      return item.type === 'lens' || item.type === 'boundary';
    },
    drop: (item: any, monitor) => {
      const offset = monitor.getClientOffset();
      const canvasRect = canvasRef.current?.getBoundingClientRect();
      
      if (offset && canvasRect && (item.type === 'lens' || item.type === 'boundary')) {
        // Record this drop to prevent duplicates
        lastDropRef.current = { type: item.type, time: Date.now() };
        
        const x = offset.x - canvasRect.left;
        const y = offset.y - canvasRect.top;
        
        // For step 4, snap to drop zone; otherwise use exact drop position
        const dropPosition = currentStep === 4 ? BOUNDARY_DROP_ZONE : { x, y };
        onBoundaryDropped(dropPosition);
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver(),
      canDrop: monitor.canDrop(),
    }),
  }), [currentStep, boundaryPlaced, onBoundaryDropped, canvasRef]);

  return (
    <div
      ref={(node) => {
        if (node) {
          canvasRef.current = node;
        drop(node);
        }
      }}
      className="relative w-full h-full"
      style={{
        opacity: isOver && canDrop ? 0.95 : 1,
      }}
    >
      {isOver && canDrop && currentStep === 4 && !boundaryPlaced && (
        <motion.div
          className="absolute inset-0 pointer-events-none z-50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{
            background: 'radial-gradient(circle at center, rgba(168, 85, 247, 0.15), transparent 70%)',
            borderRadius: '12px',
          }}
        />
      )}
      {children}
    </div>
  );
}

// Enhanced Instruction Display for Step 3 - Compact and Polished
function Step3Instructions() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 }}
      className="w-full max-w-7xl mx-auto mb-2 px-4"
    >
      <div className="bg-gradient-to-br from-slate-900/95 via-slate-800/95 to-slate-900/95 backdrop-blur-xl border-2 border-cyan-400/70 rounded-xl p-3 shadow-[0_0_40px_rgba(34,211,238,0.5),inset_0_0_60px_rgba(34,211,238,0.08)] overflow-hidden">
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
          <h4 className="text-xl md:text-2xl font-bold text-white" style={{ letterSpacing: '0.4px' }}>
            Your Game Layout
          </h4>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          {/* Left Panel - Control */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.3 }}
            className="flex items-start gap-2 p-2.5 rounded-lg bg-gradient-to-br from-cyan-900/30 to-blue-900/30 border-2 border-cyan-500/50 hover:border-cyan-400/70 transition-all min-w-0"
          >
            <div className="flex-shrink-0 mt-0.5">
              <motion.div 
                className="w-3.5 h-3.5 rounded-full bg-cyan-400 shadow-[0_0_12px_rgba(34,211,238,0.9)]"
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
              <p className="text-cyan-300 font-extrabold text-base md:text-lg mb-0.5 break-words" style={{ 
                letterSpacing: '0.3px',
                textShadow: '0 0 10px rgba(34, 211, 238, 0.8), 0 0 20px rgba(34, 211, 238, 0.5)',
              }}>
                TOOLS — What you control
              </p>
              <p className="text-slate-200 text-xs md:text-sm leading-tight font-medium break-words">
                Place lenses. You decide where light enters.
              </p>
            </div>
          </motion.div>

          {/* Center Panel - Experiment */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex items-start gap-2 p-2.5 rounded-lg bg-gradient-to-br from-purple-900/30 to-pink-900/30 border-2 border-purple-500/50 hover:border-purple-400/70 transition-all min-w-0"
          >
            <div className="flex-shrink-0 mt-0.5">
              <motion.div 
                className="w-3.5 h-3.5 rounded-full bg-purple-400 shadow-[0_0_12px_rgba(168,85,247,0.9)]"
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
              <p className="text-purple-300 font-extrabold text-base md:text-lg mb-0.5 break-words" style={{ 
                letterSpacing: '0.3px',
                textShadow: '0 0 10px rgba(168, 85, 247, 0.8), 0 0 20px rgba(168, 85, 247, 0.5)',
              }}>
                EXPERIMENT AREA — What you test
              </p>
              <p className="text-slate-200 text-xs md:text-sm leading-tight font-medium break-words">
                Your lab. Place objects and observe how light bends.
              </p>
            </div>
          </motion.div>

          {/* Right Panel - Understanding */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.7 }}
            className="flex items-start gap-2 p-2.5 rounded-lg bg-gradient-to-br from-pink-900/30 to-rose-900/30 border-2 border-pink-500/50 hover:border-pink-400/70 transition-all min-w-0"
          >
            <div className="flex-shrink-0 mt-0.5">
              <motion.div 
                className="w-3.5 h-3.5 rounded-full bg-pink-400 shadow-[0_0_12px_rgba(244,114,182,0.9)]"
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
              <p className="text-pink-300 font-extrabold text-base md:text-lg mb-0.5 break-words" style={{ 
                letterSpacing: '0.3px',
                textShadow: '0 0 10px rgba(244, 114, 182, 0.8), 0 0 20px rgba(244, 114, 182, 0.5)',
              }}>
                INSIGHTS — What you learn
              </p>
              <p className="text-slate-200 text-xs md:text-sm leading-tight font-medium break-words">
                Track time, focus on ideas, adjust refractive index.
              </p>
            </div>
          </motion.div>
        </div>
        
        {/* Powerful educational line - Centered in empty space */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1 }}
          className="mt-4 pt-4 flex items-center justify-center"
        >
          <p className="text-center text-slate-200 text-sm md:text-base leading-tight font-medium italic" style={{ letterSpacing: '0.2px' }}>
            No single correct setup. <span className="text-cyan-300 font-semibold not-italic" style={{ textShadow: '0 0 10px rgba(34, 211, 238, 0.8)' }}>Experiment, observe, and learn.</span>
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}

// Enhanced Instruction Display for Step 4 - Highly Engaging with More Visual Effects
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
                <span className="font-bold text-cyan-300">Drag the lens</span> from the Tools panel onto the grid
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
                Watch how the <span className="font-bold text-purple-300">light beam bends</span> when you place it!
              </p>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}

// Refraction Scene Component
function RefractionScene({
  step,
  beamProgress,
  boundaryPosition,
  boundaryAngle,
  boundaryPlaced,
  showGhostPath,
  showAngles,
  showFish,
  fishHit,
  onBeamEnd,
  boundaryGlow,
  showBendingHighlight = false,
  n1,
  n2,
}: {
  step: Step;
  beamProgress: number;
  boundaryPosition: Point;
  boundaryAngle: number;
  boundaryPlaced: boolean;
  showGhostPath: boolean;
  showAngles: boolean;
  showFish: boolean;
  fishHit: boolean;
  onBeamEnd?: () => void;
  boundaryGlow: boolean;
  showBendingHighlight?: boolean;
  n1: number;
  n2: number;
}) {
  const calculateBeamPath = useCallback(() => {
    if (step === 1) {
      return [
        { x: LIGHT_SOURCE.x, y: LIGHT_SOURCE.y },
        { x: CANVAS_WIDTH - 50, y: LIGHT_SOURCE.y },
      ];
    }

    if (!boundaryPlaced) {
      return [
        { x: LIGHT_SOURCE.x, y: LIGHT_SOURCE.y },
        { x: CANVAS_WIDTH - 50, y: LIGHT_SOURCE.y },
      ];
    }

    const boundaryCenter = boundaryPlaced ? BOUNDARY_DROP_ZONE : boundaryPosition;
    const angleRad = (boundaryAngle * Math.PI) / 180;
    
    // Incident ray (from light source, horizontal to the right)
    const incidentStart = new Vec2(LIGHT_SOURCE.x, LIGHT_SOURCE.y);
    const incidentDir = new Vec2(1, 0);
    
    // Boundary line: rotated horizontal line
    const cos = Math.cos(angleRad);
    const sin = Math.sin(angleRad);
    const halfLength = BOUNDARY_LENGTH / 2;
    
    const boundaryStart = new Vec2(
      boundaryCenter.x - halfLength * cos,
      boundaryCenter.y - halfLength * sin
    );
    const boundaryEnd = new Vec2(
      boundaryCenter.x + halfLength * cos,
      boundaryCenter.y + halfLength * sin
    );
    
    // Normal vector (perpendicular to boundary, pointing upward)
    const normal = new Vec2(-sin, cos).norm();
    
    // Find intersection point of incident ray with boundary
    const boundaryVec = boundaryEnd.sub(boundaryStart);
    const toStart = incidentStart.sub(boundaryStart);
    const cross1 = boundaryVec.x * toStart.y - boundaryVec.y * toStart.x;
    const cross2 = boundaryVec.x * incidentDir.y - boundaryVec.y * incidentDir.x;
    
    if (Math.abs(cross2) < 1e-10) {
      // Parallel, no intersection
      return [
        { x: LIGHT_SOURCE.x, y: LIGHT_SOURCE.y },
        { x: CANVAS_WIDTH - 50, y: LIGHT_SOURCE.y },
      ];
    }
    
    const t = cross1 / cross2;
    const intersection = incidentStart.add(incidentDir.mul(t));
    
    // Check if intersection is within boundary segment
    const toIntersection = intersection.sub(boundaryStart);
    const dot = boundaryVec.dot(toIntersection);
    const boundaryLenSq = boundaryVec.lenSq();
    
    if (dot < 0 || dot > boundaryLenSq) {
      return [
        { x: LIGHT_SOURCE.x, y: LIGHT_SOURCE.y },
        { x: CANVAS_WIDTH - 50, y: LIGHT_SOURCE.y },
      ];
    }
    
    const hitPoint = { x: intersection.x, y: intersection.y };
    
    // Calculate incident angle from normal
    const incidentAngleFromNormal = Math.acos(Math.max(-1, Math.min(1, -incidentDir.dot(normal))));
    
    // Refract using Snell's Law
    const refractionResult = refract(incidentDir, normal, n1, n2);
    
    if (refractionResult.tir) {
      // Total Internal Reflection - show reflected ray
      const reflectedDir = refractionResult.dir;
      const reflectedEnd = intersection.add(reflectedDir.mul(300));
      return {
        path: [
          { x: LIGHT_SOURCE.x, y: LIGHT_SOURCE.y },
          hitPoint,
          { x: reflectedEnd.x, y: reflectedEnd.y },
        ],
        hitPoint,
        normal: { x: normal.x, y: normal.y },
        incidentDir: { x: incidentDir.x, y: incidentDir.y },
        refractedDir: { x: reflectedDir.x, y: reflectedDir.y },
        incidentAngleFromNormal,
        refractedAngleFromNormal: incidentAngleFromNormal, // For TIR, angles are equal
        isTIR: true,
      };
    }
    
    // Refracted ray
    const refractedDir = refractionResult.dir;
    const refractedEnd = intersection.add(refractedDir.mul(300));
    
    return {
      path: [
        { x: LIGHT_SOURCE.x, y: LIGHT_SOURCE.y },
        hitPoint,
        { x: refractedEnd.x, y: refractedEnd.y },
      ],
      hitPoint,
      normal: { x: normal.x, y: normal.y },
      incidentDir: { x: incidentDir.x, y: incidentDir.y },
      refractedDir: { x: refractedDir.x, y: refractedDir.y },
      incidentAngleFromNormal,
      refractedAngleFromNormal: Math.acos(Math.max(-1, Math.min(1, refractedDir.dot(normal)))),
      isTIR: false,
    };
  }, [step, boundaryPosition, boundaryAngle, boundaryPlaced, n1, n2]);

  const beamData = calculateBeamPath();
  const beamPath = Array.isArray(beamData) ? beamData : beamData.path;
  const beamEnd = beamPath[beamPath.length - 1];
  const hitPoint = Array.isArray(beamData) ? null : beamData.hitPoint;
  const normal = Array.isArray(beamData) ? null : beamData.normal;
  const incidentDir = Array.isArray(beamData) ? null : beamData.incidentDir;
  const refractedDir = Array.isArray(beamData) ? null : beamData.refractedDir;
  const thetaI = Array.isArray(beamData) ? 0 : (beamData.incidentAngleFromNormal * 180) / Math.PI;
  const thetaR = Array.isArray(beamData) ? 0 : (beamData.refractedAngleFromNormal * 180) / Math.PI;
  const isTIR = Array.isArray(beamData) ? false : beamData.isTIR;

  useEffect(() => {
    if (step === 7 && showFish && beamProgress > 0.8) {
      const distance = Math.sqrt((beamEnd.x - CRYSTAL_FISH_POSITION.x) ** 2 + (beamEnd.y - CRYSTAL_FISH_POSITION.y) ** 2);
      if (distance < 60 && onBeamEnd) {
        setTimeout(() => onBeamEnd(), 200);
      }
    }
  }, [step, showFish, beamProgress, beamEnd, onBeamEnd]);

  // Helper function to draw angle arc
  const drawAngleArc = (
    center: Point,
    normalAngle: number,
    angle: number,
    side: 1 | -1,
    radius: number
  ): string => {
    const start = normalAngle;
    const end = normalAngle + side * angle;
    const x1 = center.x + radius * Math.cos(start);
    const y1 = center.y + radius * Math.sin(start);
    const x2 = center.x + radius * Math.cos(end);
    const y2 = center.y + radius * Math.sin(end);
    const largeArc = Math.abs(end - start) > Math.PI ? 1 : 0;
    return `M ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} ${side > 0 ? 1 : 0} ${x2} ${y2}`;
  };

  return (
    <>
    <svg 
      className="absolute inset-0 w-full h-full"
      viewBox={`0 0 ${CANVAS_WIDTH} ${CANVAS_HEIGHT}`}
      preserveAspectRatio="xMidYMid meet"
      style={{
        pointerEvents: 'none',
      }}
    >
      
      {/* Drop zone circle (Steps 4 & 5) */}
      {step === 4 && !boundaryPlaced && (
        <motion.circle
          cx={BOUNDARY_DROP_ZONE.x}
          cy={BOUNDARY_DROP_ZONE.y}
          r="60"
          fill="none"
          stroke="#46D6FF"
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
      {showGhostPath && step >= 6 && hitPoint && !isTIR && (
        <motion.path
          d={`M ${LIGHT_SOURCE.x} ${LIGHT_SOURCE.y} L ${hitPoint.x} ${hitPoint.y} L ${CRYSTAL_FISH_POSITION.x} ${CRYSTAL_FISH_POSITION.y}`}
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

      {/* Normal line - Show for Step 3+ with pulse animation on Step 3 */}
      {((step >= 3 && boundaryPlaced) || (showAngles && hitPoint && normal)) && hitPoint && normal && (
        <motion.line
          x1={hitPoint.x - normal.x * 80}
          y1={hitPoint.y - normal.y * 80}
          x2={hitPoint.x + normal.x * 80}
          y2={hitPoint.y + normal.y * 80}
          stroke="#ffffff"
          strokeWidth={step === 3 ? "3" : "2"}
          strokeDasharray="6 4"
          opacity={step === 3 ? 1 : 0.8}
          initial={{ pathLength: 0 }}
          animate={step === 3 ? {
            pathLength: 1,
            opacity: [0.7, 1, 0.7],
            strokeWidth: [2, 3, 2],
          } : { pathLength: 1 }}
          transition={step === 3 ? {
            pathLength: { duration: 0.8 },
            opacity: { duration: 1.5, repeat: Infinity },
            strokeWidth: { duration: 1.5, repeat: Infinity },
          } : { duration: 0.8 }}
          style={step === 3 ? {
            filter: 'drop-shadow(0 0 10px #ffffff), drop-shadow(0 0 20px rgba(255, 255, 255, 0.6))',
          } : {}}
        />
      )}

      {/* Material labels for Step 2 - Air and Glass */}
      {step === 2 && boundaryPlaced && (
        <>
          <text
            x="50"
            y="100"
            fill="#fbbf24"
            fontSize="18"
            fontWeight="bold"
            style={{
              filter: 'drop-shadow(0 0 8px #fbbf24)',
            }}
          >
            Air (n = 1.00)
          </text>
          <text
            x="50"
            y="450"
            fill="#46D6FF"
            fontSize="18"
            fontWeight="bold"
            style={{
              filter: 'drop-shadow(0 0 8px #46D6FF)',
            }}
          >
            Glass (n = 1.50)
          </text>
        </>
      )}

      {/* Dim overlay for Step 2 - Highlight boundary only */}
      {step === 2 && boundaryPlaced && (
        <rect
          x="0"
          y="0"
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          fill="rgba(0, 0, 0, 0.6)"
          style={{ pointerEvents: 'none' }}
        />
      )}

      {/* Boundary line */}
      {(step >= 2) && boundaryPlaced && (() => {
        const pos = BOUNDARY_DROP_ZONE;
        const angleRad = (boundaryAngle * Math.PI) / 180;
        const cos = Math.cos(angleRad);
        const sin = Math.sin(angleRad);
        const halfLength = BOUNDARY_LENGTH / 2;
        
        const startX = pos.x - halfLength * cos;
        const startY = pos.y - halfLength * sin;
        const endX = pos.x + halfLength * cos;
        const endY = pos.y + halfLength * sin;
        
        return (
          <>
            {/* Enhanced glow for Step 2 - Boundary highlight */}
            {step === 2 && (
              <motion.line
                x1={startX}
                y1={startY}
                x2={endX}
                y2={endY}
                stroke="#46D6FF"
                strokeWidth="12"
                opacity={0.6}
                animate={{
                  opacity: [0.6, 1, 0.6],
                  strokeWidth: [12, 14, 12],
                }}
                transition={{
                  duration: 1,
                  repeat: Infinity,
                }}
                style={{
                  filter: 'drop-shadow(0 0 30px #46D6FF), drop-shadow(0 0 60px rgba(70, 214, 255, 0.8))',
                }}
              />
            )}
            {boundaryGlow && step !== 2 && (
              <motion.line
                x1={startX}
                y1={startY}
                x2={endX}
                y2={endY}
                stroke="#46D6FF"
                strokeWidth="8"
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
            <motion.line
              x1={startX}
              y1={startY}
              x2={endX}
              y2={endY}
              stroke="#46D6FF"
              strokeWidth={step === 2 ? "8" : "6"}
              initial={step === 2 || (step === 4 && boundaryPlaced) ? { opacity: 0, scale: 0.8 } : {}}
              animate={step === 2 ? {
                opacity: 1,
                scale: 1,
                strokeWidth: [6, 8, 6],
              } : step === 4 && boundaryPlaced ? {
                opacity: 1,
                scale: 1,
              } : {}}
              transition={{ 
                duration: step === 2 ? 0.5 : 0.5,
                type: 'spring',
                stiffness: 200,
                repeat: step === 2 ? Infinity : 0,
              }}
              style={{
                filter: step === 2 
                  ? 'drop-shadow(0 0 25px #46D6FF), drop-shadow(0 0 50px rgba(70, 214, 255, 0.8))'
                  : 'drop-shadow(0 0 15px #46D6FF), drop-shadow(0 0 30px rgba(70, 214, 255, 0.4))',
              }}
            />
          </>
        );
      })()}

      {/* Normal line for Step 2 - shows reference line */}
      {step === 2 && hitPoint && normal && (
        <motion.line
          x1={hitPoint.x - normal.x * 60}
          y1={hitPoint.y - normal.y * 60}
          x2={hitPoint.x + normal.x * 60}
          y2={hitPoint.y + normal.y * 60}
          stroke="#ffffff"
          strokeWidth="2"
          strokeDasharray="6 4"
          opacity={0.7}
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 0.7 }}
          transition={{ delay: 1.2, duration: 0.5 }}
          style={{
            filter: 'drop-shadow(0 0 4px rgba(255, 255, 255, 0.4))',
          }}
        />
      )}

      {/* Glowing refraction point for Step 2 */}
      {step === 2 && hitPoint && beamProgress > 0.4 && (
        <motion.circle
          cx={hitPoint.x}
          cy={hitPoint.y}
          r="12"
          fill="#46D6FF"
          initial={{ opacity: 0, scale: 0 }}
          animate={{
            opacity: [0, 1, 0.9, 1],
            scale: [0, 1.6, 1.4, 1.6],
          }}
          transition={{
            duration: 1.5,
            delay: 1.5,
            repeat: Infinity,
            repeatDelay: 0.5,
          }}
          style={{
            filter: 'drop-shadow(0 0 25px #46D6FF), drop-shadow(0 0 50px rgba(70, 214, 255, 0.7))',
          }}
        />
      )}

      {/* Bending highlight for Step 4 - shows where refraction occurs */}
      {step === 4 && showBendingHighlight && hitPoint && (
        <>
          <motion.circle
            cx={hitPoint.x}
            cy={hitPoint.y}
            r="20"
            fill="none"
            stroke="#a855f7"
            strokeWidth="3"
            initial={{ opacity: 0, scale: 0, r: 0 }}
            animate={{
              opacity: [0, 1, 0.8, 0],
              scale: [0, 1.5, 2, 2.5],
              r: [0, 20, 30, 40],
            }}
            transition={{
              duration: 0.6,
              ease: 'easeOut',
            }}
            style={{
              filter: 'drop-shadow(0 0 20px rgba(168, 85, 247, 1))',
            }}
          />
          <motion.text
            x={hitPoint.x}
            y={hitPoint.y - 35}
            fill="#a855f7"
            fontSize="14"
            fontWeight="bold"
            textAnchor="middle"
            initial={{ opacity: 0, y: hitPoint.y - 25 }}
            animate={{
              opacity: [0, 1, 1, 0],
              y: [hitPoint.y - 25, hitPoint.y - 35, hitPoint.y - 35, hitPoint.y - 45],
            }}
            transition={{
              duration: 0.6,
              ease: 'easeOut',
            }}
            style={{
              textShadow: '0 0 10px rgba(168, 85, 247, 1), 0 0 20px rgba(168, 85, 247, 0.8)',
            }}
          >
            Bending increases here
          </motion.text>
        </>
      )}

      {/* Beam */}
      {beamProgress > 0 && (
        <>
          {/* Incident beam (yellow) */}
          {beamPath.length > 0 && (
            <motion.line
              x1={beamPath[0].x}
              y1={beamPath[0].y}
              x2={beamPath[1].x}
              y2={beamPath[1].y}
              stroke="#fbbf24"
              strokeWidth={step === 2 ? "4" : "6"}
              strokeLinecap="round"
              initial={{ pathLength: 0 }}
              animate={{ 
                pathLength: beamProgress < 0.5 ? beamProgress * 2 : 1 
              }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              style={{
                filter: 'drop-shadow(0 0 10px #fbbf24), drop-shadow(0 0 20px rgba(251, 191, 36, 0.4))',
              }}
            />
          )}
          
          {/* Refracted/Reflected beam (cyan or yellow for TIR) */}
          {beamPath.length > 2 && (
            <motion.line
              x1={beamPath[1].x}
              y1={beamPath[1].y}
              x2={beamPath[2].x}
              y2={beamPath[2].y}
              stroke={isTIR ? "#fbbf24" : "#46D6FF"}
              strokeWidth={step === 2 ? "4" : "6"}
              strokeLinecap="round"
              strokeDasharray={isTIR ? "8 4" : "none"}
              initial={{ pathLength: 0 }}
              animate={{ 
                pathLength: beamProgress > 0.5 ? (beamProgress - 0.5) * 2 : 0
              }}
              transition={{ duration: 0.6, ease: "easeOut" }}
              style={{
                filter: isTIR 
                  ? 'drop-shadow(0 0 10px #fbbf24), drop-shadow(0 0 20px rgba(251, 191, 36, 0.4))'
                  : 'drop-shadow(0 0 10px #46D6FF), drop-shadow(0 0 20px rgba(70, 214, 255, 0.4))',
              }}
            />
          )}
        </>
      )}

      {/* Angle arcs (Step 6+) */}
      {showAngles && hitPoint && normal && incidentDir && refractedDir && thetaI > 0 && !isTIR && (() => {
        const normalAngle = Math.atan2(normal.y, normal.x);
        const arcRadius = 35;
        
        // Incident arc (air side, opposite to normal)
        const incidentArcPath = drawAngleArc(
          hitPoint,
          normalAngle,
          (thetaI * Math.PI) / 180,
          -1,
          arcRadius
        );
        
        // Refracted arc (water side, same side as normal)
        const refractedArcPath = drawAngleArc(
          hitPoint,
          normalAngle,
          (thetaR * Math.PI) / 180,
          1,
          arcRadius
        );
        
        // Label positions
        const label1Angle = normalAngle - (thetaI * Math.PI) / 180 / 2;
        const label2Angle = normalAngle + (thetaR * Math.PI) / 180 / 2;
        const label1Pos = {
          x: hitPoint.x + (arcRadius + 15) * Math.cos(label1Angle),
          y: hitPoint.y + (arcRadius + 15) * Math.sin(label1Angle),
        };
        const label2Pos = {
          x: hitPoint.x + (arcRadius + 15) * Math.cos(label2Angle),
          y: hitPoint.y + (arcRadius + 15) * Math.sin(label2Angle),
        };
        
        return (
          <>
            <motion.path
              d={incidentArcPath}
              stroke="#fbbf24"
              strokeWidth="3"
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8, delay: 0.5 }}
              style={{
                filter: 'drop-shadow(0 0 8px #fbbf24)',
              }}
            />
            <motion.path
              d={refractedArcPath}
              stroke="#46D6FF"
              strokeWidth="3"
              fill="none"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 0.8, delay: 0.7 }}
              style={{
                filter: 'drop-shadow(0 0 8px #46D6FF)',
              }}
            />
            <motion.text
              x={label1Pos.x}
              y={label1Pos.y}
              fill="#fbbf24"
              fontSize="16"
              fontWeight="bold"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              style={{
                filter: 'drop-shadow(0 0 8px #fbbf24)',
                textAnchor: 'middle',
              }}
            >
              θᵢ = {Math.round(thetaI)}°
            </motion.text>
            <motion.text
              x={label2Pos.x}
              y={label2Pos.y}
              fill="#46D6FF"
              fontSize="16"
              fontWeight="bold"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1.2 }}
              style={{
                filter: 'drop-shadow(0 0 8px #46D6FF)',
                textAnchor: 'middle',
              }}
            >
              θᵣ = {Math.round(thetaR)}°
            </motion.text>
          </>
        );
      })()}

      {/* Medium labels (Step 6+) */}
      {showAngles && hitPoint && normal && (
        <>
          <text
            x={hitPoint.x - normal.x * 100}
            y={hitPoint.y - normal.y * 100}
            fill="#fbbf24"
            fontSize="14"
            fontWeight="bold"
            textAnchor="middle"
            style={{
              filter: 'drop-shadow(0 0 8px #fbbf24)',
            }}
          >
            Air (n₁ = {n1.toFixed(2)})
          </text>
          <text
            x={hitPoint.x + normal.x * 100}
            y={hitPoint.y + normal.y * 100}
            fill="#46D6FF"
            fontSize="14"
            fontWeight="bold"
            textAnchor="middle"
            style={{
              filter: 'drop-shadow(0 0 8px #46D6FF)',
            }}
          >
            Glass (n₂ = {n2.toFixed(2)})
          </text>
        </>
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
    {/* Crystal Fish */}
    {showFish && step >= 10 && (
      <div
        className="absolute pointer-events-none"
        style={{
          left: `${CRYSTAL_FISH_POSITION.x - 32}px`,
          top: `${CRYSTAL_FISH_POSITION.y - 32}px`,
          width: '64px',
          height: '64px',
        }}
      >
        <CrystalBat
          position={{ x: 32, y: 32 }}
          isHit={fishHit}
          onHitComplete={() => {}}
          levelId={3}
          hp={1}
          initialX={32}
          showWeaknessBadge={false}
        />
      </div>
    )}
    </>
  );
}

export function RefractionTutorial({ onComplete, onSkip, forceShow = false }: RefractionTutorialProps) {
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [beamProgress, setBeamProgress] = useState(0);
  const [boundaryPosition, setBoundaryPosition] = useState<Point>({ x: 150, y: 150 });
  const [boundaryAngle, setBoundaryAngle] = useState(0);
  const [boundaryPlaced, setBoundaryPlaced] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [showGhostPath, setShowGhostPath] = useState(false);
  const [showAngles, setShowAngles] = useState(false);
  const [showFish, setShowFish] = useState(false);
  const [canProceed, setCanProceed] = useState(false);
  const [particles, setParticles] = useState<Array<{ id: number; x: number; y: number; vx: number; vy: number }>>([]);
  const [fishHit, setFishHit] = useState(false);
  const [boundaryGlow, setBoundaryGlow] = useState(false);
  const [dragTrail, setDragTrail] = useState<Point[]>([]);
  const [selectedBoundaryId, setSelectedBoundaryId] = useState<string | null>(null);
  const [elements, setElements] = useState<OpticalElement[]>([]); // Game-like element management
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [n1, setN1] = useState(N_AIR);
  const [n2, setN2] = useState(N_GLASS);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [showReinforcement, setShowReinforcement] = useState(false);
  const [showBendingHighlight, setShowBendingHighlight] = useState(false);
  const [predictBeamResult, setPredictBeamResult] = useState<SimulationResult | null>(null); // For Step 4 beam rendering
  
  const canvasRef = useRef<HTMLDivElement>(null);
  const beamAnimationRef = useRef<number | null>(null);
  
  // Game-like light source and target
  const lightSource: PhysicsPoint = { x: LIGHT_SOURCE.x, y: LIGHT_SOURCE.y };
  const target: PhysicsPoint = { x: CANVAS_WIDTH - 100, y: CANVAS_HEIGHT / 2 };
  
  // Calculate beam path for Step 4 in predict mode (tutorial-only)
  useEffect(() => {
    if (currentStep === 4 && elements.length > 0) {
      const result = simulateLightPath(
        lightSource,
        { x: 1, y: 0 },
        elements,
        target,
        15,
        CANVAS_WIDTH,
        CANVAS_HEIGHT,
        3
      );
      setPredictBeamResult(result);
    } else {
      setPredictBeamResult(null);
    }
  }, [currentStep, elements, lightSource, target]);
  
  // Game-like handlers
  const handleAddElement = useCallback((element: OpticalElement) => {
    // For step 4, snap to drop zone
    const finalPosition = currentStep === 4 ? BOUNDARY_DROP_ZONE : element.position;
    const newElement: OpticalElement = {
      ...element,
      position: finalPosition,
      properties: {
        ...element.properties,
        refractiveIndex: element.properties?.refractiveIndex ?? n2,
        width: element.type === 'lens' ? 140 : element.properties?.width,
        height: element.type === 'lens' ? 28 : element.properties?.height,
      }
    };
    
    setElements((prev) => [...prev, newElement]);
    setSelectedElementId(newElement.id);
    setBoundaryPlaced(true);
    setHasInteracted(true);
    
    // Show reinforcement message for Step 4
    if (currentStep === 4) {
      setShowReinforcement(true);
      setTimeout(() => setShowReinforcement(false), 2000);
      setTimeout(() => setCanProceed(true), 1000);
    }
    
    if (!isSoundMuted()) {
      playClick();
      playPop();
      playMirrorClick();
    }
  }, [currentStep, n2]);

  const handleUpdateElement = useCallback((id: string, updates: Partial<OpticalElement>) => {
    setElements((prev) => 
      prev.map(el => {
        if (el.id === id) {
          const updated = { ...el, ...updates };
          // Update refractive index in properties if n2 changes
          if (updates.properties?.refractiveIndex !== undefined) {
            updated.properties = { ...updated.properties, refractiveIndex: updates.properties.refractiveIndex };
          }
          return updated;
        }
        return el;
      })
    );
  }, []);

  const handleRemoveElement = useCallback((id: string) => {
    setElements((prev) => prev.filter(el => el.id !== id));
    if (selectedElementId === id) {
      setSelectedElementId(null);
    }
  }, [selectedElementId]);

  const handleSelectElement = useCallback((id: string) => {
    setSelectedElementId(id);
    if (!isSoundMuted()) playClick();
  }, []);

  // Animate beam progress
  const animateBeamProgress = useCallback((duration: number = 1500) => {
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

  // Wire showAngles to step 5 only (Snell's Law)
  useEffect(() => {
    setShowAngles(currentStep === 5);
  }, [currentStep]);

  // Step initialization effects
  useEffect(() => {
    if (currentStep === 1) {
      // Step 1: Concept-only - Show boundary and animate beam automatically
      setBoundaryPlaced(true);
      setBoundaryPosition(BOUNDARY_DROP_ZONE);
      setBoundaryAngle(0);
      setN2(N_GLASS);
      setShowAngles(false);
      setBeamProgress(0);
      // Auto-animate the beam after a short delay
      setTimeout(() => {
        animateBeamProgress(2000); // Slow, smooth animation
        setTimeout(() => setCanProceed(true), 2500);
      }, 800);
    }
  }, [currentStep, animateBeamProgress]);

  useEffect(() => {
    if (currentStep === 2) {
      // Step 2: Highlight the Boundary - Show boundary line with everything else dimmed
      setBoundaryPlaced(true);
      setBoundaryPosition(BOUNDARY_DROP_ZONE);
      setBoundaryAngle(0);
      setN2(N_GLASS);
      setShowAngles(false);
      setTimeout(() => {
        animateBeamProgress(1500);
        setTimeout(() => setCanProceed(true), 3000);
      }, 500);
    }
  }, [currentStep, animateBeamProgress]);

  useEffect(() => {
    if (currentStep === 3) {
      // Step 3: The Normal Line - Show normal line with pulse animation
      setBoundaryPlaced(true);
      setBoundaryPosition(BOUNDARY_DROP_ZONE);
      setBoundaryAngle(0);
      setN2(N_GLASS);
      setShowAngles(false);
      setTimeout(() => {
        animateBeamProgress(1500);
        setTimeout(() => setCanProceed(true), 2500);
      }, 500);
    }
  }, [currentStep, animateBeamProgress]);

  useEffect(() => {
    if (currentStep === 4) {
      // Step 4: Drag and Drop Lens - Start with no elements
      setElements([]);
      setSelectedElementId(null);
      setBoundaryPlaced(false);
      setBoundaryPosition({ x: CANVAS_WIDTH / 2, y: CANVAS_HEIGHT / 2 });
      setBoundaryAngle(0);
      setN2(N_GLASS);
      setShowAngles(false);
      setBeamProgress(0);
      setHasInteracted(false);
      setShowReinforcement(false);
      setShowBendingHighlight(false);
      setCanProceed(false);
    }
  }, [currentStep]);
  
  // Update element refractive index when n2 changes
  useEffect(() => {
    if (currentStep === 4 && elements.length > 0) {
      setElements((prev) => 
        prev.map(el => ({
          ...el,
          properties: {
            ...el.properties,
            refractiveIndex: n2,
          }
        }))
      );
    }
  }, [n2, currentStep]);

  useEffect(() => {
    if (currentStep === 5) {
      // Step 5: Predict Phase - Show predict phase, disable launch button
      setBoundaryPlaced(true);
      setBoundaryPosition(BOUNDARY_DROP_ZONE);
      setBoundaryAngle(0);
      setN2(N_GLASS);
      setShowAngles(false);
      setCanProceed(true); // Allow proceeding after reading
    }
  }, [currentStep]);

  useEffect(() => {
    if (currentStep === 6) {
      // Step 6: Simulate - Show beam launching with Snell's Law mention
      setBoundaryPlaced(true);
      setBoundaryPosition(BOUNDARY_DROP_ZONE);
      setBoundaryAngle(0);
      setN2(N_GLASS);
      setShowAngles(false);
      setTimeout(() => {
        animateBeamProgress(1500);
        setTimeout(() => setCanProceed(true), 2500);
      }, 500);
    }
  }, [currentStep, animateBeamProgress]);

  useEffect(() => {
    if (currentStep === 7) {
      // Step 7: Compare - Highlight angles in stats
      setBoundaryPlaced(true);
      setBoundaryPosition(BOUNDARY_DROP_ZONE);
      setBoundaryAngle(0);
      setN2(N_GLASS);
      setShowAngles(true);
      setTimeout(() => {
        animateBeamProgress(1500);
        setTimeout(() => setCanProceed(true), 2500);
      }, 500);
    }
  }, [currentStep, animateBeamProgress]);

  useEffect(() => {
    if (currentStep === 8) {
      // Step 8: Reflection vs Refraction - Show comparison
      setBoundaryPlaced(true);
      setBoundaryPosition(BOUNDARY_DROP_ZONE);
      setBoundaryAngle(0);
      setN2(N_GLASS);
      setShowAngles(false);
      setTimeout(() => {
        animateBeamProgress(1500);
        setTimeout(() => setCanProceed(true), 3000);
      }, 500);
    }
  }, [currentStep, animateBeamProgress]);


  const handleBoundaryDrag = useCallback((e: React.MouseEvent | MouseEvent) => {
    if (currentStep !== 4 || boundaryPlaced || !isDragging) return;
    
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;

    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setBoundaryPosition({ x, y });
    
    setDragTrail(prev => [...prev.slice(-5), { x, y }]);

    const dx = x - BOUNDARY_DROP_ZONE.x;
    const dy = y - BOUNDARY_DROP_ZONE.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance < 60) {
      setBoundaryPosition(BOUNDARY_DROP_ZONE);
      setBoundaryPlaced(true);
      setIsDragging(false);
      setDragTrail([]);
      if (!isSoundMuted()) {
        playClick();
        playPop();
        playMirrorClick();
      }
      setTimeout(() => {
        animateBeamProgress(1500);
        setTimeout(() => {
          setBoundaryGlow(true);
          setTimeout(() => {
            setBoundaryGlow(false);
            if (currentStep === 4) {
              setTimeout(() => setCanProceed(true), 1000);
            } else {
              setTimeout(() => setCanProceed(true), 500);
            }
          }, 800);
        }, 300);
      }, 200);
    }
  }, [currentStep, boundaryPlaced, isDragging, animateBeamProgress]);

  useEffect(() => {
    if (isDragging && currentStep === 4) {
      const handleMove = (e: MouseEvent) => handleBoundaryDrag(e);
      const handleUp = () => setIsDragging(false);
      document.addEventListener('mousemove', handleMove);
      document.addEventListener('mouseup', handleUp);
      return () => {
        document.removeEventListener('mousemove', handleMove);
        document.removeEventListener('mouseup', handleUp);
      };
    }
  }, [isDragging, currentStep, handleBoundaryDrag]);

  const getStepText = (): { title: string; luminaMessage: string; formula?: string; note?: string; clearAllMessage?: string; hint?: string } => {
    switch (currentStep) {
      case 1:
        return {
          title: "Welcome to Refraction Lab!",
          luminaMessage: "", // No Lumina message for Step 1 - text boxes handle it
        };
      case 2:
        return {
          title: "Refractive Index: The Bending Power",
          luminaMessage: "Each material has a refractive index (n).\n\nHigher n = More bending!\n\nWatch how Air (n=1.00), Water (n=1.33), Glass (n=1.50), and Diamond (n=2.42) bend light differently.",
        };
      case 3:
        return {
          title: "Explore Your Interactive Workspace",
          luminaMessage: "Just like reflection, refraction angles are measured from the normal line, not from the surface.",
        };
      case 4:
        return {
          title: "Refractive Index (n)",
          luminaMessage: "The refractive index tells us how much light bends.\n\nHigher n → stronger bending.",
        };
      case 5:
        return {
          title: "Predict the Bending",
          luminaMessage: "Before launching the beam, predict how the light will bend when it enters the material.",
          hint: "Higher refractive index bends light closer to the normal.",
        };
      case 6:
        return {
          title: "Simulate",
          luminaMessage: "This bending follows Snell's Law — no formula needed yet.",
        };
      case 7:
        return {
          title: "Compare the Angles",
          luminaMessage: "Notice how the refracted angle changes when light enters a new material.",
        };
      case 8:
        return {
          title: "Reflection vs Refraction",
          luminaMessage: "Reflection bounces light back.\n\nRefraction bends light forward into a new material.",
        };
      default:
        return { title: "", luminaMessage: "" };
    }
  };

  const nextStep = () => {
    if (!canProceed && currentStep !== 4 && currentStep !== 5 && currentStep !== 6) return;
    if (currentStep < 8) {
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
      <div className="fixed inset-0 z-[200] bg-gradient-to-br from-[#0B0C20] via-indigo-950 to-purple-950" style={{ minHeight: '100vh' }}>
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
          /* Welcome steps - centered like story screen */
          <div className="relative z-10 h-screen flex flex-col items-center justify-between px-4 text-center" style={{ pointerEvents: 'auto' }}>
            <div className="w-full max-w-5xl space-y-1 flex flex-col items-center flex-1 justify-start pt-4">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentStep}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ duration: 0.5 }}
                  className="space-y-1 w-full flex flex-col items-center"
                >
                  {/* Medium Animated Lumina Character */}
                  <div className="flex justify-center mb-0">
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
                      <Lumina size="medium" animated={true} />
                    </motion.div>
                  </div>

                  {/* Enhanced Glowing Title with Animation */}
                  <motion.div className="relative mb-1 w-full">
                    {/* Decorative elements around title */}
                    <motion.div
                      className="absolute -left-8 top-1/2 transform -translate-y-1/2"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5, duration: 0.6 }}
                    >
                      <Sparkles className="w-6 h-6 text-cyan-400" style={{ filter: 'drop-shadow(0 0 10px rgba(34, 211, 238, 0.9))' }} />
                    </motion.div>
                    <motion.div
                      className="absolute -right-8 top-1/2 transform -translate-y-1/2"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.5, duration: 0.6 }}
                    >
                      <Sparkles className="w-6 h-6 text-purple-400" style={{ filter: 'drop-shadow(0 0 10px rgba(168, 85, 247, 0.9))' }} />
                    </motion.div>
                    
                    <motion.h3 
                      className="text-5xl md:text-7xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-300 via-blue-300 to-purple-300 mb-2 relative"
                      initial={{ opacity: 0, y: -30 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4, duration: 0.6 }}
                      style={{
                        textShadow: '0 0 40px rgba(34, 211, 238, 0.8), 0 0 80px rgba(34, 211, 238, 0.4)',
                        filter: 'drop-shadow(0 0 20px rgba(34, 211, 238, 0.6))',
                      }}
                    >
                      <motion.span
                        animate={{
                          backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                        }}
                        transition={{
                          duration: 5,
                          repeat: Infinity,
                          ease: 'linear',
                        }}
                        style={{
                          background: 'linear-gradient(90deg, #67e8f9 0%, #3b82f6 25%, #a855f7 50%, #3b82f6 75%, #67e8f9 100%)',
                          backgroundSize: '200% 100%',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                          backgroundClip: 'text',
                        }}
                      >
                        {getStepText().title}
                      </motion.span>
                    </motion.h3>
                    
                    {/* Animated underline */}
                    <motion.div
                      className="h-0.5 mx-auto mt-1"
                      initial={{ width: 0 }}
                      animate={{ width: '60%' }}
                      transition={{ delay: 0.8, duration: 0.8, ease: 'easeOut' }}
                      style={{
                        background: 'linear-gradient(90deg, transparent, rgba(34, 211, 238, 0.8), rgba(168, 85, 247, 0.8), rgba(34, 211, 238, 0.8), transparent)',
                        boxShadow: '0 0 20px rgba(34, 211, 238, 0.6), 0 0 40px rgba(168, 85, 247, 0.4)',
                      }}
                    />
                  </motion.div>

                  {/* Animated Subtitle - Hidden for Step 1 and Step 2 */}
                  {currentStep !== 1 && currentStep !== 2 && (
                    <motion.p 
                      className="text-sm md:text-base text-slate-200/85 leading-relaxed max-w-3xl mx-auto px-4"
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.6, duration: 0.6 }}
                      style={{
                        textShadow: '0 0 10px rgba(34, 211, 238, 0.3), 0 2px 4px rgba(0, 0, 0, 0.3)',
                        letterSpacing: '0.3px',
                      }}
                      dangerouslySetInnerHTML={{
                        __html: getStepText().luminaMessage.replace(/\*\*(.*?)\*\*/g, '<span class="font-bold text-cyan-300" style="text-shadow: 0 0 12px rgba(34, 211, 238, 0.8);">$1</span>')
                      }}
                    />
                  )}

                  {/* Step 1 Enhanced Text Boxes - Rendered here in centered layout */}
                  {currentStep === 1 && (
                    <motion.div 
                      className="w-full mt-1 flex justify-center"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.6 }}
                    >
                      <Step1TextBoxes />
                    </motion.div>
                  )}

                  {/* Step 2 Text Boxes */}
                  {currentStep === 2 && (
                    <motion.div 
                      className="w-full mt-0.5 flex justify-center"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.6 }}
                    >
                      <Step2TextBox />
                    </motion.div>
                  )}

                  {/* Preview Animation - Light Beam & Boundary (Step 1) */}
                  {currentStep === 1 && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.8, duration: 0.5 }}
                      className="relative mx-auto mt-1"
                      style={{ width: '750px', height: '375px' }}
                    >
                      <svg width="750" height="375" viewBox="0 0 600 300" preserveAspectRatio="xMidYMid meet" className="absolute inset-0">
                        <defs>
                          {/* Gradient for background regions */}
                          <linearGradient id="airGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="rgba(34, 211, 238, 0.08)" />
                            <stop offset="100%" stopColor="rgba(34, 211, 238, 0.02)" />
                          </linearGradient>
                          <linearGradient id="glassGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                            <stop offset="0%" stopColor="rgba(70, 214, 255, 0.15)" />
                            <stop offset="100%" stopColor="rgba(70, 214, 255, 0.05)" />
                          </linearGradient>
                          {/* Ripple gradient for boundary effect */}
                          <linearGradient id="rippleGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                            <stop offset="0%" stopColor="rgba(70, 214, 255, 0)" />
                            <stop offset="50%" stopColor="rgba(70, 214, 255, 0.8)" />
                            <stop offset="100%" stopColor="rgba(70, 214, 255, 0)" />
                          </linearGradient>
                          {/* Enhanced arrowhead markers - polished and visible */}
                          <marker
                            id="arrowhead-yellow"
                            markerWidth="12"
                            markerHeight="12"
                            refX="10"
                            refY="3"
                            orient="auto"
                            markerUnits="userSpaceOnUse"
                          >
                            <polygon points="0 1.5, 10 3, 0 4.5" fill="#fbbf24" stroke="#fbbf24" strokeWidth="0.3" style={{ filter: 'drop-shadow(0 0 4px #fbbf24)' }} />
                          </marker>
                          <marker
                            id="arrowhead-cyan"
                            markerWidth="12"
                            markerHeight="12"
                            refX="10"
                            refY="3"
                            orient="auto"
                            markerUnits="userSpaceOnUse"
                          >
                            <polygon points="0 1.5, 10 3, 0 4.5" fill="#46D6FF" stroke="#46D6FF" strokeWidth="0.3" style={{ filter: 'drop-shadow(0 0 4px #46D6FF)' }} />
                          </marker>
                        </defs>
                        
                        {/* Background regions with gradient - Air (top) and Glass (bottom) */}
                        <rect x="0" y="0" width="600" height="150" fill="url(#airGradient)" />
                        <rect x="0" y="150" width="600" height="150" fill="url(#glassGradient)" />
                        
                        {/* Subtle ambient dots */}
                        {[...Array(8)].map((_, i) => (
                          <circle
                            key={`dot-${i}`}
                            cx={50 + (i % 4) * 150}
                            cy={30 + Math.floor(i / 4) * 120}
                            r="2"
                            fill="rgba(34, 211, 238, 0.3)"
                            opacity={0.4}
                          />
                        ))}
                        {[...Array(8)].map((_, i) => (
                          <circle
                            key={`dot-glass-${i}`}
                            cx={50 + (i % 4) * 150}
                            cy={180 + Math.floor(i / 4) * 120}
                            r="2"
                            fill="rgba(70, 214, 255, 0.3)"
                            opacity={0.4}
                          />
                        ))}
                        
                        {/* Medium labels - larger and clearer for Grade 8 students */}
                        <text
                          x="15"
                          y="40"
                          fill="#fbbf24"
                          fontSize="20"
                          fontWeight="bold"
                          style={{
                            filter: 'drop-shadow(0 0 10px #fbbf24)',
                          }}
                        >
                          Air (n = 1.00)
                        </text>
                        <text
                          x="30"
                          y="240"
                          fill="#46D6FF"
                          fontSize="20"
                          fontWeight="bold"
                          style={{
                            filter: 'drop-shadow(0 0 10px #46D6FF)',
                          }}
                        >
                          Glass (n = 1.50)
                        </text>
                        {/* Visual indicator arrows showing direction of change */}
                        <motion.path
                          d="M 180 30 L 200 30 L 195 25 M 200 30 L 195 35"
                          stroke="#fbbf24"
                          strokeWidth="3"
                          fill="none"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 0.6 }}
                          transition={{ delay: 2.6, duration: 0.5 }}
                          style={{
                            filter: 'drop-shadow(0 0 5px #fbbf24)',
                          }}
                        />
                        <motion.path
                          d="M 200 250 L 220 250 L 215 245 M 220 250 L 215 255"
                          stroke="#46D6FF"
                          strokeWidth="3"
                          fill="none"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 0.6 }}
                          transition={{ delay: 2.7, duration: 0.5 }}
                          style={{
                            filter: 'drop-shadow(0 0 5px #46D6FF)',
                          }}
                        />
                        
                        {/* Ripple/distortion effect at boundary - animated shimmer */}
                        <motion.rect
                          x="0"
                          y="148"
                          width="600"
                          height="4"
                          fill="url(#rippleGradient)"
                          opacity="0.6"
                          initial={{ opacity: 0 }}
                          animate={{
                            opacity: [0, 0.6, 0.4, 0.6],
                            x: [0, 5, -5, 0],
                          }}
                          transition={{
                            duration: 2,
                            delay: 2,
                            repeat: Infinity,
                            repeatDelay: 0.5,
                          }}
                          style={{
                            filter: 'blur(1px)',
                          }}
                        />
                        
                        {/* Horizontal boundary line - Enhanced glow for material separation */}
                        <motion.line
                          x1="0"
                          y1="150"
                          x2="600"
                          y2="150"
                          stroke="#46D6FF"
                          strokeWidth="7"
                          strokeLinecap="round"
                          initial={{ opacity: 0, scaleX: 0 }}
                          animate={{ opacity: 1, scaleX: 1 }}
                          transition={{ delay: 2, duration: 0.5 }}
                          style={{
                            filter: 'drop-shadow(0 0 25px #46D6FF) drop-shadow(0 0 50px rgba(70, 214, 255, 0.8)) drop-shadow(0 0 75px rgba(70, 214, 255, 0.5))',
                          }}
                        />
                        {/* White glow layer for boundary - emphasizes material change */}
                        <motion.line
                          x1="0"
                          y1="150"
                          x2="600"
                          y2="150"
                          stroke="#ffffff"
                          strokeWidth="3"
                          strokeOpacity="0.4"
                          strokeLinecap="round"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 0.4 }}
                          transition={{ delay: 2.05, duration: 0.3 }}
                          style={{
                            filter: 'drop-shadow(0 0 8px rgba(255, 255, 255, 0.6))',
                          }}
                        />
                        {/* Additional boundary highlight for clarity */}
                        <motion.line
                          x1="0"
                          y1="150"
                          x2="600"
                          y2="150"
                          stroke="#46D6FF"
                          strokeWidth="2"
                          strokeOpacity="0.3"
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 0.3 }}
                          transition={{ delay: 2.1, duration: 0.3 }}
                        />
                        
                        {/* Incident ray (yellow) - Enhanced and polished */}
                        <motion.line
                          x1="50"
                          y1="80"
                          x2="280"
                          y2="150"
                          stroke="#fbbf24"
                          strokeWidth="5.5"
                          strokeLinecap="round"
                          markerEnd="url(#arrowhead-yellow)"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ 
                            pathLength: [0, 1, 1, 1, 1, 0],
                            opacity: [0, 1, 1, 1, 1, 0]
                          }}
                          transition={{ 
                            pathLength: { duration: 8, repeat: Infinity, repeatDelay: 3, ease: "easeInOut", times: [0, 0.2, 0.4, 0.6, 0.8, 1] },
                            opacity: { duration: 8, repeat: Infinity, repeatDelay: 3, times: [0, 0.2, 0.4, 0.6, 0.8, 1] }
                          }}
                          style={{
                            filter: 'drop-shadow(0 0 12px #fbbf24) drop-shadow(0 0 24px rgba(251, 191, 36, 0.5))',
                          }}
                        />
                        
                        {/* Normal line (dashed, vertical at intersection point) - Slow animation */}
                        <motion.line
                          x1="280"
                          y1="80"
                          x2="280"
                          y2="220"
                          stroke="#ffffff"
                          strokeWidth="2.5"
                          strokeDasharray="6 4"
                          opacity={0.6}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [0, 0.6, 0.6, 0.6, 0.6, 0] }}
                          transition={{ 
                            duration: 8, 
                            repeat: Infinity, 
                            repeatDelay: 3,
                            delay: 2,
                            times: [0, 0.2, 0.4, 0.6, 0.8, 1]
                          }}
                          style={{
                            filter: 'drop-shadow(0 0 6px rgba(255, 255, 255, 0.5))',
                          }}
                        />
                        
                        {/* Refracted ray (cyan) - Enhanced and polished */}
                        <motion.line
                          x1="280"
                          y1="150"
                          x2="420"
                          y2="210"
                          stroke="#46D6FF"
                          strokeWidth="6.5"
                          strokeLinecap="round"
                          markerEnd="url(#arrowhead-cyan)"
                          initial={{ pathLength: 0, opacity: 0 }}
                          animate={{ 
                            pathLength: [0, 0, 1, 1, 1, 1, 0],
                            opacity: [0, 0, 1, 1, 1, 1, 0]
                          }}
                          transition={{ 
                            pathLength: { duration: 8, repeat: Infinity, repeatDelay: 3, ease: "easeInOut", times: [0, 0.25, 0.35, 0.5, 0.65, 0.75, 1] },
                            opacity: { duration: 8, repeat: Infinity, repeatDelay: 3, times: [0, 0.25, 0.35, 0.5, 0.65, 0.75, 1] }
                          }}
                          style={{
                            filter: 'drop-shadow(0 0 16px #46D6FF) drop-shadow(0 0 32px rgba(70, 214, 255, 0.7)) drop-shadow(0 0 48px rgba(70, 214, 255, 0.4))',
                          }}
                        />
                        
                        {/* Intersection point - Enhanced highlight */}
                        <motion.circle
                          cx="280"
                          cy="150"
                          r="8"
                          fill="#46D6FF"
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{
                            opacity: [0, 1, 1, 1, 1, 0],
                            scale: [0, 1.3, 1.15, 1, 1, 0]
                          }}
                          transition={{
                            duration: 8,
                            repeat: Infinity,
                            repeatDelay: 3,
                            delay: 2.5,
                            times: [0, 0.25, 0.35, 0.5, 0.65, 1]
                          }}
                          style={{
                            filter: 'drop-shadow(0 0 15px #46D6FF) drop-shadow(0 0 30px rgba(70, 214, 255, 0.9)) drop-shadow(0 0 45px rgba(70, 214, 255, 0.6))',
                          }}
                        />
                        {/* Outer glow ring for intersection */}
                        <motion.circle
                          cx="280"
                          cy="150"
                          r="12"
                          fill="none"
                          stroke="#46D6FF"
                          strokeWidth="1.5"
                          strokeOpacity="0.4"
                          initial={{ opacity: 0, scale: 0 }}
                          animate={{
                            opacity: [0, 0.4, 0.4, 0.4, 0.4, 0],
                            scale: [0, 1.2, 1.1, 1, 1, 0]
                          }}
                          transition={{
                            duration: 8,
                            repeat: Infinity,
                            repeatDelay: 3,
                            delay: 2.5,
                            times: [0, 0.25, 0.35, 0.5, 0.65, 1]
                          }}
                          style={{
                            filter: 'drop-shadow(0 0 10px rgba(70, 214, 255, 0.6))',
                          }}
                        />
                      </svg>
                    </motion.div>
                  )}

                  {/* Step 2 - Dedicated Boundary Visualization - Centered */}
                  {currentStep === 2 && (
                    <motion.div
                      className="w-full mt-0 flex justify-center items-center"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: 0.8 }}
                    >
                      <Step2Visualization />
                    </motion.div>
                  )}

                </motion.div>
              </AnimatePresence>
            </div>
              
            {/* Navigation buttons - at bottom */}
            <motion.div 
              className="flex justify-center items-center gap-4 pb-4 w-full"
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
                  disabled={!canProceed || (currentStep === 4 && !hasInteracted)}
                  variant="outline"
                  className={`bg-slate-800/50 border-cyan-500/50 text-cyan-300 hover:bg-cyan-900/30 px-6 py-3 disabled:opacity-50 disabled:cursor-not-allowed transition-all ${
                    currentStep === 4 && hasInteracted ? 'shadow-[0_0_25px_rgba(168,85,247,0.8),0_0_50px_rgba(244,114,182,0.6)]' : ''
                  }`}
                >
                  Next
                </Button>
              </motion.div>
              
              {/* Progress dots */}
              <motion.div 
                className="flex justify-center gap-2 pb-4 flex-wrap"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 1.2 }}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((step) => (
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
        ) : (
          /* Other steps - game layout */
            <div className={`relative z-10 w-full max-w-7xl mx-auto h-full flex flex-col ${currentStep === 3 ? 'p-1 md:p-2' : currentStep === 4 ? 'p-1 md:p-2' : 'p-4 md:p-6'}`} style={{ pointerEvents: 'auto' }}>
            {/* Title and Subtitle */}
            <AnimatePresence mode="wait">
              <motion.div
                key={currentStep}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4 }}
                className="w-full text-center mb-1"
              >
                <motion.h3 
                  className={`font-bold mb-1 ${
                    currentStep === 7 
                      ? 'text-5xl md:text-6xl lg:text-7xl' 
                      : currentStep === 3
                      ? 'text-4xl md:text-5xl'
                      : 'text-4xl md:text-5xl'
                  }`}
                  style={{
                    background: currentStep === 3 
                      ? 'linear-gradient(135deg, #67e8f9, #a78bfa, #f472b6, #67e8f9)'
                      : currentStep === 7
                      ? 'linear-gradient(135deg, #fbbf24, #f59e0b, #ef4444, #ec4899, #a78bfa, #6366f1, #3b82f6, #06b6d4, #10b981, #fbbf24)'
                      : 'linear-gradient(135deg, #67e8f9, #22d3ee)',
                    backgroundSize: (currentStep === 3 || currentStep === 7) ? '200% 200%' : '100% 100%',
                    WebkitBackgroundClip: 'text',
                    WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                    filter: currentStep === 7 
                      ? 'drop-shadow(0 0 30px rgba(251, 191, 36, 0.8)) drop-shadow(0 0 60px rgba(236, 72, 153, 0.6))'
                      : 'drop-shadow(0 0 20px rgba(34, 211, 238, 0.6))',
                  }}
                  animate={(currentStep === 3 || currentStep === 7) ? {
                    backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                    scale: currentStep === 7 ? [1, 1.05, 1] : undefined,
                  } : {}}
                  transition={{
                    duration: currentStep === 7 ? 4 : 3,
                    repeat: (currentStep === 3 || currentStep === 7) ? Infinity : 0,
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
                    {currentStep === 1 ? (
                      <Step1TextBoxes />
                    ) : null}
                    {/* Don't show LuminaBubble for Step 1 - Step1TextBoxes handles it */}
                    {currentStep !== 1 && currentStep !== 2 && getStepText().luminaMessage && (
                      <LuminaBubble message={getStepText().luminaMessage} />
                    )}
                    {currentStep === 5 && getStepText().hint ? (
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
                              <p className="text-cyan-100 text-xs leading-tight">Choose the material and angle based on what you learned</p>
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
                    ) : getStepText().luminaMessage ? (
                      <LuminaBubble message={getStepText().luminaMessage} />
                    ) : null}
                    {/* Step 5 - Hint text */}
                    {currentStep === 5 && getStepText().hint && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.5 }}
                        className="bg-[#0B1526]/90 backdrop-blur-md border border-cyan-400/50 rounded-lg px-4 py-3 shadow-[0_0_20px_rgba(34,211,238,0.3)] max-w-2xl"
                      >
                        <p className="text-cyan-200 text-sm text-center italic">
                          💡 {getStepText().hint}
                        </p>
                      </motion.div>
                    )}
                    {/* Step 6 - Snell's Law overlay */}
                    {currentStep === 6 && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1 }}
                        className="absolute top-20 left-1/2 transform -translate-x-1/2 bg-[#0B1526]/95 backdrop-blur-md border border-cyan-400/60 rounded-lg px-4 py-2 shadow-[0_0_20px_rgba(34,211,238,0.4)] z-50"
                      >
                        <p className="text-cyan-200 text-sm text-center">
                          {getStepText().luminaMessage}
                        </p>
                      </motion.div>
                    )}
                    {currentStep === 8 ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.9, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ delay: 0.3, type: 'spring', stiffness: 150 }}
                        className="w-full max-w-4xl"
                      >
                        <LuminaBubble message={getStepText().luminaMessage} />
                        {/* Reflection vs Refraction Comparison */}
                        <motion.div
                          initial={{ opacity: 0, y: 20 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.8 }}
                          className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4"
                        >
                          {/* Reflection */}
                          <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 1 }}
                            className="bg-gradient-to-br from-purple-900/40 to-purple-800/30 backdrop-blur-md border-2 border-purple-400/60 rounded-xl p-6"
                          >
                            <div className="flex items-center gap-3 mb-3">
                              <div className="w-12 h-12 rounded-full bg-purple-400/20 flex items-center justify-center">
                                <span className="text-2xl">↩️</span>
                              </div>
                              <h4 className="text-purple-300 font-bold text-lg">Reflection</h4>
                            </div>
                            <p className="text-purple-100 text-sm">Bounces light back</p>
                            <div className="mt-4 flex justify-center">
                              <svg width="120" height="80" className="opacity-80">
                                <defs>
                                  <marker id="arrowhead-purple" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                                    <polygon points="0 0, 8 3, 0 6" fill="#a78bfa" />
                                  </marker>
                                </defs>
                                <line x1="20" y1="40" x2="60" y2="40" stroke="#fbbf24" strokeWidth="3" markerEnd="url(#arrowhead-yellow)" />
                                <line x1="60" y1="40" x2="100" y2="20" stroke="#a78bfa" strokeWidth="3" markerEnd="url(#arrowhead-purple)" />
                                <line x1="60" y1="0" x2="60" y2="80" stroke="#ffffff" strokeWidth="2" strokeDasharray="4 4" opacity="0.5" />
                                <circle cx="60" cy="40" r="4" fill="#a78bfa" />
                              </svg>
                            </div>
                          </motion.div>
                          {/* Refraction */}
                          <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 1.2 }}
                            className="bg-gradient-to-br from-cyan-900/40 to-cyan-800/30 backdrop-blur-md border-2 border-cyan-400/60 rounded-xl p-6"
                          >
                            <div className="flex items-center gap-3 mb-3">
                              <div className="w-12 h-12 rounded-full bg-cyan-400/20 flex items-center justify-center">
                                <span className="text-2xl">↪️</span>
                              </div>
                              <h4 className="text-cyan-300 font-bold text-lg">Refraction</h4>
                            </div>
                            <p className="text-cyan-100 text-sm">Bends light forward into a new material</p>
                            <div className="mt-4 flex justify-center">
                              <svg width="120" height="80" className="opacity-80">
                                <defs>
                                  <marker id="arrowhead-cyan-inline" markerWidth="8" markerHeight="8" refX="7" refY="3" orient="auto">
                                    <polygon points="0 0, 8 3, 0 6" fill="#46D6FF" />
                                  </marker>
                                </defs>
                                <line x1="20" y1="20" x2="60" y2="40" stroke="#fbbf24" strokeWidth="3" markerEnd="url(#arrowhead-yellow)" />
                                <line x1="60" y1="40" x2="100" y2="60" stroke="#46D6FF" strokeWidth="3" markerEnd="url(#arrowhead-cyan-inline)" />
                                <line x1="60" y1="0" x2="60" y2="80" stroke="#ffffff" strokeWidth="2" strokeDasharray="4 4" opacity="0.5" />
                                <circle cx="60" cy="40" r="4" fill="#46D6FF" />
                              </svg>
                            </div>
                          </motion.div>
                        </motion.div>
                      </motion.div>
                    ) : (
                      <>
                        <LuminaBubble message={getStepText().luminaMessage} />
                        {currentStep === 6 && (() => {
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
                    {getStepText().note && (
                      <motion.p 
                        className="text-cyan-200 text-base md:text-lg text-center font-semibold"
                        animate={{
                          opacity: [0.8, 1, 0.8],
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                        }}
                      >
                        {getStepText().note}
                      </motion.p>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}

            {/* Main Game Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-2 md:gap-3 flex-1">
              {/* Left Toolbar - Tools Panel (Steps 3+) */}
              {(currentStep >= 3) && (
                <motion.div 
                  className={`lg:col-span-2 relative ${currentStep === 3 || currentStep === 4 || currentStep === 5 ? 'space-y-2' : 'space-y-4'}`}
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
                            x: [
                              '50%',
                              `${50 + (Math.cos(i * 60 * Math.PI / 180) * 80)}%`,
                              '50%',
                            ],
                            y: [
                              '50%',
                              `${50 + (Math.sin(i * 60 * Math.PI / 180) * 80)}%`,
                              '50%',
                            ],
                            opacity: [0, 1, 0],
                            scale: [0, 1.5, 0],
                          }}
                          transition={{
                            duration: 3,
                            repeat: Infinity,
                            delay: i * 0.3,
                            ease: 'easeInOut',
                          }}
                        />
                      ))}
                    </>
                  )}
                  <Card 
                    className="backdrop-blur-md border-2 rounded-xl p-2 relative z-0 overflow-hidden"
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
                      className="text-white mb-1 flex items-center gap-1.5 relative z-10"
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
                        <Sparkles className="w-3 h-3 text-cyan-400" />
                      </motion.div>
                      <span 
                        className="text-xs font-bold"
                        style={{
                          background: currentStep === 3
                            ? 'linear-gradient(135deg, #67e8f9, #a78bfa)'
                            : 'linear-gradient(135deg, #60a5fa, #46d6ff)',
                          WebkitBackgroundClip: 'text',
                          WebkitTextFillColor: 'transparent',
                        }}
                      >
                        Tools
                      </span>
                    </motion.h3>
                    <div className="space-y-1">
                      {/* Lens tool - Enhanced for Step 4 */}
                      <motion.div
                        animate={currentStep === 4 ? {
                          scale: [1, 1.05, 1],
                          boxShadow: [
                            '0 0 20px rgba(168, 85, 247, 0.6)',
                            '0 0 40px rgba(168, 85, 247, 1), 0 0 60px rgba(244, 114, 182, 0.8)',
                            '0 0 20px rgba(168, 85, 247, 0.6)',
                          ],
                        } : {}}
                        transition={{
                          duration: 2,
                          repeat: currentStep === 4 ? Infinity : 0,
                        }}
                        className={currentStep === 4 ? 'relative' : ''}
                      >
                        {currentStep === 4 && (
                          <motion.div
                            className="absolute -inset-2 rounded-lg pointer-events-none"
                            animate={{
                              borderColor: ['rgba(168, 85, 247, 0.5)', 'rgba(168, 85, 247, 1)', 'rgba(168, 85, 247, 0.5)'],
                            }}
                            transition={{
                              duration: 1.5,
                              repeat: Infinity,
                            }}
                            style={{
                              border: '2px solid',
                              boxShadow: '0 0 30px rgba(168, 85, 247, 0.8)',
                            }}
                          />
                        )}
                        <DraggableElement
                          id="toolbar-lens"
                          type="lens"
                          position={{ x: 0, y: 0 }}
                          angle={0}
                          element={{
                            properties: {
                              refractiveIndex: N_GLASS,
                              width: 140,
                              height: 28,
                            }
                          }}
                          isPlaced={false}
                          isSelected={false}
                          isHit={false}
                          isMissed={false}
                          targetHit={false}
                        />
                      </motion.div>
                    </div>
                  </Card>

                  {/* Angle Control */}
                  {(currentStep >= 5 && boundaryPlaced && selectedBoundaryId) && (
                    <Card className="bg-slate-900/90 backdrop-blur-sm border-2 p-4" style={{ borderColor: '#46d6ff40' }}>
                      <motion.h4 className="text-cyan-300 font-bold mb-3 flex items-center gap-2">
                        <RotateCw className="w-5 h-5" />
                        Angle Control
                      </motion.h4>
                      <AngleMeter
                        angle={boundaryAngle}
                        onChange={(newAngle) => {
                          setBoundaryAngle(newAngle);
                          if (currentStep === 5 || currentStep === 7) {
                            setBeamProgress(1);
                            if (currentStep === 7) {
                              setTimeout(() => {
                                animateBeamProgress(1500);
                              }, 100);
                            }
                          }
                          if (!isSoundMuted() && Math.random() > 0.7) {
                            playMirrorClick();
                          }
                        }}
                        color="#46d6ff"
                        selectedElement={selectedBoundaryId}
                      />
                    </Card>
                  )}

                  {/* Refractive Index Slider (Step 5+) */}
                  {(currentStep >= 5 && boundaryPlaced) && (
                    <Card className="bg-slate-900/90 backdrop-blur-sm border-2 p-4" style={{ borderColor: '#46d6ff40' }}>
                      <motion.h4 className="text-cyan-300 font-bold mb-3 flex items-center gap-2">
                        <TrendingUp className="w-5 h-5" />
                        Refractive Index (n₂)
                      </motion.h4>
                      <div className="space-y-2">
                        <Slider
                          value={[n2]}
                          onValueChange={(value) => {
                            setN2(value[0]);
                            if (currentStep === 5 || currentStep === 7) {
                              setBeamProgress(1);
                              if (currentStep === 7) {
                                setTimeout(() => {
                                  animateBeamProgress(1500);
                                }, 100);
                              }
                            }
                            if (!isSoundMuted() && Math.random() > 0.7) {
                              playClick();
                            }
                          }}
                          min={1.0}
                          max={2.0}
                          step={0.01}
                          className="w-full"
                        />
                        <div className="flex justify-between text-xs text-cyan-200">
                          <span>1.0 (Air)</span>
                          <span className="font-bold">{n2.toFixed(2)}</span>
                          <span>2.0 (Dense)</span>
                        </div>
                      </div>
                    </Card>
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
                {/* Use SimulationCanvas exactly like the game for Step 4+ */}
                {currentStep >= 4 ? (
                <div 
                  className={`relative rounded-xl border backdrop-blur-xl overflow-hidden ${currentStep === 4 || currentStep === 5 ? 'p-2 md:p-3' : 'p-3 md:p-4'}`}
                  style={{ 
                    width: '100%',
                      height: currentStep === 4 ? CANVAS_HEIGHT - 200 : currentStep === 5 ? CANVAS_HEIGHT - 40 : CANVAS_HEIGHT,
                    backgroundColor: 'rgba(15, 23, 42, 0.4)',
                      borderColor: currentStep === 4 ? 'rgba(34, 211, 238, 0.6)' : currentStep === 5 ? 'rgba(34, 211, 238, 0.7)' : 'rgba(34, 211, 238, 0.8)',
                      borderWidth: '3px',
                      boxShadow: currentStep === 4
                      ? '0 0 50px rgba(34, 211, 238, 0.6), 0 0 100px rgba(168, 85, 247, 0.4), inset 0 0 60px rgba(34, 211, 238, 0.1)'
                      : currentStep === 5
                      ? '0 0 45px rgba(34, 211, 238, 0.7), 0 0 90px rgba(168, 85, 247, 0.5), inset 0 0 50px rgba(34, 211, 238, 0.12)'
                        : '0 0 55px rgba(34, 211, 238, 0.8), 0 0 110px rgba(168, 85, 247, 0.6), inset 0 0 70px rgba(34, 211, 238, 0.15)',
                    }}
                  >
                    <SimulationCanvas
                      elements={elements}
                      onAddElement={handleAddElement}
                      onUpdateElement={handleUpdateElement}
                      onRemoveElement={handleRemoveElement}
                      onSelectElement={handleSelectElement}
                      selectedElementId={selectedElementId}
                      lightSource={lightSource}
                      target={currentStep === 4 ? { x: -1000, y: -1000 } : target}
                      isSimulating={false}
                      step="predict"
                      beamColor="#46D6FF"
                      simulationSpeed={1}
                      levelId={currentStep === 4 ? undefined : 3}
                    />
                    
                    {/* Tutorial-only: Beam rendering for Step 4 */}
                    {currentStep === 4 && predictBeamResult && (
                      <svg className="absolute inset-0 pointer-events-none" style={{ width: '100%', height: '100%', zIndex: 6 }}>
                        <defs>
                          <filter id="tutorialBeamGlow">
                            <feGaussianBlur stdDeviation="5" result="coloredBlur" />
                            <feMerge>
                              <feMergeNode in="coloredBlur" />
                              <feMergeNode in="coloredBlur" />
                              <feMergeNode in="SourceGraphic" />
                            </feMerge>
                          </filter>
                          <filter id="tutorialRefractGlow">
                            <feGaussianBlur stdDeviation="8" result="coloredBlur" />
                            <feMerge>
                              <feMergeNode in="coloredBlur" />
                              <feMergeNode in="SourceGraphic" />
                            </feMerge>
                          </filter>
                        </defs>
                        {predictBeamResult.segments.map((segment, idx) => {
                          const eventAtStart = predictBeamResult.events.find((e) => 
                            Math.abs(e.position.x - segment.start.x) < 15 &&
                            Math.abs(e.position.y - segment.start.y) < 15
                          );
                          const isRefracted = eventAtStart?.type === 'refraction';
                          
                          return (
                            <g key={idx}>
                              {/* Glow layer */}
                              <line
                                x1={segment.start.x}
                                y1={segment.start.y}
                                x2={segment.end.x}
                                y2={segment.end.y}
                                stroke="#46D6FF"
                                strokeWidth={isRefracted ? 14 : 12}
                                strokeLinecap="round"
                                opacity={0.4}
                    style={{
                                  filter: isRefracted ? 'url(#tutorialRefractGlow)' : 'url(#tutorialBeamGlow)',
                                }}
                              />
                              {/* Main beam */}
                              <line
                                x1={segment.start.x}
                                y1={segment.start.y}
                                x2={segment.end.x}
                                y2={segment.end.y}
                                stroke="#46D6FF"
                                strokeWidth={isRefracted ? 4 : 3}
                                strokeLinecap="round"
                                opacity={0.95}
                              />
                            </g>
                          );
                        })}
                      </svg>
                    )}
                    
                    {/* Visual hint for Step 4 - Show drop zone */}
                    {currentStep === 4 && elements.length === 0 && (
                  <motion.div
                        className="absolute pointer-events-none z-50"
                    style={{
                          left: BOUNDARY_DROP_ZONE.x - 100,
                          top: BOUNDARY_DROP_ZONE.y - 50,
                          width: 200,
                          height: 100,
                    }}
                    animate={{
                          opacity: [0.3, 0.6, 0.3],
                          scale: [1, 1.05, 1],
                    }}
                    transition={{
                          duration: 2,
                      repeat: Infinity,
                        }}
                      >
                        <div className="w-full h-full border-2 border-dashed border-purple-400 rounded-lg bg-purple-900/20 flex items-center justify-center">
                          <p className="text-purple-300 font-bold text-sm" style={{ textShadow: '0 0 10px rgba(168, 85, 247, 0.8)' }}>
                            Drop lens here
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </div>
                ) : (
                  <div 
                    ref={canvasRef}
                    className={`relative rounded-xl border backdrop-blur-xl overflow-hidden ${currentStep === 3 ? 'p-3 md:p-4' : 'p-3 md:p-4'}`}
                    style={{ 
                      width: '100%',
                      height: currentStep === 3 ? CANVAS_HEIGHT - 150 : CANVAS_HEIGHT,
                      backgroundColor: 'rgba(15, 23, 42, 0.4)',
                      borderColor: currentStep === 3 ? 'rgba(103, 232, 249, 0.9)' : 'rgba(34, 211, 238, 0.3)',
                      borderWidth: currentStep === 3 ? '3px' : '1px',
                      boxShadow: currentStep === 3
                        ? '0 0 60px rgba(103, 232, 249, 0.7), 0 0 120px rgba(168, 85, 247, 0.5), inset 0 0 80px rgba(34, 211, 238, 0.15)'
                        : '0 0 40px rgba(56,189,248,0.35)',
                    }}
                  >
                    {/* Grid Canvas */}
                {(currentStep >= 3) && (
                  <div className="absolute inset-0 w-full h-full">
                    <GridCanvas
                      zoom={1}
                      showRuler={false}
                      majorEvery={5}
                      reduceMotion={false}
                      snapRadius={60}
                      draggingElement={null}
                    />
                  </div>
                )}
                  <RefractionScene
                    step={currentStep}
                    beamProgress={beamProgress}
                    boundaryPosition={boundaryPosition}
                    boundaryAngle={boundaryAngle}
                    boundaryPlaced={boundaryPlaced}
                    showGhostPath={showGhostPath}
                    showAngles={showAngles}
                    showFish={showFish}
                    fishHit={fishHit}
                    boundaryGlow={boundaryGlow}
                      showBendingHighlight={showBendingHighlight}
                    n1={n1}
                    n2={n2}
                  />
                    </div>
                )}
              </motion.div>

              {/* Right Sidebar */}
              {(currentStep >= 3) && (
                <motion.div 
                  className="lg:col-span-2 space-y-1.5 relative"
                  initial={{ opacity: 0, x: 50 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: currentStep === 3 ? 0.3 : 0, duration: 0.5 }}
                >
                  {/* Step 3: Animated highlight overlay for Right Sidebar */}
                  {currentStep === 3 && (
                    <>
                      <motion.div
                        className="absolute -inset-3 rounded-2xl pointer-events-none z-10"
                        style={{
                          background: 'linear-gradient(135deg, rgba(244, 114, 182, 0.4), rgba(236, 72, 153, 0.3), rgba(244, 114, 182, 0.4))',
                          backgroundSize: '200% 200%',
                        }}
                        animate={{
                          backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                          boxShadow: [
                            '0 0 30px rgba(244, 114, 182, 0.6), 0 0 60px rgba(236, 72, 153, 0.4)',
                            '0 0 50px rgba(244, 114, 182, 0.9), 0 0 100px rgba(236, 72, 153, 0.6)',
                            '0 0 30px rgba(244, 114, 182, 0.6), 0 0 60px rgba(236, 72, 153, 0.4)',
                          ],
                          scale: [1, 1.03, 1],
                        }}
                        transition={{
                          duration: 3,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                      />
                      {/* Floating particles around Right Sidebar */}
                      {[...Array(6)].map((_, i) => (
                        <motion.div
                          key={i}
                          className="absolute rounded-full pointer-events-none z-10"
                          style={{
                            width: '8px',
                            height: '8px',
                            background: 'radial-gradient(circle, #f472b6, transparent)',
                            boxShadow: '0 0 15px #f472b6',
                          }}
                          initial={{
                            x: '50%',
                            y: '50%',
                            opacity: 0,
                          }}
                          animate={{
                            x: [
                              '50%',
                              `${50 + (Math.cos(i * 60 * Math.PI / 180) * 80)}%`,
                              '50%',
                            ],
                            y: [
                              '50%',
                              `${50 + (Math.sin(i * 60 * Math.PI / 180) * 80)}%`,
                              '50%',
                            ],
                            opacity: [0, 1, 0],
                            scale: [0, 1.5, 0],
                          }}
                          transition={{
                            duration: 3,
                            repeat: Infinity,
                            delay: i * 0.3 + 1,
                            ease: 'easeInOut',
                          }}
                        />
                      ))}
                    </>
                  )}
                  {/* Timer Card - Matching reflection tutorial style exactly */}
                  <motion.div
                    className="relative"
                    animate={(currentStep === 3) ? {
                      scale: [1, 1.02, 1],
                    } : {}}
                    transition={{
                      duration: 2,
                      repeat: (currentStep === 3) ? Infinity : 0,
                      delay: 0.3,
                    }}
                  >
                    <motion.div
                      animate={(currentStep === 3) ? {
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
                        className="backdrop-blur-md border-2 p-2 overflow-hidden relative z-0 rounded-xl" 
                        style={{ 
                          background: (currentStep === 3)
                            ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.98), rgba(30, 41, 59, 0.92), rgba(15, 23, 42, 0.98))'
                            : 'linear-gradient(135deg, rgba(15, 23, 42, 0.9), rgba(30, 41, 59, 0.85))',
                          backgroundSize: '200% 200%',
                          borderColor: (currentStep === 3) ? '#22d3ee' : '#22d3ee50',
                          borderWidth: (currentStep === 3) ? '3px' : '2px',
                          boxShadow: (currentStep === 3)
                            ? '0 0 50px rgba(34, 211, 238, 0.9), 0 0 100px rgba(168, 85, 247, 0.6), 0 8px 32px rgba(0, 0, 0, 0.4), inset 0 0 50px rgba(34, 211, 238, 0.2)'
                            : '0 0 20px rgba(34, 211, 238, 0.3), 0 4px 16px rgba(0, 0, 0, 0.3)',
                          transition: 'all 0.3s ease',
                        }}
                      >
                      {/* Gradient overlay for Step 3 */}
                      {currentStep === 3 && (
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
                      <div className="flex items-center justify-between mb-1.5 relative z-10">
                        <div className="flex items-center gap-1.5">
                          <motion.div
                            className="p-1 rounded-lg bg-cyan-500/10 border border-cyan-400/30"
                            animate={(currentStep === 3) ? {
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
                              repeat: (currentStep === 3) ? Infinity : 0,
                            }}
                          >
                            <Clock className="w-3 h-3 text-cyan-400" />
                          </motion.div>
                          <motion.span 
                            className="text-xs text-cyan-200 font-bold"
                            animate={currentStep === 3 ? {
                              textShadow: [
                                '0 0 10px rgba(34, 211, 238, 0.8)',
                                '0 0 20px rgba(34, 211, 238, 1)',
                                '0 0 10px rgba(34, 211, 238, 0.8)',
                              ],
                            } : {}}
                            transition={{
                              duration: 2,
                              repeat: currentStep === 3 ? Infinity : 0,
                            }}
                          >
                            Timer
                          </motion.span>
                    </div>
                        <motion.div
                          className="px-2 py-1 rounded-lg bg-cyan-500/10 border border-cyan-400/40"
                          animate={(currentStep === 3) ? {
                            scale: [1, 1.1, 1],
                          } : {}}
                          transition={{
                            duration: 1.5,
                            repeat: (currentStep === 3) ? Infinity : 0,
                          }}
                        >
                          <motion.span 
                            className="text-lg text-cyan-300 font-extrabold"
                            animate={(currentStep === 3) ? {
                              scale: [1, 1.1, 1],
                            } : {}}
                            transition={{
                              duration: 1.5,
                              repeat: (currentStep === 3) ? Infinity : 0,
                            }}
                          >
                            2:00
                          </motion.span>
                        </motion.div>
                      </div>
                      <div className="h-1.5 bg-slate-800/60 rounded-full overflow-hidden relative z-10 border border-slate-700/50">
                        <motion.div 
                          className="h-full bg-gradient-to-r from-cyan-500 via-cyan-400 to-cyan-500 rounded-full" 
                          style={{ width: '100%' }}
                          animate={(currentStep === 3) ? {
                            opacity: [0.8, 1, 0.8],
                          } : {}}
                          transition={{
                            duration: 1.5,
                            repeat: (currentStep === 3) ? Infinity : 0,
                          }}
                      />
                    </div>
                      <motion.p 
                        className="text-xs text-slate-300 mt-1 font-medium relative z-10"
                        animate={currentStep === 3 ? {
                          opacity: [0.7, 1, 0.7],
                        } : {}}
                        transition={{
                          duration: 2,
                          repeat: currentStep === 3 ? Infinity : 0,
                        }}
                      >
                        Time remaining
                      </motion.p>
                  </Card>
                    </motion.div>
                  </motion.div>

                  <motion.div
                    className="relative"
                    animate={currentStep === 3 ? {
                      scale: [1, 1.02, 1],
                    } : {}}
                    transition={{
                      duration: 2,
                      repeat: currentStep === 3 ? Infinity : 0,
                      ease: 'easeInOut',
                    }}
                  >
                    {currentStep === 3 && (
                      <motion.div
                        className="absolute -inset-1 rounded-xl pointer-events-none z-0"
                        style={{
                          background: 'linear-gradient(135deg, rgba(168, 85, 247, 0.3), rgba(244, 114, 182, 0.3), rgba(168, 85, 247, 0.3))',
                          backgroundSize: '200% 200%',
                        }}
                        animate={{
                          backgroundPosition: ['0% 50%', '100% 50%', '0% 50%'],
                          opacity: [0.4, 0.7, 0.4],
                        }}
                        transition={{
                          duration: 2,
                          repeat: Infinity,
                          ease: 'easeInOut',
                        }}
                      />
                    )}
                    {/* Learning Focus Card - Matching reflection tutorial style exactly */}
                    <motion.div
                      animate={(currentStep === 3) ? {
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
                        className="backdrop-blur-md border-2 p-2 overflow-hidden relative z-0 rounded-xl" 
                        style={{ 
                          background: (currentStep === 3)
                            ? 'linear-gradient(135deg, rgba(15, 23, 42, 0.98), rgba(30, 41, 59, 0.92), rgba(15, 23, 42, 0.98))'
                            : 'linear-gradient(135deg, rgba(15, 23, 42, 0.9), rgba(30, 41, 59, 0.85))',
                          backgroundSize: '200% 200%',
                          borderColor: (currentStep === 3) ? '#a78bfa' : '#a78bfa50',
                          borderWidth: (currentStep === 3) ? '3px' : '2px',
                          boxShadow: (currentStep === 3)
                            ? '0 0 50px rgba(168, 85, 247, 0.9), 0 0 100px rgba(34, 211, 238, 0.6), 0 8px 32px rgba(0, 0, 0, 0.4), inset 0 0 50px rgba(168, 85, 247, 0.2)'
                            : '0 0 20px rgba(168, 85, 247, 0.3), 0 4px 16px rgba(0, 0, 0, 0.3)',
                          transition: 'all 0.3s ease',
                        }}
                        title={currentStep === 3 ? "Keep an eye on this panel. It reminds you what concept you are learning in each experiment." : undefined}
                      >
                      {/* Gradient overlay for Step 3 */}
                      {currentStep === 3 && (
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
                        className="text-xs text-purple-200 font-bold mb-1.5 flex items-center gap-1.5 relative z-10"
                        animate={currentStep === 3 ? {
                          textShadow: [
                            '0 0 10px rgba(168, 85, 247, 0.8)',
                            '0 0 20px rgba(168, 85, 247, 1)',
                            '0 0 10px rgba(168, 85, 247, 0.8)',
                          ],
                        } : {}}
                        transition={{
                          duration: 2,
                          repeat: currentStep === 3 ? Infinity : 0,
                        }}
                      >
                        <motion.div
                          className="p-1 rounded-lg bg-purple-500/10 border border-purple-400/30"
                          animate={(currentStep === 3) ? {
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
                            repeat: (currentStep === 3) ? Infinity : 0,
                          }}
                        >
                          <Target className="w-3 h-3 text-purple-400" />
                        </motion.div>
                        Learning Focus
                      </motion.h4>
                      <motion.div
                        className="p-2 rounded-lg bg-gradient-to-br from-purple-500/10 via-cyan-500/10 to-purple-500/10 border-2 border-purple-400/30 relative z-10 mb-1.5"
                        animate={(currentStep === 3) ? {
                          opacity: [0.9, 1, 0.9],
                        } : {}}
                        transition={{
                          duration: 1.5,
                          repeat: (currentStep === 3) ? Infinity : 0,
                        }}
                      >
                        <p className="text-xs text-slate-100 font-bold relative z-10 leading-tight">
                          <span className="text-purple-300 font-extrabold">Light bends</span> when entering different materials
                        </p>
                      </motion.div>
                      <motion.p 
                        className="text-xs text-slate-300 mt-1 font-medium relative z-10"
                        animate={currentStep === 3 ? {
                          opacity: [0.7, 1, 0.7],
                        } : {}}
                        transition={{
                          duration: 2,
                          repeat: currentStep === 3 ? Infinity : 0,
                        }}
                      >
                        Suggested: 1 elements
                      </motion.p>
                      {/* Reinforcement message */}
                      {currentStep === 4 && showReinforcement && (
                        <motion.p
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          className="text-xs text-purple-300 mt-1.5 pt-1.5 border-t border-purple-400/30 font-medium"
                          style={{ textShadow: '0 0 8px rgba(168, 85, 247, 0.8)' }}
                        >
                          The light changes direction as it enters the lens.
                        </motion.p>
                      )}
                  </Card>
                    </motion.div>
                  </motion.div>

                  {/* Material Selector (for Step 8 - Refractive Index) */}
                  {currentStep === 8 && (
                    <MaterialSelector
                      value={n2}
                      onChange={(value) => {
                        setN2(value);
                        setBeamProgress(1);
                        setTimeout(() => {
                          animateBeamProgress(1500);
                        }, 100);
                        if (!isSoundMuted() && Math.random() > 0.7) {
                          playClick();
                        }
                      }}
                      disabled={false}
                      compact={false}
                    />
                  )}
                  
                  {/* Refractive Index Control (for other steps) */}
                  {currentStep >= 3 && currentStep !== 8 && (
                    <Card className="backdrop-blur-md border-2 p-2 rounded-xl bg-gradient-to-br from-indigo-900/40 via-blue-900/30 to-cyan-900/40" style={{ borderColor: '#60a5fa', boxShadow: '0 0 20px rgba(96, 165, 250, 0.4), inset 0 0 30px rgba(34, 211, 238, 0.1)' }}>
                      <div className="flex items-center gap-1.5 mb-1">
                        <TrendingUp className="w-3 h-3 text-blue-400" style={{ filter: 'drop-shadow(0 0 12px rgba(96, 165, 250, 1))' }} />
                        <span className="text-blue-300 font-extrabold text-xs" style={{ textShadow: '0 0 15px rgba(96, 165, 250, 1), 0 0 25px rgba(34, 211, 238, 0.8)' }}>Refractive Index</span>
                      </div>
                      <div className="space-y-0.5">
                        <Slider
                          value={[n2]}
                          onValueChange={(value) => {
                            const newN2 = value[0];
                            setN2(newN2);
                            // Update element refractive index if lens is placed
                            if (currentStep === 4 && elements.length > 0) {
                              handleUpdateElement(elements[0].id, {
                                properties: {
                                  ...elements[0].properties,
                                  refractiveIndex: newN2,
                                }
                              });
                            }
                            if (currentStep === 4) {
                              setHasInteracted(true);
                              setShowReinforcement(true);
                              setTimeout(() => setShowReinforcement(false), 4000);
                            }
                            if (!isSoundMuted() && Math.random() > 0.7) {
                              playClick();
                            }
                          }}
                          min={1.0}
                          max={2.0}
                          step={0.01}
                          className="w-full"
                          disabled={currentStep === 3 || (currentStep === 4 && elements.length === 0)}
                        />
                        {/* Dynamic helper text based on n value */}
                        {currentStep === 4 && (
                          <motion.p
                            key={n2.toFixed(2)}
                            initial={{ opacity: 0, y: -5 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            className="text-xs text-blue-300 mt-1 text-center font-medium"
                            style={{ textShadow: '0 0 8px rgba(96, 165, 250, 0.7)' }}
                          >
                            {n2 < 1.3 ? 'Small bend' : n2 < 1.7 ? 'Noticeable bend' : 'Strong bend'}
                          </motion.p>
                        )}
                        <div className={`flex justify-between ${currentStep === 4 ? 'text-xs' : 'text-sm'} text-blue-300 font-semibold`} style={{ textShadow: '0 0 10px rgba(96, 165, 250, 0.8)' }}>
                          <span>1.0</span>
                          <span className={`font-extrabold ${currentStep === 4 ? 'text-sm' : 'text-base'}`}>{n2.toFixed(2)}</span>
                          <span>2.0</span>
                        </div>
                      </div>
                    </Card>
                  )}
                </motion.div>
              )}
            </div>

            {/* Navigation buttons */}
            <div className={`flex justify-center items-center gap-4 ${currentStep <= 2 ? 'mt-3' : 'mt-6'}`}>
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
              {currentStep === 8 ? (
                <Button
                  onClick={onComplete}
                  disabled={!canProceed}
                  variant="outline"
                  className="bg-gradient-to-r from-cyan-500 via-blue-500 to-purple-500 border-cyan-400 text-white hover:from-cyan-400 hover:via-blue-400 hover:to-purple-400 px-8 py-3 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Play className="mr-2 h-4 w-4" />
                  Start Mission
                </Button>
              ) : (
                <Button
                  onClick={nextStep}
                  disabled={(!canProceed && currentStep !== 4 && currentStep !== 5 && currentStep !== 6) || (currentStep === 4 && !hasInteracted)}
                  variant="outline"
                  className={`bg-slate-800/50 border-cyan-500/50 text-cyan-300 hover:bg-cyan-900/30 px-6 py-3 disabled:opacity-50 disabled:cursor-not-allowed transition-all ${
                    currentStep === 4 && hasInteracted ? 'shadow-[0_0_25px_rgba(168,85,247,0.8),0_0_50px_rgba(244,114,182,0.6)]' : ''
                  }`}
                >
                  Next
                </Button>
              )}
            </div>

            {/* Progress dots */}
            <div className={`flex justify-center gap-2 ${currentStep <= 2 ? 'mt-3' : 'mt-6'} flex-wrap max-w-4xl mx-auto`}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((step) => (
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
            </div>
          </div>
        )}
      </div>
    </DndProvider>
  );
}


